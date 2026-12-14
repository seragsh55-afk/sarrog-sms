const jwt = require('jsonwebtoken');
function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'سجل دخول أول' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: decoded.id }; next();
  } catch { res.status(401).json({ error: 'التوكن منتهي، سجل دخول تاني' }); }
}
function admin(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token || token !== process.env.ADMIN_TOKEN) return res.status(403).json({ error: 'ما عندك صلاحية أدمن' });
  next();
}
module.exports = auth; module.exports.admin = admin;
