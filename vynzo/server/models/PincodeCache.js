const mongoose = require('mongoose');

const postOfficeSchema = new mongoose.Schema({
  name: String,
  branchType: String,
  deliveryStatus: String,
  district: String,
  division: String,
  region: String,
  state: String,
  country: { type: String, default: 'India' },
}, { _id: false });

const pincodeCacheSchema = new mongoose.Schema({
  pincode: { type: String, required: true, unique: true, index: true },
  postOffices: [postOfficeSchema],
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
}, { timestamps: true });

module.exports = mongoose.model('PincodeCache', pincodeCacheSchema);
