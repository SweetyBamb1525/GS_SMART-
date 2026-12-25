// Central configuration rules. Same logic is mirrored in client/src/rules.js
const COLS = { 2: 2, 4: 4, 6: 6, 8: 8, 12: 6, 16: 8, 18: 6 };
function layout(mods, size, types) {
  const cols = COLS[size] || 6, rows = Math.ceil(size / cols);
  let r = 0, c = 0; const items = [];
  for (let i = 0; i < mods.length; i++) {
    const s = types[mods[i].type]?.size || 1;
    if (s > cols) return null;
    if (c + s > cols) { r++; c = 0; }
    if (r >= rows) return null;
    items.push({ i, r, c, s }); c += s;
  }
  return { cols, rows, items };
}
function validate(cfg, catalog) {
  const e = [];
  const s = catalog.series.find(x => x.id === cfg.series);
  if (!s) return ['Unknown series'];
  if (!s.materials.includes(cfg.material)) e.push(`${cfg.material} is not available for ${s.name}`);
  if (cfg.material !== 'Glass' && !(s.finishes[cfg.material] || []).includes(cfg.finish)) e.push(`${cfg.finish} finish is not supported for ${cfg.material}`);
  if (!catalog.panelColors.some(c => c.name === cfg.panelColor)) e.push('Invalid panel colour');
  if (s.hasEdge) { if (!catalog.edgeColors.some(c => c.name === cfg.edgeColor)) e.push('Invalid edge colour'); }
  else if (cfg.edgeColor) e.push(`${s.name} has no edge/frame colour option`);
  if (!s.modules.includes(cfg.size)) e.push(`${cfg.size}M is not supported for ${s.name}`);
  const types = Object.fromEntries(catalog.moduleTypes.map(t => [t.id, t.cat === 'socket' ? { ...t, size: 2 } : t]));
  const mods = cfg.modules || [];
  mods.forEach((m, i) => {
    const t = types[m.type];
    if (!t) return e.push(`Module ${i + 1}: unknown type`);
    if (t.allowedSeries && !t.allowedSeries.includes(s.id)) e.push(`${t.label} is not compatible with ${s.name}`);
    if (m.color && !s.icon.rgb) e.push(`${s.name} does not support custom icon colours`);
    if (m.icon && s.icon.mode !== 'library') e.push(`${s.name} uses a fixed icon (no icon library)`);
  });
  if (!layout(mods, cfg.size, types)) e.push(`Modules exceed the ${cfg.size}M board capacity`);
  return e;
}
module.exports = { COLS, layout, validate };
