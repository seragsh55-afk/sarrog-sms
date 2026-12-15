const FIVESIM_URL = 'https://5sim.net/v1';
async function buyNumber(product = 'whatsapp', country = 'usa') {
  const res = await fetch(`${FIVESIM_URL}/user/buy/activation/${country}/any/${product}`, {
    headers: { Authorization: `Bearer ${process.env.FIVESIM_API_KEY}`, Accept: 'application/json' }
  });
  if (!res.ok) throw new Error('ما قدرنا نشتري رقم');
  return res.json();
}
async function checkCode(orderId) {
  const res = await fetch(`${FIVESIM_URL}/user/check/${orderId}`, {
    headers: { Authorization: `Bearer ${process.env.FIVESIM_API_KEY}`, Accept: 'application/json' }
  });
  return res.json();
}
module.exports = { buyNumber, checkCode };
