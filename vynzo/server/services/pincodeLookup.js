const mongoose = require('mongoose');
const PincodeCache = require('../models/PincodeCache');

async function lookupPostOffices(pincode) {
  if (mongoose.connection.readyState !== 1) throw new Error('Location database is unavailable');
  const cached = await PincodeCache.findOne({ pincode, expiresAt: { $gt: new Date() } }).lean();
  if (cached) return cached.postOffices;

  let postalData;
  try {
    const response = await fetch(`https://api.postalpincode.in/pincode/${pincode}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Postal lookup returned HTTP ${response.status}`);
    postalData = await response.json();
  } catch (error) {
    const unavailable = new Error('Indian postal lookup is temporarily unavailable');
    unavailable.cause = error;
    throw unavailable;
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

module.exports = lookupPostOffices;
