import * as pdfjsLib from 'pdfjs-dist';
import { Document as DocxDocument, Paragraph, TextRun, HeadingLevel, Packer } from 'docx';
import * as XLSX from 'xlsx';
import pptxgen from 'pptxgenjs';
import { PdfService } from './pdfService';
import { ConversionResult, ExportFormat } from '../types';

export class ConverterService {
  /**
   * Universal convert dispatcher
   */
  static async convertPdf(
    doc: pdfjsLib.PDFDocumentProxy,
    format: ExportFormat,
    baseFileName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    const cleanBaseName = baseFileName.replace(/\.[^/.]+$/, '');
    onProgress?.(15, 'Extracting text and structure from PDF...');
    
    const pagesData = await PdfService.extractTextFromPdf(doc);

    switch (format) {
      case 'docx':
        return await this.exportToDocx(pagesData, cleanBaseName, onProgress);
      case 'xlsx':
        return await this.exportToXlsx(pagesData, cleanBaseName, onProgress);
      case 'pptx':
        return await this.exportToPptx(doc, pagesData, cleanBaseName, onProgress);
      case 'txt':
        return await this.exportToTxt(pagesData, cleanBaseName, onProgress);
      case 'md':
        return await this.exportToMarkdown(pagesData, cleanBaseName, onProgress);
      case 'images':
        return await this.exportToImages(doc, cleanBaseName, onProgress);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  }

  /**
   * 1. Export PDF to Microsoft Word (.docx)
   */
  private static async exportToDocx(
    pagesData: { page: number; text: string; lines: string[] }[],
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(45, 'Formatting Microsoft Word (.docx) paragraphs...');

    const docxParagraphs: Paragraph[] = [];

    // Title header
    docxParagraphs.push(
      new Paragraph({
        text: `Converted Document: ${baseName}`,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 300 },
      })
    );

    pagesData.forEach((pageItem) => {
      // Page Separator Header
      docxParagraphs.push(
        new Paragraph({
          text: `--- Page ${pageItem.page} ---`,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
        })
      );

      pageItem.lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed) return;

        // Simple heuristic: If line is short and uppercase or bold-like, treat as subhead
        const isHeader = trimmed.length < 50 && (trimmed === trimmed.toUpperCase() || trimmed.endsWith(':'));
        
        docxParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: trimmed,
                bold: isHeader,
                size: isHeader ? 24 : 22,
                font: 'Calibri',
              }),
            ],
            spacing: { after: 100 },
          })
        );
      });
    });

    onProgress?.(80, 'Packing .docx file...');
    const docx = new DocxDocument({
      sections: [
        {
          properties: {},
          children: docxParagraphs,
        },
      ],
    });

    const blob = await Packer.toBlob(docx);
    onProgress?.(100, 'Word conversion complete!');

    return {
      format: 'docx',
      fileName: `${baseName}.docx`,
      blob,
      size: blob.size,
    };
  }

  /**
   * 2. Export PDF to Microsoft Excel (.xlsx)
   */
  private static async exportToXlsx(
    pagesData: { page: number; text: string; lines: string[] }[],
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(50, 'Parsing tabular data and columns...');

    const workbook = XLSX.utils.book_new();

    pagesData.forEach((pageItem) => {
      const sheetRows: any[][] = [];
      sheetRows.push([`PAGE ${pageItem.page} EXTRACTED CONTENT`]);
      sheetRows.push([]); // blank row

      pageItem.lines.forEach((line) => {
        // Check if line contains tabular data (multiple spaces, tabs, commas, or pipe)
        if (line.includes('\t')) {
          sheetRows.push(line.split('\t'));
        } else if (line.includes('|')) {
          sheetRows.push(line.split('|').map(s => s.trim()));
        } else if (line.includes('   ')) {
          // Multiple spaces heuristic (columns in invoices/reports)
          const cols = line.split(/\s{2,}/).map(s => s.trim()).filter(Boolean);
          sheetRows.push(cols);
        } else {
          sheetRows.push([line]);
        }
      });

      const worksheet = XLSX.utils.aoa_to_sheet(sheetRows);
      
      // Auto adjust col widths
      worksheet['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 20 }, { wch: 20 }];
      
      XLSX.utils.book_append_sheet(workbook, worksheet, `Page ${pageItem.page}`);
    });

    onProgress?.(85, 'Generating .xlsx spreadsheet...');
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    onProgress?.(100, 'Excel conversion complete!');

    return {
      format: 'xlsx',
      fileName: `${baseName}.xlsx`,
      blob,
      size: blob.size,
    };
  }

  /**
   * 3. Export PDF to Microsoft PowerPoint (.pptx)
   */
  private static async exportToPptx(
    _doc: pdfjsLib.PDFDocumentProxy,
    pagesData: { page: number; text: string; lines: string[] }[],
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(45, 'Creating PowerPoint slides...');

    const pptx = new pptxgen();
    pptx.layout = 'LAYOUT_16x9';

    // Slide 1: Cover Presentation Slide
    const titleSlide = pptx.addSlide();
    titleSlide.background = { color: '0f172a' };
    titleSlide.addText(baseName, {
      x: 1.0,
      y: 2.0,
      w: 11.3,
      h: 1.5,
      fontSize: 32,
      fontFace: 'Arial',
      color: '6366f1',
      bold: true,
      align: 'center',
    });
    titleSlide.addText('Converted from PDF Document Presentation', {
      x: 1.0,
      y: 3.5,
      w: 11.3,
      h: 0.8,
      fontSize: 16,
      fontFace: 'Calibri',
      color: '94a3b8',
      align: 'center',
    });

    // Subsequent Slides: Per Page Content
    pagesData.forEach((pageItem, idx) => {
      onProgress?.(50 + Math.floor((idx / pagesData.length) * 35), `Building Slide for Page ${pageItem.page}...`);
      
      const slide = pptx.addSlide();
      slide.background = { color: 'f8fafc' };

      // Slide Title
      slide.addText(`Slide ${pageItem.page} — Content Overview`, {
        x: 0.8,
        y: 0.5,
        w: 11.5,
        h: 0.6,
        fontSize: 20,
        fontFace: 'Arial',
        color: '1e293b',
        bold: true,
      });

      // Split lines into chunks for bullets
      const bodyLines = pageItem.lines.slice(0, 10).map((l) => ({
        text: l.trim(),
        options: { fontSize: 13, color: '334155', bullet: true, breakLine: true, fontFace: 'Calibri' },
      }));

      if (bodyLines.length > 0) {
        slide.addText(bodyLines as any, {
          x: 0.8,
          y: 1.3,
          w: 11.5,
          h: 5.5,
          valign: 'top',
        });
      }
    });

    onProgress?.(90, 'Packing .pptx presentation...');
    const output = await pptx.write({ outputType: 'blob' });
    const blob = output as Blob;
    onProgress?.(100, 'PowerPoint conversion complete!');

    return {
      format: 'pptx',
      fileName: `${baseName}.pptx`,
      blob,
      size: blob.size,
    };
  }

  /**
   * 4. Export PDF to Plain Text (.txt)
   */
  private static async exportToTxt(
    pagesData: { page: number; text: string; lines: string[] }[],
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(60, 'Assembling plain text...');
    
    let fullText = `=== EXPORTED TEXT FROM: ${baseName} ===\n\n`;
    pagesData.forEach((p) => {
      fullText += `\n--- PAGE ${p.page} ---\n\n${p.text}\n\n`;
    });

    const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
    onProgress?.(100, 'Text export ready!');

    return {
      format: 'txt',
      fileName: `${baseName}.txt`,
      blob,
      size: blob.size,
    };
  }

  /**
   * 5. Export PDF to Markdown (.md)
   */
  private static async exportToMarkdown(
    pagesData: { page: number; text: string; lines: string[] }[],
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(60, 'Converting text to formatted Markdown...');

    let mdText = `# ${baseName}\n\n*Converted via PDF Nova*\n\n---\n\n`;
    pagesData.forEach((p) => {
      mdText += `## Page ${p.page}\n\n`;
      p.lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed) return;
        if (trimmed.length < 40 && (trimmed === trimmed.toUpperCase() || trimmed.endsWith(':'))) {
          mdText += `### ${trimmed}\n\n`;
        } else {
          mdText += `${trimmed}\n\n`;
        }
      });
      mdText += `---\n\n`;
    });

    const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
    onProgress?.(100, 'Markdown export ready!');

    return {
      format: 'md',
      fileName: `${baseName}.md`,
      blob,
      size: blob.size,
    };
  }

  /**
   * 6. Export PDF to High-Res Image (Page 1 or Combined)
   */
  private static async exportToImages(
    doc: pdfjsLib.PDFDocumentProxy,
    baseName: string,
    onProgress?: (progress: number, stage: string) => void
  ): Promise<ConversionResult> {
    onProgress?.(30, 'Rendering high-resolution image...');
    
    const page = await doc.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 }); // 2x high-res

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context error');

    await page.render({ canvasContext: ctx, viewport }).promise;

    onProgress?.(80, 'Creating PNG image blob...');
    const blob: Blob = await new Promise((resolve) => {
      canvas.toBlob((b) => resolve(b || new Blob()), 'image/png');
    });

    onProgress?.(100, 'Image export complete!');
    return {
      format: 'images',
      fileName: `${baseName}_page1.png`,
      blob,
      size: blob.size,
    };
  }
}
