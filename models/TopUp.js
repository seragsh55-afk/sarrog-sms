const mongoose = require('mongoose');
module.exports = mongoose.model('TopUp', new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true, min: 1 },
  method: { type: String, enum: ['bankak','stripe','paypal'], required: true },
  status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  proofImage: { type: String, default: '' },
  stripeSessionId: { type: String, default: '' }
}, { timestamps: true }));
