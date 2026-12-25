const PDFDocument = require('pdfkit');
const fs = require('fs'); const path = require('path');
const { layout, COLS } = require('./rules');
const { estimate } = require('./pricing');
const GOLD = '#C9A24B', DARK = '#0b0b0b';
const logoPath = path.join(__dirname, '../client/public/logo.png');
const lum = h => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; };

function drawBoard(doc, cfg, catalog, x, y, maxW) {
  const types = Object.fromEntries(catalog.moduleTypes.map(t => [t.id, t]));
  const lay = layout(cfg.modules || [], cfg.size, types) || { cols: COLS[cfg.size] || 6, rows: 1, items: [] };
  const slot = Math.min(52, (maxW - 20) / lay.cols), pad = 10;
  const W = lay.cols * slot + pad * 2, H = lay.rows * slot + pad * 2;
  const panel = catalog.panelColors.find(c => c.name === cfg.panelColor)?.hex || '#111';
  const edge = cfg.edgeColor && catalog.edgeColors.find(c => c.name === cfg.edgeColor)?.hex;
  doc.save().lineWidth(edge ? 4 : 1).roundedRect(x, y, W, H, 6).fillAndStroke(panel, edge || '#666').restore();
  const light = lum(panel) > 0.55;
  lay.items.forEach(it => {
    const m = cfg.modules[it.i], t = types[m.type];
    const bx = x + pad + it.c * slot + 3, by = y + pad + it.r * slot + 3, bw = it.s * slot - 6, bh = slot - 6;
    doc.save().roundedRect(bx, by, bw, bh, 3).fillOpacity(0.18).fill(light ? '#000' : '#fff').restore();
    doc.save().fillColor(m.color || (light ? '#333' : '#eee')).fontSize(6).text(t.label, bx, by + bh / 2 - 3, { width: bw, align: 'center' }).restore();
  });
  return H;
}

function page(doc, d, ctx, idx, total) {
  const { catalog, content, pricing, customerName, projectName } = ctx;
  const cfg = d.config; const s = catalog.series.find(x => x.id === cfg.series) || { name: cfg.series, icon: {} };
  const types = Object.fromEntries(catalog.moduleTypes.map(t => [t.id, t]));
  doc.rect(0, 0, 595, 96).fill(DARK);
  if (fs.existsSync(logoPath)) { try { doc.image(logoPath, 36, 14, { height: 68 }); } catch (e) { /* ignore bad image */ } }
  else doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(26).text('GS SMART', 36, 30);
  doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(13).text('SWITCHBOARD CONFIGURATION', 200, 28, { align: 'right', width: 360 });
  doc.fillColor('#cfcfcf').font('Helvetica').fontSize(8).text('LIGHT UP YOUR HOME WITH SMARTER CHOICE', 200, 48, { align: 'right', width: 360 })
    .text('A product of G S Industries, Ahilyanagar, Maharashtra', 200, 62, { align: 'right', width: 360 });
  doc.rect(0, 96, 595, 3).fill(GOLD);
  let y = 118; doc.fillColor('#111').font('Helvetica-Bold').fontSize(15).text(d.name || 'Switchboard', 36, y); y += 24;
  const rows = [['Configuration ID', d.configId], ['Date', new Date(d.updatedAt || Date.now()).toLocaleDateString('en-IN')],
    ['Customer', customerName || d.customerName || '-'], ['Project', projectName || '-'], ['Room', d.room || '-'], ['Series', s.name],
    ['Material / Finish', `${cfg.material} / ${cfg.finish}`], ['Panel colour', cfg.panelColor], ['Edge colour', cfg.edgeColor || 'Not applicable'], ['Module size', `${cfg.size}M`]];
  doc.font('Helvetica').fontSize(9);
  rows.forEach(([k, v]) => { doc.fillColor('#777').text(k, 36, y, { width: 110 }); doc.fillColor('#111').text(String(v), 150, y, { width: 190 }); y += 15; });
  doc.fillColor('#777').fontSize(8).text('FRONT VIEW', 370, 122); const bh = drawBoard(doc, cfg, catalog, 370, 136, 190);
  y = Math.max(y, 136 + bh) + 14;
  doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(11).text('Switch / socket configuration', 36, y); y += 16;
  doc.font('Helvetica-Bold').fontSize(8).fillColor('#777'); ['#', 'Module', 'Spec', 'Modules', 'Icon', 'LED colour'].forEach((h, i) => doc.text(h, [36, 60, 170, 290, 340, 450][i], y)); y += 12;
  doc.font('Helvetica').fillColor('#111');
  (cfg.modules || []).forEach((m, i) => {
    const t = types[m.type] || {}; const ic = catalog.icons.find(z => z.id === m.icon)?.label;
    const led = s.icon?.rgb ? (m.color || 'Default') : (s.icon?.note || 'Fixed');
    [String(i + 1), t.label, t.spec, String(t.size), s.icon?.mode === 'library' ? (ic || '-') : `${s.icon?.shape || ''} static`, led].forEach((v, k) => doc.text(v || '-', [36, 60, 170, 290, 340, 450][k], y, { width: k === 5 ? 110 : 110, lineBreak: false }));
    y += 13; if (y > 700) { doc.addPage(); y = 50; }
  });
  if (!(cfg.modules || []).length) { doc.text('No modules added.', 36, y); y += 13; }
  y += 10;
  const est = estimate(cfg, pricing);
  if (est) {
    doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(11).text('Estimated price (approved rules)', 36, y); y += 16; doc.font('Helvetica').fontSize(9).fillColor('#111');
    [['Product subtotal', est.subtotal], ['Customization', est.customization], ['GST', est.gst], ['Installation', est.installation], ['Total estimate', est.total]].forEach(([k, v]) => { doc.text(k, 36, y); doc.text('INR ' + v.toFixed(2), 200, y); y += 13; });
    doc.fontSize(7).fillColor('#777').text(est.note, 36, y); y += 16;
  }
  doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(11).text('Important notes', 36, y); y += 14;
  doc.font('Helvetica').fontSize(8).fillColor('#333');
  (content.notes || []).forEach(n => { doc.text('• ' + n, 36, y, { width: 520 }); y = doc.y + 3; });
  doc.text('Warranty: ' + (s.warranty || content.warranty || 'As per GS Smart approved warranty terms - please contact the GS Smart team.'), 36, y, { width: 520 }); y = doc.y + 8;
  if (y > 740) { doc.addPage(); y = 50; }
  doc.rect(0, 790, 595, 52).fill(DARK);
  const c = content.contact || {};
  doc.fillColor(GOLD).fontSize(8).text(`GS Smart | G S Industries | ${c.address || ''} | ${c.phone || ''} ${c.email || ''} | ${c.website || ''}`, 36, 802, { width: 523, align: 'center' });
  doc.fillColor('#999').text(`Config ${d.configId}  -  Page ${idx + 1} of ${total}`, 36, 818, { width: 523, align: 'center' });
}

