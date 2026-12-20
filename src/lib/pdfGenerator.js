import { jsPDF } from 'jspdf';
import * as autoTableModule from 'jspdf-autotable';
import { formatDate, formatLongToday, getTripStatus } from '../utils/dates';
import { formatRoute } from '../utils/airports';

// jspdf-autotable ships a UMD build; depending on the bundler, its default export
// can arrive as the function itself or wrapped in another { default } object.
const autoTable =
  typeof autoTableModule.default === 'function'
    ? autoTableModule.default
    : autoTableModule.default?.default ?? autoTableModule.autoTable;

const INK = [15, 23, 42];
const MUTED = [100, 116, 139];
const PRIMARY = [37, 99, 235];
const LINE = [226, 232, 240];

function slug(text) {
  return String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'record';
}

/**
 * Builds and downloads a PDF.
 * @param {Array} records travel records to include
 * @param {{subtitle?: string, filename?: string}} options
 */
export function generateTravelPdf(records, options = {}) {
  if (!records || records.length === 0) {
    throw new Error('There are no records to export.');
  }

  const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(...INK);
  doc.text('My Travel Manager', margin, 56);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...MUTED);
  doc.text(options.subtitle || 'Travel Records', margin, 74);
  doc.text(`Generated on ${formatLongToday()}`, pageWidth - margin, 56, { align: 'right' });
  doc.text(`${records.length} record${records.length === 1 ? '' : 's'}`, pageWidth - margin, 74, {
    align: 'right',
  });

  doc.setDrawColor(...PRIMARY);
  doc.setLineWidth(1.5);
  doc.line(margin, 88, pageWidth - margin, 88);

  autoTable(doc, {
    startY: 104,
    margin: { left: margin, right: margin, bottom: 50 },
    head: [['#', 'Name', 'Mobile', 'Going Date', 'Staying Days', 'Coming Date', 'Flight Name', 'From -> To', 'Status']],
    body: records.map((r, i) => [
      String(i + 1),
      r.name,
      r.mobile_number || '-',
      formatDate(r.going_date),
      String(r.staying_days),
      formatDate(r.coming_date),
      r.flight_name,
      formatRoute(r, '->').replace(/—/g, '-'),
      getTripStatus(r),
    ]),
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 6,
      textColor: INK,
      lineColor: LINE,
      lineWidth: 0.5,
      overflow: 'linebreak',
      valign: 'middle',
    },
    headStyles: { fillColor: PRIMARY, textColor: 255, fontStyle: 'bold', halign: 'left' },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { cellWidth: 24, halign: 'center' },
      4: { halign: 'center', cellWidth: 62 },
    },
  });

  // Page numbers (added after layout so the total is known)
  const pages = doc.getNumberOfPages();
  const pageHeight = doc.internal.pageSize.getHeight();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text('My Travel Manager', margin, pageHeight - 24);
    doc.text(`Page ${i} of ${pages}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
  }

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = options.filename || `travel-records-${stamp}.pdf`;
  doc.save(filename);
  return filename;
}

export function exportSingleRecord(record) {
  return generateTravelPdf([record], {
    subtitle: `Travel Record - ${record.name}`,
    filename: `travel-${slug(record.name)}-${record.going_date}.pdf`,
  });
}
