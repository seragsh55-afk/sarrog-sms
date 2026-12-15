const Rental = require('../models/Rental');
const Message = require('../models/Message');
async function cleanup() {
  try {
    const expired = await Rental.find({ status: 'active', expiresAt: { $lt: new Date() } });
    for (let r of expired) {
      r.status = 'expired'; await r.save();
      await Message.deleteMany({ rentalId: r._id });
      console.log(`انتهى إيجار ${r.phone} وتم مسح رسائلو`);
    }
  } catch (e) { console.error('Cleanup error:', e.message); }
}
setInterval(cleanup, 60000);
