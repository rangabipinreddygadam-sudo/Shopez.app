const express = require('express');
const PincodeCache = require('../models/PincodeCache');
const findDeliveryRule = require('../services/deliveryRules');
const lookupPostOffices = require('../services/pincodeLookup');

const router = express.Router();
const validPincode = (value) => /^[1-9][0-9]{5}$/.test(String(value || '').trim());

async function resolvePincode(pincode) {
  try {
    const postOffices = await lookupPostOffices(pincode);
    return { postOffices, postalVerified: true };
  } catch (error) {
    const fallbackRule = await findDeliveryRule(pincode, []);
    if (!fallbackRule) throw error;
    return { postOffices: [], postalVerified: false, fallbackRule };
  }
}

router.get('/location/pincode/:pincode', async (req, res, next) => {
  try {
    const pincode = String(req.params.pincode || '').trim();
    if (!validPincode(pincode)) return res.status(400).json({ success: false, message: 'Enter a valid 6-digit Indian PIN code' });
    const { postOffices, postalVerified, fallbackRule } = await resolvePincode(pincode);
    if (postalVerified && !postOffices) return res.status(404).json({ success: false, message: 'No postal locations found for this PIN code' });
    const office = postOffices[0];
    const rule = fallbackRule || await findDeliveryRule(pincode, postOffices);
    res.json({
      success: true,
      pincode,
      postOffices,
      postalVerified,
      location: { district: office?.district || '', state: office?.state || '', country: office?.country || 'India' },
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
      const postOffices = await lookupPostOffices(query);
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
    const { postOffices, postalVerified, fallbackRule } = await resolvePincode(pincode);
    if (postalVerified && !postOffices) return res.status(404).json({ success: false, message: 'This PIN code could not be verified through postal lookup' });
    const office = postOffices[0];
    const rule = fallbackRule || await findDeliveryRule(pincode, postOffices);
    const subtotal = Number(req.body.subtotal || 0);
    if (!rule) return res.json({ success: true, pincode, postalVerified, serviceable: false, codAvailable: false, reason: 'VYNZO does not currently deliver to this PIN code' });
    const standardCharge = subtotal >= rule.freeDeliveryThreshold ? 0 : rule.standardCharge;
    res.json({
      success: true,
      pincode,
      postalVerified,
      location: { district: office?.district || '', state: office?.state || '', postOffices },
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
    states: ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'],
  });
});

module.exports = router;
