const mongoose = require('mongoose');
module.exports = mongoose.model('Message', new mongoose.Schema({
  rentalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Rental' },
  text: String, code: String,
  receivedAt: { type: Date, default: Date.now }
}, { timestamps: true }));
