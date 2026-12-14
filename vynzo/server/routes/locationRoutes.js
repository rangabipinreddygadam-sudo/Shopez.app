const express = require('express');
const mongoose = require('mongoose');
const PincodeCache = require('../models/PincodeCache');
const DeliveryRule = require('../models/DeliveryRule');

const router = express.Router();
const validPincode = (value) => /^[1-9][0-9]{5}$/.test(String(value || '').trim());

async function lookupPostOffice(pincode) {
  if (mongoose.connection.readyState !== 1) throw new Error('Location database is unavailable');
  const cached = await PincodeCache.findOne({ pincode, expiresAt: { $gt: new Date() } }).lean();
  if (cached) return cached.postOffices;

  let postalData = null;
  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`);
    if (response.ok) postalData = await response.json();
  } catch (error) {
    throw new Error('Indian postal lookup is temporarily unavailable');
  }
  if (!Array.isArray(postalData) || postalData[0]?.Status !== 'Success' || !Array.isArray(postalData[0].PostOffice)) {
    return null;
  }
  const postOffices = postalData[0].PostOffice.map((office) => ({
    name: office.Name,
    branchType: office.BranchType,
    deliveryStatus: office.DeliveryStatus,
    district: office.District,
    division: office.Division,
    region: office.Region,
    state: office.State,
    country: office.Country || 'India',
  }));
  await PincodeCache.findOneAndUpdate(
    { pincode },
    { pincode, postOffices, expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) },
    { upsert: true, new: true },
  );
  return postOffices;
}

async function getDeliveryRule(postOffices) {
  if (!postOffices?.length) return null;
  const office = postOffices[0];
  return DeliveryRule.findOne({
    $or: [
      { pincode: office.Pincode || postOffices[0].pincode },
      { district: office.district, state: office.state },
      { state: office.state },
      { pincode: null, district: null, state: null },
    ],
  }).sort({ pincode: -1, district: -1, state: -1 }).lean();
}

router.get('/location/pincode/:pincode', async (req, res, next) => {
  try {
    const pincode = String(req.params.pincode || '').trim();
    if (!validPincode(pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit Indian PIN code' });
    const postOffices = await lookupPostOffice(pincode);
    if (!postOffices) return res.status(404).json({ success: false, message: 'No postal locations found for this PIN code' });
    const office = postOffices[0];
    const rule = await DeliveryRule.findOne({
      $or: [{ pincode }, { district: office.district, state: office.state }, { state: office.state }],
    }).sort({ pincode: -1, district: -1, state: -1 }).lean();
    res.json({
      success: true,
      pincode,
      postOffices,
      location: { district: office.district, state: office.state, country: office.country || 'India' },
      delivery: rule ? {
        serviceable: rule.serviceable,
        codAvailable: rule.codAvailable,
        standardCharge: rule.standardCharge,
        expressCharge: rule.expressCharge,
        freeDeliveryThreshold: rule.freeDeliveryThreshold,
        standardDays: rule.standardDays,
        expressDays: rule.expressDays,
      } : {
        serviceable: false,
        codAvailable: false,
        standardCharge: null,
        expressCharge: null,
        freeDeliveryThreshold: null,
        standardDays: null,
        expressDays: null,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.get('/location/search', async (req, res, next) => {
  try {
    const query = String(req.query.q || '').trim();
    if (/^[1-9][0-9]{5}$/.test(query)) {
      const postOffices = await lookupPostOffice(query);
      if (!postOffices) return res.json({ success: true, locations: [] });
      return res.json({
        success: true,
        locations: postOffices.map((office) => ({
          pincode: query,
          name: office.name,
          district: office.district,
          state: office.state,
        })),
      });
    }
    if (query.length < 2) return res.json({ success: true, locations: [] });
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = await PincodeCache.find({
      postOffices: { $elemMatch: {
        $or: [
          { name: { $regex: escaped, $options: 'i' } },
          { district: { $regex: escaped, $options: 'i' } },
          { state: { $regex: escaped, $options: 'i' } },
        ],
      } },
    }).limit(20).lean();
    const locations = [];
    matches.forEach((cache) => cache.postOffices.forEach((office) => {
      if (`${office.name} ${office.district} ${office.state}`.toLowerCase().includes(query.toLowerCase())) {
        locations.push({ pincode: cache.pincode, name: office.name, district: office.district, state: office.state });
      }
    }));
    res.json({ success: true, locations: locations.slice(0, 20) });
  } catch (error) {
    next(error);
  }
});

router.post('/location/check-serviceability', async (req, res, next) => {
  try {
    const pincode = String(req.body.pincode || '').trim();
    if (!validPincode(pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit Indian PIN code' });
    const postOffices = await lookupPostOffice(pincode);
    if (!postOffices) return res.status(404).json({ success: false, message: 'This PIN code could not be verified through postal lookup' });
    const office = postOffices[0];
    const rule = await DeliveryRule.findOne({
      $or: [{ pincode }, { district: office.district, state: office.state }, { state: office.state }],
    }).sort({ pincode: -1, district: -1, state: -1 }).lean();
    const subtotal = Number(req.body.subtotal || 0);
    if (!rule) return res.json({ success: true, pincode, serviceable: false, codAvailable: false, reason: 'VYNZO does not currently deliver to this PIN code' });
    const standardCharge = subtotal >= rule.freeDeliveryThreshold ? 0 : rule.standardCharge;
    res.json({
      success: true,
      pincode,
      location: { district: office.district, state: office.state, postOffices },
      serviceable: rule.serviceable,
      codAvailable: rule.codAvailable,
      standardCharge,
      expressCharge: rule.expressCharge,
      standardDays: rule.standardDays,
      expressDays: rule.expressDays,
      reason: rule.serviceable ? '' : 'VYNZO does not currently deliver to this PIN code',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/location/states', (req, res) => {
  res.json({
    success: true,
    states: ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'],
  });
});

module.exports = router;
