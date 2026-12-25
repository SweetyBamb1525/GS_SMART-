require('dotenv').config();
const express = require('express'), cors = require('cors'), helmet = require('helmet'), rateLimit = require('express-rate-limit');
const path = require('path'), fs = require('fs');
if (!process.env.JWT_SECRET) { // generate once and keep, so logins survive restarts
  const f = path.join(__dirname, '.jwt-secret');
  if (!fs.existsSync(f)) fs.writeFileSync(f, require('crypto').randomBytes(32).toString('hex'));
  process.env.JWT_SECRET = fs.readFileSync(f, 'utf8').trim();
}
const connectDB = require('./config/db');
const { seed } = require('./seed');
const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: false }));
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json({ limit: '2mb' }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 400 }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60_000, max: 60 }));
const up = path.join(__dirname, 'uploads'); fs.mkdirSync(up, { recursive: true });
app.use('/uploads', express.static(up));
app.get('/api/health', (q, s) => s.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/designs', require('./routes/designs'));
app.use('/api/projects', require('./routes/projects'));
app.use('/api/enquiries', require('./routes/enquiries'));
app.use('/api/public', require('./routes/public'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/chat', require('./routes/chat'));
const dist = path.join(__dirname, '../client/dist');
if (fs.existsSync(dist)) { app.use(express.static(dist)); app.get('*', (q, s) => s.sendFile(path.join(dist, 'index.html'))); }
app.use((err, req, res, next) => { console.error(err); res.status(err.status || 500).json({ error: err.message || 'Server error' }); });
const PORT = process.env.PORT || 5000;
const logo = path.join(__dirname, '../client/public/logo.png');
if (!fs.existsSync(logo)) fetch('https://gsind.co.in/wp-content/uploads/2025/03/cropped-GS-Industries-Logo-icon-WHITE-BCK-1-270x270.png').then(r => (r.ok ? r.arrayBuffer() : Promise.reject())).then(b => { fs.mkdirSync(path.dirname(logo), { recursive: true }); fs.writeFileSync(logo, Buffer.from(b)); console.log('Logo downloaded from gsind.co.in'); }).catch(() => {});
connectDB().then(seed).then(() => app.listen(PORT, () => console.log(`🚀 GS Smart API on http://localhost:${PORT}`))).catch(e => { console.error('Startup failed:', e.message); process.exit(1); });
