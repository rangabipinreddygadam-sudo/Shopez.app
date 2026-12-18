const DeliveryRule = require('../models/DeliveryRule');

async function findDeliveryRule(pincode, postOffices) {
  const office = postOffices?.[0];
  const locationMatches = [];

  if (pincode) locationMatches.push({ pincode });
  if (office?.district && office?.state) {
    locationMatches.push({ district: office.district, state: office.state });
  }
  if (office?.state) locationMatches.push({ state: office.state });

  if (locationMatches.length) {
    const [rule] = await DeliveryRule.find({ $or: locationMatches })
      .sort({ pincode: -1, district: -1, state: -1 })
      .limit(1)
      .lean();
    if (rule) return rule;
  }

  return DeliveryRule.findOne({
    pincode: { $exists: false },
    district: { $exists: false },
    state: { $exists: false },
  }).lean();
}

module.exports = findDeliveryRule;
