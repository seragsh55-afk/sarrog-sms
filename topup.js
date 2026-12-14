const express = require('express');
const multer = require('multer');
const TopUp = require('../models/TopUp');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { admin } = require('../middleware/auth');
const stripe = process.env.STRIPE_SECRET ? require('stripe')(process.env.STRIPE_SECRET) : null;
const router = express.Router();
const upload = multer({ dest: 'uploads/', limits: { fileSize: 5*1024*1024 },
  fileFilter: (req, file, cb) => file.mimetype.startsWith('image/') ? cb(null,true) : cb(new Error('صورة بس')) });

router.get('/bankak-info', (req, res) => res.json({ number: process.env.BANKAK_NUMBER, name: process.env.BANKAK_NAME }));

router.post('/bankak', auth, upload.single('proof'), async (req, res) => {
  try {
    const amount = Number(req.body.amount);
    if (!amount || amount < 2) return res.status(400).json({ error: 'الحد الأدنى للشحن $2' });
    const topup = await TopUp.create({ userId: req.user.id, amount, method: 'bankak', status: 'pending', proofImage: req.file ? req.file.filename : '' });
    res.json({ message: 'تم استلام طلبك، بنراجع الإشعار', topup });
  } catch { res.status(500).json({ error: 'حصلت مشكلة' }); }
});

router.post('/stripe', auth, async (req, res) => {
  try {
    if (!stripe) return res.status(500).json({ error: 'Stripe ما مهيأ' });
    const amount = Number(req.body.amount);
    if (!amount || amount < 2) return res.status(400).json({ error: 'الحد الأدنى للشحن $2' });
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{ price_data: { currency: 'usd', product_data: { name: 'Sarrog-SMS Credit' }, unit_amount: Math.round(amount*100) }, quantity: 1 }],
      mode: 'payment', success_url: 'https://sarrog-sms.com/success', cancel_url: 'https://sarrog-sms.com/cancel',
      metadata: { userId: req.user.id, amount: String(amount) }
    });
    await TopUp.create({ userId: req.user.id, amount, method: 'stripe', status: 'pending', stripeSessionId: session.id });
    res.json({ url: session.url });
  } catch { res.status(500).json({ error: 'حصلت مشكلة في الدفع' }); }
});

router.get('/admin/pending', admin, async (req, res) => {
  const list = await TopUp.find({ method: 'bankak', status: 'pending' }).populate('userId', 'email');
  res.json(list);
});
router.post('/admin/approve/:id', admin, async (req, res) => {
  const topup = await TopUp.findById(req.params.id);
  if (!topup) return res.status(404).json({ error: 'الطلب ما موجود' });
  if (topup.status !== 'pending') return res.status(400).json({ error: 'الطلب اتعالج قبل كده' });
  topup.status = 'approved'; await topup.save();
  await User.findByIdAndUpdate(topup.userId, { $inc: { balance: topup.amount } });
  res.json({ success: true });
});
router.post('/admin/reject/:id', admin, async (req, res) => {
  const topup = await TopUp.findByIdAndUpdate(req.params.id, { status: 'rejected' });
  if (!topup) return res.status(404).json({ error: 'الطلب ما موجود' });
  res.json({ success: true });
});
module.exports = router;