exports.send = (res, designs, ctx, filename, summary) => {
  const doc = new PDFDocument({ size: 'A4', margin: 36, bufferPages: false });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  doc.pipe(res);
  let first = true;
  if (summary) {
    doc.rect(0, 0, 595, 96).fill(DARK);
    doc.fillColor(GOLD).font('Helvetica-Bold').fontSize(24).text('GS SMART', 36, 30);
    doc.fontSize(12).text('PROJECT SUMMARY', 200, 36, { align: 'right', width: 360 });
    doc.rect(0, 96, 595, 3).fill(GOLD);
    let y = 120; doc.fillColor('#111').fontSize(18).text(summary.name, 36, y); y += 28;
    doc.font('Helvetica').fontSize(10).fillColor('#333');
    [`Client: ${summary.clientName || ctx.customerName || '-'}`, `Total boards: ${designs.length}`, `Date: ${new Date().toLocaleDateString('en-IN')}`, summary.details ? `Details: ${summary.details}` : ''].filter(Boolean).forEach(t => { doc.text(t, 36, y); y += 16; });
    y += 8; doc.font('Helvetica-Bold').fillColor(GOLD).text('Boards', 36, y); y += 16; doc.font('Helvetica').fillColor('#111').fontSize(9);
    designs.forEach((d, i) => { const s = ctx.catalog.series.find(x => x.id === d.config.series)?.name; doc.text(`${i + 1}. ${d.room || 'Unassigned'} - ${d.name} - ${s}, ${d.config.material}, ${d.config.panelColor}, ${d.config.size}M  (${d.configId})`, 36, y, { width: 523 }); y = doc.y + 4; if (y > 760) { doc.addPage(); y = 50; } });
    first = false;
  }
  designs.forEach((d, i) => { if (!first) doc.addPage(); first = false; page(doc, d, ctx, i, designs.length); });
  doc.end();
};
