const bcrypt = require('bcryptjs');
const { User, Setting } = require('./models');
const { setSetting } = require('./utils');

// ------------------------------------------------------------------
// DEFAULT PRODUCT DATABASE  (single source of truth, editable in Admin)
// Items marked needsVerification were NOT supplied in the brief with exact
// values - the GS Smart team must confirm them in Admin > Catalog.
// ------------------------------------------------------------------
const ALL = ['touch', 'edge', 'coloredge', 'royal'];
const catalog = {
  series: [
    { id: 'touch', name: 'Touch Series', desc: 'Step into silent, smooth, and precise touch control with minimalistic design.', modules: [2, 4, 6, 8, 12, 16, 18], hasEdge: false,
      icon: { mode: 'static', shape: 'square', dots: 1, sizeMm: 7, rgb: false, on: '#2f6bff', off: '#ffffff', note: 'Blue when ON, white when OFF. Static icon (no customization).' },
      materials: ['Glass', 'Acrylic'], finishes: { Glass: ['Glossy', 'Matte'], Acrylic: ['Glossy', 'Matte'] }, image: 'https://gsind.co.in/wp-content/uploads/2025/11/Image-04_2-1-scaled.webp',
      features: ['10A/23A relay', 'Dimmable and hum-free fan control', '3-phase and inverter compatible', 'Over/Under voltage and surge protection', 'Life: up to 10,00,000 touches'], warranty: '5-year warranty' },
    { id: 'edge', name: 'Edge Series', desc: 'Premium edge finishing for a defined, luxury look.', modules: [2, 4, 6, 8, 12], hasEdge: true,
      icon: { mode: 'static', shape: 'circle', dots: 2, sizeMm: 8, rgb: false, on: '#ffffff', off: '#6b6b6b', needsVerification: true, note: 'Static icon. ON/OFF illumination colours to be confirmed by GS Smart team.' },
      materials: ['Glass', 'Acrylic'], finishes: { Glass: ['Glossy', 'Matte'], Acrylic: ['Glossy', 'Matte'] }, image: 'https://gsind.co.in/wp-content/uploads/2025/11/Image-07_1-1-scaled.webp',
      features: ['Same as Touch Series plus enhanced frame durability'], warranty: '' },
    { id: 'coloredge', name: 'Color Edge Series', desc: 'Add personality with icon colour control, RGB lighting, and customizable panel shades.', modules: [2, 4, 6, 8, 12], hasEdge: true,
      icon: { mode: 'library', rgb: true, on: '#ffffff', off: '#8a8a8a', note: '500+ icon choices with RGB LED icon colour control' },
      materials: ['Glass', 'Acrylic'], finishes: { Glass: ['Glossy', 'Matte'], Acrylic: ['Glossy', 'Matte'] }, image: 'https://gsind.co.in/wp-content/uploads/2025/11/color-series.webp',
      features: ['All Smart Touch features', 'Full customization', 'Perfect for designer homes and mood lighting'], warranty: '' },
    { id: 'royal', name: 'Royal Series', desc: 'The ultimate luxury finish: premium trims, advanced touch sensors, RGB icons and full customization.', modules: [2, 4, 6, 8, 12], hasEdge: true,
      icon: { mode: 'library', rgb: true, on: '#ffffff', off: '#8a8a8a', note: '500+ icon options with RGB colour control' },
      materials: ['Glass', 'Acrylic'], finishes: { Glass: ['Glossy', 'Matte'], Acrylic: ['Glossy', 'Matte'] }, image: 'https://gsind.co.in/wp-content/uploads/2025/11/Image-10-1-scaled.webp',
      edgeNote: 'VERIFY: website lists premium metal edges as Gold, Chrome, Rose Gold for Royal; brief lists all five edge colours.',
      features: ['Elite design', 'High-precision touch', 'Inverter and 3-phase supported', 'Full safety suite', 'Long lifespan'], warranty: '5-year warranty' },
  ],
  materialInfo: { Glass: { desc: 'Glass panel. Add official description in Admin.', image: '' }, Acrylic: { desc: 'Acrylic panel. Add official description in Admin.', image: '' } },
  panelColors: [['Black', '#141414'], ['White', '#f4f4f2'], ['Grey', '#7d7f83'], ['Silver', '#c4c7cc'], ['Gold', '#c9a24b'], ['Blue', '#1f3f8f']].map(([name, hex]) => ({ name, hex })),
  edgeColors: [['Black', '#0a0a0a'], ['Gold', '#d4af37'], ['Matte Silver', '#a9acb0'], ['Silver Chrome', '#e3e6ea'], ['Rose Gold', '#b76e79']].map(([name, hex]) => ({ name, hex })),
  // size = number of module slots occupied. ALL sizes are placeholders -> verify in Admin.
  moduleTypes: [
    { id: 'sw6', label: '6A Switch', cat: 'switch', size: 1, spec: '6A', icon: 'light', allowedSeries: ALL, needsVerification: true },
    { id: 'sw16', label: '16A Switch', cat: 'switch', size: 1, spec: '16A', icon: 'ac', allowedSeries: ALL, needsVerification: true },
    { id: 'fan', label: 'Fan Regulator', cat: 'fan', size: 2, spec: 'Fan speed control', icon: 'fan', allowedSeries: ALL, needsVerification: true },
    { id: 'dimmer', label: 'Dimmer', cat: 'dimmer', size: 2, spec: 'Light dimming', icon: 'bulb', allowedSeries: ALL, needsVerification: true },
    { id: 'sock6', label: '6A Socket', cat: 'socket', size: 1, spec: '6A socket', icon: 'socket', allowedSeries: ALL, needsVerification: true },
    { id: 'sock16', label: '16A Socket', cat: 'socket', size: 2, spec: '16A socket', icon: 'socket', allowedSeries: ALL, needsVerification: true },
    { id: 'rj45', label: 'RJ45 Socket', cat: 'data', size: 1, spec: 'RJ45 data', icon: 'socket', allowedSeries: ALL, needsVerification: true },
    { id: 'tel', label: 'Telephone Socket', cat: 'phone', size: 1, spec: 'RJ11 telephone', icon: 'socket', allowedSeries: ALL, needsVerification: true },
  ],
  ledColors: [['Warm White', '#ffd9a0'], ['White', '#ffffff'], ['Blue', '#2f6bff'], ['Red', '#ff3b30'], ['Green', '#22c55e'], ['Purple', '#a855f7'], ['Orange', '#ff9500'], ['Cyan', '#06b6d4']].map(([name, hex]) => ({ name, hex })),
  iconCategories: ['Lighting', 'Fans', 'Appliances', 'Entertainment', 'Curtains', 'Security', 'Climate Control', 'Other'],
  icons: [
    ['light', 'Light', 'Lighting', '💡'], ['bulb', 'Bulb', 'Lighting', '🔆'], ['chandelier', 'Chandelier', 'Lighting', '🕯️'], ['lamp', 'Lamp', 'Lighting', '🛋️'], ['night', 'Night Lamp', 'Lighting', '🌙'],
    ['fan', 'Fan', 'Fans', '🌀'], ['exhaust', 'Exhaust', 'Fans', '💨'],
    ['ac', 'AC', 'Climate Control', '❄️'], ['heater', 'Heater', 'Climate Control', '🔥'], ['geyser', 'Geyser', 'Appliances', '🚿'],
    ['tv', 'TV', 'Entertainment', '📺'], ['music', 'Music', 'Entertainment', '🎵'],
    ['curtain', 'Curtain', 'Curtains', '🪟'], ['blind', 'Blinds', 'Curtains', '▤'],
    ['bell', 'Door Bell', 'Security', '🔔'], ['door', 'Door', 'Security', '🚪'], ['lock', 'Lock', 'Security', '🔒'], ['cctv', 'CCTV', 'Security', '📹'],
    ['socket', 'Socket', 'Appliances', '🔌'], ['fridge', 'Fridge', 'Appliances', '🧊'], ['wash', 'Washing Machine', 'Appliances', '🧺'], ['mixer', 'Mixer', 'Appliances', '🥤'],
    ['pump', 'Water Pump', 'Other', '💧'], ['garden', 'Garden', 'Other', '🌿'], ['gate', 'Gate', 'Other', '⛩️'], ['power', 'Power', 'Other', '⏻'],
  ].map(([id, label, cat, glyph]) => ({ id, label, cat, glyph })),
};

