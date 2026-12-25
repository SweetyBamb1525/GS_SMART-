// Admin-controlled price engine. Returns null unless admin enabled pricing.
exports.estimate = (cfg, p) => {
  if (!p || !p.enabled) return null;
  const n = v => Number(v) || 0; const items = [];
  const add = (label, amount, group) => items.push({ label, amount: n(amount), group });
  add(`Series: ${cfg.series}`, p.series?.[cfg.series], 'product');
  add(`Material: ${cfg.material}`, p.materials?.[cfg.material], 'product');
  add(`Size: ${cfg.size}M`, p.sizes?.[cfg.size], 'product');
  if (cfg.edgeColor) add(`Edge/frame: ${cfg.edgeColor}`, p.edge?.[cfg.edgeColor], 'custom');
  (cfg.modules || []).forEach(m => {
    add(`Module: ${m.type}`, p.modules?.[m.type], 'product');
    if (m.icon || m.color) add('Icon customization', p.iconCustomization, 'custom');
  });
  const sum = g => items.filter(i => i.group === g).reduce((a, b) => a + b.amount, 0);
  const subtotal = sum('product'), customization = sum('custom');
  const gst = (subtotal + customization) * n(p.gstPercent) / 100;
  const installation = n(p.installationPerBoard);
  return { items, subtotal, customization, gst, installation, total: subtotal + customization + gst + installation,
    note: 'Estimate only. Final quotation is subject to technical verification and company approval.' };
};
