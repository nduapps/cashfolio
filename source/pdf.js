/* CashFolio PDF statements (Phase 3). Built into pdf.bundle.js with esbuild. */
import { jsPDF } from 'jspdf';
import { autoTable } from 'jspdf-autotable';

// Standard PDF fonts only cover Western European letters, so accents like ọ, ị, ụ are simplified.
const clean = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2212]/g, '-').replace(/[^\x20-\x7E\u00A0-\u00FF]/g, '');

window.makeStatement = spec => {
  const d = new jsPDF({ unit: 'pt', format: 'a4' });
  const W = d.internal.pageSize.getWidth(), H = d.internal.pageSize.getHeight();
  d.setFillColor(0, 153, 90); d.rect(0, 0, W, 78, 'F');
  d.setTextColor(255, 255, 255); d.setFont('helvetica', 'bold'); d.setFontSize(19);
  d.text(clean(spec.title), 40, 36);
  d.setFont('helvetica', 'normal'); d.setFontSize(10);
  d.text(clean(spec.subtitle), 40, 58);
  d.setFont('helvetica', 'bold'); d.setFontSize(11); d.text(clean(spec.app), W - 40, 36, { align: 'right' });
  d.setFont('helvetica', 'normal'); d.setFontSize(9); d.text(clean(spec.statementLabel), W - 40, 58, { align: 'right' });
  let y = 100;
  const n = spec.summary.length, gap = 10, bw = (W - 80 - gap * (n - 1)) / n;
  spec.summary.forEach((s, i) => {
    const x = 40 + i * (bw + gap);
    d.setFillColor(234, 250, 242); d.roundedRect(x, y, bw, 50, 6, 6, 'F');
    d.setFontSize(8.5); d.setTextColor(90, 98, 94); d.text(clean(s[0]), x + 10, y + 18);
    d.setFontSize(13); d.setFont('helvetica', 'bold');
    if (s[2] === 'neg') d.setTextColor(201, 48, 44); else d.setTextColor(11, 11, 16);
    d.text(clean(s[1]), x + 10, y + 38); d.setFont('helvetica', 'normal');
  });
  y += 72;
  const foot = () => { d.setFontSize(8); d.setTextColor(120, 120, 120); d.text(clean(spec.footer), 40, H - 22); d.text(clean(spec.pageLabel) + ' ' + d.internal.getNumberOfPages(), W - 40, H - 22, { align: 'right' }); };
  autoTable(d, {
    startY: y, head: [spec.head.map(clean)], body: spec.rows.map(r => r.map(clean)),
    styles: { fontSize: 8.5, cellPadding: 4, textColor: [20, 20, 20], lineColor: [225, 231, 227], lineWidth: 0.4 },
    headStyles: { fillColor: [0, 122, 71], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 252, 250] },
    columnStyles: spec.colStyles || {}, margin: { left: 40, right: 40, bottom: 40 }, didDrawPage: foot
  });
  if (spec.cats && spec.cats.length) {
    autoTable(d, {
      startY: d.lastAutoTable.finalY + 22, head: [[clean(spec.catsTitle), clean(spec.amountLabel)]], body: spec.cats.map(r => r.map(clean)),
      styles: { fontSize: 9, cellPadding: 4, lineColor: [225, 231, 227], lineWidth: 0.4 }, headStyles: { fillColor: [0, 122, 71] },
      columnStyles: { 1: { halign: 'right' } }, margin: { left: 40, right: W / 2 }, didDrawPage: foot
    });
  }
  return d.output('blob');
};