const pricing = {
  enabled: false, gstPercent: 0, installationPerBoard: 0, iconCustomization: 0,
  series: Object.fromEntries(catalog.series.map(s => [s.id, 0])),
  materials: { Glass: 0, Acrylic: 0 },
  sizes: { 2: 0, 4: 0, 6: 0, 8: 0, 12: 0, 16: 0, 18: 0 },
  edge: Object.fromEntries(catalog.edgeColors.map(c => [c.name, 0])),
  modules: Object.fromEntries(catalog.moduleTypes.map(t => [t.id, 0])),
};

const U = 'https://gsind.co.in/wp-content/uploads/';
const waEnv = /^\d{10,15}$/.test(process.env.WHATSAPP_NUMBER || '') ? process.env.WHATSAPP_NUMBER : '919511810563';
const content = {
  contact: { whatsapp: waEnv, phone: '+91 95118 10563', email: 'contact@gsind.co.in', address: 'PLOT NO 15, SR. NO 229/3, NIMBALAK, BYPASS, MIDC, Ahilya Nagar, Maharashtra 414111', website: 'https://gsind.co.in/',
    linkedin: 'https://www.linkedin.com/company/g_s_smart/', facebook: 'https://www.facebook.com/profile.php?id=61586175103024', instagram: 'https://www.instagram.com/gs_smart_official/' },
  site: {
    hero: U + '2025/11/Image-15-1-scaled.webp',
    intro: 'For over 10 years, GS Industries has been a leading name in electrical manufacturing, delivering quality products for industries, homes and businesses.',
    showcase: [U + '2025/10/Image-06-scaled.webp', U + '2025/10/Image-05-scaled.webp', U + '2025/11/Image-11_1-1-scaled.webp'],
    features: [
      { title: 'Noiseless operation', text: 'Unlike mechanical switches that click, touch-sensitive smart switches work silently, ideal for bedrooms, offices and noise-sensitive spaces.', image: U + '2025/03/01.png' },
      { title: 'Multicolour icon variants', text: 'Match the switch panel to your interior with stylish icon colours that improve visibility and personalization.', image: U + '2025/03/15.png' },
      { title: 'Durable frame', text: 'Built with high-quality materials for long-lasting performance, protecting internal components from dust, wear and impacts.', image: U + '2025/03/14.png' },
      { title: 'Elegant chrome bezels', text: 'Chrome-finished bezels add a premium touch that complements modern interiors.', image: U + '2025/03/12.png' },
    ],
    why: [['Touch & remote control', 'Sleek touch panels with remote access via mobile apps, voice assistants and IR remotes.'], ['Modular elegance', 'Modular smart panels in multiple sizes and finishes.'], ['Wi-Fi enabled', 'Operate lights, fans and appliances from anywhere with internet.'], ['Voice control compatible', 'Works with Amazon Alexa and Google Assistant.'], ['Energy efficiency', 'Smart scheduling and usage tracking.'], ['Retrofit-friendly', 'Easy to install in existing switchboards, no rewiring needed.']],
    smartFeatures: ['Scene creation (Movie Mode, Night Mode)', 'Timer and scheduling', 'Overload protection', 'Fan speed control', 'RGB backlit touch panels'],
    range: ['Series: Touch, Edge, Color, Royal', '1-4 gang smart touch switches', 'Smart fan regulators', 'Smart socket modules', 'IR remote control panels', 'Wi-Fi and app-based control units'],
    applications: ['Residential homes', 'Apartments and smart homes', 'Commercial spaces', 'Hotels and hospitality', 'Smart classrooms', 'Showrooms and retail stores', 'Offices and meeting rooms'],
    clients: ['ctr-manufacturing', 'offshore', 'logenix', 'gokul-industries', 'crompton-greaves', 'schneider-electric', 'speciality-enterprises', 'gs-enterprises'].map(n => ({ name: n.replace(/-/g, ' '), image: U + '2025/07/' + n + '.png' })),
  },
  warranty: '',
  notes: ['Final quotation is subject to technical verification and company approval.', 'Product specifications are as per approved GS Smart data.'],
  stats: [{ label: 'Years of manufacturing experience', value: '10+' }],
  certifications: [], awards: [],
  testimonials: [
    { name: 'Arun Mehta', role: 'Electrical Contractor', rating: 5, verified: true, text: 'We have been sourcing electrical panels and conduit pipes from GS Industries for over two years. Product quality, timely support and pricing have consistently exceeded our expectations.' },
    { name: 'Neha Sharma', role: 'Project Manager', rating: 5, verified: true, text: 'GS Industries has been instrumental in supplying smart switches and electrical fittings for our residential projects. Their team is responsive and the products are technically sound.' },
    { name: 'Vikram Saini', role: 'Plant Head', rating: 5, verified: true, text: 'What sets GS Industries apart is attention to detail and a strong commitment to safety standards.' },
    { name: 'Pooja Jain', role: 'Interior Designer', rating: 5, verified: true, text: 'We have used GS Industries smart switches in several automation projects. They look sleek and work flawlessly.' },
  ],
  projects: [], videos: [],
  gallery: [
    { url: U + '2025/10/Image-06-scaled.webp', caption: 'GS Smart switches', category: 'Products' },
    { url: U + '2025/10/Image-05-scaled.webp', caption: 'GS Smart switches', category: 'Products' },
    { url: U + '2025/11/Image-11_1-1-scaled.webp', caption: 'GS Smart switches', category: 'Products' },
    { url: U + '2025/10/IMG_20191128_215233-scaled.webp', caption: 'Manufacturing', category: 'Manufacturing' },
    { url: U + '2025/10/IMG_20191128_215420-scaled.webp', caption: 'Manufacturing', category: 'Manufacturing' },
    { url: U + '2025/10/IMG_20170925_172630-scaled.webp', caption: 'Manufacturing', category: 'Manufacturing' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-40.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-50.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-1.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-2.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-3.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-4.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-5.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-6.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-7.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-8.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-9.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-10.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-11.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-12.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-13.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-14.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-15.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-16.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-17.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-18.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-19.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-20.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-21.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-22.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-23.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-24.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-25.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-26.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-27.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-28.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-29.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
    { url: U + '2026/02/GS-Industries-GSIND-GSSmart-Smart-Launch-Event-Images-30.webp', caption: 'GS Smart launch event', category: 'Launch Event' },
  ],
  faqs: [
    { q: 'What are the four GS Smart series?', a: 'GS Smart offers Touch, Edge, Color Edge and Royal series of smart touch switches.' },
    { q: 'What module sizes are available?', a: 'Touch Series: 2M, 4M, 6M, 8M, 12M, 16M and 18M. Edge, Color Edge and Royal: 2M, 4M, 6M, 8M and 12M.' },
    { q: 'Which materials and colours are available?', a: 'Panels come in Glass or Acrylic (glossy and matte). Panel colours: Grey, Silver, Gold, Blue, Black and White. Edge, Color Edge and Royal offer edge colours such as Black, Gold, Matte Silver, Silver Chrome and Rose Gold.' },
    { q: 'Can I customize icon colours?', a: 'Yes on Color Edge and Royal series, which offer 500+ icon choices with RGB LED icon colour control. Touch and Edge have static icons with no customization.' },
    { q: 'Do GS Smart switches work with voice assistants?', a: 'They are compatible with Amazon Alexa and Google Assistant, and can also be controlled from mobile apps and IR remotes.' },
    { q: 'Can I install smart switches if my wiring is already complete?', a: 'GS Smart switches are retrofit-friendly and easy to install in existing switchboards without rewiring.' },
    { q: 'What smart features are included?', a: 'Scene creation (Movie Mode, Night Mode), timer and scheduling, overload protection, fan speed control and RGB backlit touch panels.' },
    { q: 'What is the warranty?', a: 'The Touch Series and Royal Series come with a 5-year warranty. Please contact the GS Smart team for other series.' },
    { q: 'What are the Touch Series technical features?', a: '10A/23A relay, dimmable and hum-free fan control, 3-phase and inverter compatible, over/under voltage and surge protection, and life of up to 10,00,000 touches.' },
  ],
};

exports.seed = async () => {
  const ver = (await Setting.findOne({ key: 'seedVersion' }))?.value;
  if (ver !== 2) { await setSetting('catalog', catalog); await setSetting('content', content); await setSetting('seedVersion', 2); }
  const cat = (await Setting.findOne({ key: 'catalog' }))?.value;
  if (cat && !cat.moduleTypes.some(t => t.id === 'tuner')) { // add new modules without wiping admin edits
    cat.moduleTypes = cat.moduleTypes.map(t => (['fan', 'dimmer'].includes(t.id) ? { ...t, size: 1 } : t));
    const extra = (id, label, c, spec) => ({ id, label, cat: c, size: 1, spec, icon: 'light', allowedSeries: ALL, needsVerification: true });
    cat.moduleTypes.push(extra('sw2w', 'Two-Way Switch', 'switch', 'Two-way'), extra('tuner', 'Tuner', 'tuner', 'Light tuning'));
    await setSetting('catalog', cat);
  }
  if (!(await Setting.findOne({ key: 'pricing' }))) await setSetting('pricing', pricing);
  const email = (process.env.ADMIN_EMAIL || '').toLowerCase();
  if (email && !(await User.findOne({ email }))) {
    await User.create({ name: 'GS Smart Admin', email, role: 'admin', passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'ChangeMe@123', 10) });
    console.log('👤 Admin user created:', email);
  }
};
