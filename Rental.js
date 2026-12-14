const mongoose = require('mongoose');
module.exports = mongoose.model('Rental', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  phone: String, product: String, country: { type: String, default: 'usa' },
  fivesimId: String, price: Number,
  status: { type: String, enum: ['active','expired','finished'], default: 'active' },
  expiresAt: Date
}, { timestamps: true }));
