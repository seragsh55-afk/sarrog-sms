const express = require('express');
const Rental = require('../models/Rental');
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { buyNumber, checkCode } = require('../services/fivesim');
const router = express.Router();

const PRICES = { whatsapp: 1.50, telegram: 1.00, facebook: 0.80, instagram: 0.90, google: 1.80, tiktok: 1.20 };

router.post('/buy', auth, async (req, res) => {
  try {
    const product = req.body.product || 'whatsapp';
    const price = PRICES[product] || 1.50;
    const user = await User.findById(req.user.id);
    if (!user || user.balance < price) return res.status(400).json({ error: 'رصيدك ما بكفي، اشحن أول' });

    if (!process.env.FIVESIM_API_KEY || process.env.FIVESIM_API_KEY.includes('ضع_مفتاح')) {
      const mockPhone = '+1' + Math.floor(2000000000 + Math.random()*8000000000);
      const rental = await Rental.create({ userId: req.user.id, phone: mockPhone, product, country: 'usa', fivesimId: 'mock_'+Date.now(), price, status: 'active', expiresAt: new Date(Date.now()+20*60*1000) });
      await User.findByIdAndUpdate(req.user.id, { $inc: { balance: -price } });
      return res.json({ rental, mock: true });
    }

    const order = await buyNumber(product, 'usa');
    const rental = await Rental.create({ userId: req.user.id, phone: order.phone, product, country: 'usa', fivesimId: String(order.id), price, status: 'active', expiresAt: new Date(Date.now()+20*60*1000) });
    await User.findByIdAndUpdate(req.user.id, { $inc: { balance: -price } });
    res.json({ rental });
  } catch { res.status(500).json({ error: 'ما قدرنا نشتري رقم، جرب تاني' }); }
});

router.get('/check/:id', auth, async (req, res) => {
  try {
    const rental = await Rental.findOne({ _id: req.params.id, userId: req.user.id });
    if (!rental) return res.status(404).json({ error: 'الطلب ما موجود' });
    if (rental.status !== 'active') return res.status(400).json({ error: 'الرقم انتهى' });

    if (rental.fivesimId.startsWith('mock_')) {
      const code = '123456';
      await Message.findOneAndUpdate({ rentalId: rental._id }, { text: `Your code is ${code}`, code }, { upsert: true });
      return res.json({ status: 'received', code });
    }

    const data = await checkCode(rental.fivesimId);
    if (data.sms && data.sms.length) {
      const sms = data.sms[0];
      const code = (sms.text.match(/\d{4,8}/) || [''])[0];
      await Message.findOneAndUpdate({ rentalId: rental._id }, { text: sms.text, code }, { upsert: true });
      rental.status = 'finished'; await rental.save();
      return res.json({ status: 'received', code, text: sms.text });
    }
    res.json({ status: 'waiting' });
  } catch { res.status(500).json({ error: 'حصلت مشكلة' }); }
});

router.get('/mine', auth, async (req, res) => {
  const list = await Rental.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(20);
  res.json(list);
});
module.exports = router;
