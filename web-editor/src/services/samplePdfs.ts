import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export async function generateSampleInvoicePdf(): Promise<ArrayBuffer> {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  
  // Page 1: Invoice & Agreement
  const page1 = pdfDoc.addPage([600, 850]);
  const { width, height } = page1.getSize();
  
  // Header Banner
  page1.drawRectangle({
    x: 0,
    y: height - 100,
    width: width,
    height: 100,
    color: rgb(0.06, 0.09, 0.16),
  });
  
  page1.drawText('NOVA DIGITAL SOLUTIONS', {
    x: 40,
    y: height - 55,
    size: 22,
    font: fontBold,
    color: rgb(0.39, 0.40, 0.95), // Indigo
  });
  
  page1.drawText('Commercial Project Statement & Technical Invoice', {
    x: 40,
    y: height - 80,
    size: 11,
    font: font,
    color: rgb(0.8, 0.85, 0.95),
  });
  
  // Invoice Details
  page1.drawText('Invoice No: INV-2026-8941', { x: 40, y: height - 140, size: 12, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  page1.drawText('Date: October 02, 2026', { x: 40, y: height - 160, size: 10, font: font, color: rgb(0.3, 0.3, 0.3) });
  page1.drawText('Due Date: October 16, 2026', { x: 40, y: height - 175, size: 10, font: font, color: rgb(0.3, 0.3, 0.3) });
  
  page1.drawText('Billed To:', { x: 360, y: height - 140, size: 12, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  page1.drawText('Enterprise Client Corp.', { x: 360, y: height - 160, size: 10, font: font, color: rgb(0.3, 0.3, 0.3) });
  page1.drawText('Colombo 03, Sri Lanka', { x: 360, y: height - 175, size: 10, font: font, color: rgb(0.3, 0.3, 0.3) });
  
  // Table Header
  const tableTop = height - 220;
  page1.drawRectangle({
    x: 40,
    y: tableTop - 25,
    width: 520,
    height: 25,
    color: rgb(0.92, 0.94, 0.98),
  });
  
  page1.drawText('Description', { x: 50, y: tableTop - 18, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page1.drawText('Qty / Hours', { x: 280, y: tableTop - 18, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page1.drawText('Rate (USD)', { x: 380, y: tableTop - 18, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  page1.drawText('Amount (USD)', { x: 470, y: tableTop - 18, size: 10, font: fontBold, color: rgb(0.1, 0.1, 0.2) });
  
  // Table Rows
  const items = [
    { desc: 'Mobile PDF Reader & Editor Engine Architecture', qty: '40 hrs', rate: '$75.00', amount: '$3,000.00' },
    { desc: 'Document Conversion Engine (Word, Excel, PPTX)', qty: '35 hrs', rate: '$80.00', amount: '$2,800.00' },
    { desc: 'Electronic Signature & Canvas Annotation Module', qty: '25 hrs', rate: '$70.00', amount: '$1,750.00' },
    { desc: 'OCR Document Scanner & Camera Integration', qty: '20 hrs', rate: '$75.00', amount: '$1,500.00' },
    { desc: 'Cloud Storage Sync & Security Encryption', qty: '15 hrs', rate: '$80.00', amount: '$1,200.00' },
  ];
  
  let currentY = tableTop - 50;
  items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      page1.drawRectangle({
        x: 40,
        y: currentY - 8,
        width: 520,
        height: 24,
        color: rgb(0.97, 0.98, 1.0),
      });
    }
    page1.drawText(item.desc, { x: 50, y: currentY, size: 9, font: font, color: rgb(0.2, 0.2, 0.2) });
    page1.drawText(item.qty, { x: 280, y: currentY, size: 9, font: font, color: rgb(0.3, 0.3, 0.3) });
    page1.drawText(item.rate, { x: 380, y: currentY, size: 9, font: font, color: rgb(0.3, 0.3, 0.3) });
    page1.drawText(item.amount, { x: 470, y: currentY, size: 9, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
    currentY -= 28;
  });
  
  // Total Box
  page1.drawRectangle({
    x: 350,
    y: currentY - 50,
    width: 210,
    height: 40,
    color: rgb(0.93, 0.95, 1.0),
  });
  page1.drawText('TOTAL AMOUNT:', { x: 360, y: currentY - 35, size: 11, font: fontBold, color: rgb(0.2, 0.2, 0.5) });
  page1.drawText('$10,250.00', { x: 470, y: currentY - 35, size: 14, font: fontBold, color: rgb(0.06, 0.45, 0.25) });
  
  // Terms & Notes
  currentY -= 90;
  page1.drawText('Project Terms & Legal Acceptance:', { x: 40, y: currentY, size: 11, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  currentY -= 18;
  page1.drawText('1. All intellectual property generated in this cycle is assigned to the client.', { x: 40, y: currentY, size: 9, font: font, color: rgb(0.4, 0.4, 0.4) });
  currentY -= 15;
  page1.drawText('2. Electronic signatures placed on this document are legally binding under UETA guidelines.', { x: 40, y: currentY, size: 9, font: font, color: rgb(0.4, 0.4, 0.4) });
  currentY -= 15;
  page1.drawText('3. Payment due within 14 calendar days upon delivery validation.', { x: 40, y: currentY, size: 9, font: font, color: rgb(0.4, 0.4, 0.4) });
  
  // Signature Box Area
  currentY -= 50;
  page1.drawRectangle({
    x: 40,
    y: currentY - 55,
    width: 230,
    height: 60,
    borderColor: rgb(0.8, 0.8, 0.8),
    borderWidth: 1,
    color: rgb(0.98, 0.98, 0.98),
  });
  page1.drawText('Authorized Signature (Sign Here):', { x: 50, y: currentY - 15, size: 8, font: font, color: rgb(0.5, 0.5, 0.5) });
  
  page1.drawRectangle({
    x: 330,
    y: currentY - 55,
    width: 230,
    height: 60,
    borderColor: rgb(0.8, 0.8, 0.8),
    borderWidth: 1,
    color: rgb(0.98, 0.98, 0.98),
  });
  page1.drawText('Client Representative Approval:', { x: 340, y: currentY - 15, size: 8, font: font, color: rgb(0.5, 0.5, 0.5) });

  // Page 2: Project Specifications & Analytics
  const page2 = pdfDoc.addPage([600, 850]);
  page2.drawRectangle({
    x: 0,
    y: height - 60,
    width: width,
    height: 60,
    color: rgb(0.06, 0.09, 0.16),
  });
  
  page2.drawText('TECHNICAL ARCHITECTURE & SPECIFICATIONS', {
    x: 40,
    y: height - 40,
    size: 14,
    font: fontBold,
    color: rgb(0.9, 0.9, 1.0),
  });
  
  page2.drawText('Executive Summary', { x: 40, y: height - 100, size: 14, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  page2.drawText(
    'This mobile PDF workstation provides cross-platform document reading, smooth pen & touch annotation, electronic signature integration, and multi-format export capabilities for Microsoft Office Word (.docx), Microsoft Excel (.xlsx), and Microsoft PowerPoint (.pptx).',
    {
      x: 40,
      y: height - 125,
      size: 10,
      font: font,
      color: rgb(0.25, 0.25, 0.25),
      maxWidth: 520,
      lineHeight: 16,
    }
  );

  page2.drawText('Supported Conversions & Capabilities Matrix', { x: 40, y: height - 200, size: 13, font: fontBold, color: rgb(0.1, 0.1, 0.1) });
  
  const matrix = [
    '• PDF to Word (.docx) — Converts paragraph text, headings and body blocks',
    '• PDF to Excel (.xlsx) — Structured tabular data extraction into spreadsheet cells',
    '• PDF to PowerPoint (.pptx) — Slide presentation generated with page layouts',
    '• PDF to High-Res Images — Export pages as crisp PNG / JPG files',
    '• OCR Camera Scanner — Scans physical documents and turns them into editable text'
  ];
  
  let mY = height - 230;
  matrix.forEach(item => {
    page2.drawText(item, { x: 50, y: mY, size: 10, font: font, color: rgb(0.2, 0.3, 0.4) });
    mY -= 24;
  });

  const pdfBytes = await pdfDoc.save();
  return pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength);
}
