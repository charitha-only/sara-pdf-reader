import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument, rgb, degrees } from 'pdf-lib';
import { DrawStroke, TextAnnotation, SignatureAnnotation, PageInfo, RedactionBlock } from '../types';

// Configure PDF.js worker with local offline bundle
// @ts-ignore - Vite ?url query import
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export class PdfService {
  private static pdfDocCache: Map<string, pdfjsLib.PDFDocumentProxy> = new Map();

  /**
   * Load PDF into PDF.js document proxy
   */
  static async loadPdfDocument(arrayBuffer: ArrayBuffer, docId: string): Promise<pdfjsLib.PDFDocumentProxy> {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/',
      cMapPacked: true,
    });
    const doc = await loadingTask.promise;
    this.pdfDocCache.set(docId, doc);
    return doc;
  }

  /**
   * Render a specific page to a Canvas element with scaling
   */
  static async renderPageToCanvas(
    doc: pdfjsLib.PDFDocumentProxy,
    pageNumber: number,
    canvas: HTMLCanvasElement,
    scale: number = 1.5,
    rotation: number = 0
  ): Promise<{ width: number; height: number }> {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale, rotation });

    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not obtain canvas 2D context');

    canvas.width = viewport.width;
    canvas.height = viewport.height;
    canvas.style.width = `${viewport.width / (window.devicePixelRatio || 1)}px`;
    canvas.style.height = `${viewport.height / (window.devicePixelRatio || 1)}px`;

    const renderContext = {
      canvasContext: context,
      viewport: viewport,
    };

    await page.render(renderContext).promise;
    return { width: viewport.width, height: viewport.height };
  }

  /**
   * Extract all textual content per page from the PDF
   */
  static async extractTextFromPdf(doc: pdfjsLib.PDFDocumentProxy): Promise<{ page: number; text: string; lines: string[] }[]> {
    const pagesText: { page: number; text: string; lines: string[] }[] = [];

    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const textContent = await page.getTextContent();
      
      const items = textContent.items as any[];
      let lastY: number | null = null;
      let currentLine = '';
      const lines: string[] = [];

      items.forEach((item) => {
        if (lastY !== null && Math.abs(item.transform[5] - lastY) > 5) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = item.str;
        } else {
          currentLine += (currentLine ? ' ' : '') + item.str;
        }
        lastY = item.transform[5];
      });

      if (currentLine.trim()) lines.push(currentLine.trim());
      const fullText = lines.join('\n');

      pagesText.push({
        page: i,
        text: fullText,
        lines: lines,
      });
    }

    return pagesText;
  }

  /**
   * Save modified PDF with drawn annotations, text boxes, and electronic signatures embedded
   */
  static async saveModifiedPdf(
    originalArrayBuffer: ArrayBuffer,
    strokes: DrawStroke[],
    textAnnotations: TextAnnotation[],
    signatures: SignatureAnnotation[],
    pageRotations: PageInfo[],
    redactions: RedactionBlock[] = []
  ): Promise<Uint8Array> {
    const pdfDoc = await PDFDocument.load(originalArrayBuffer);
    const pages = pdfDoc.getPages();

    // 1. Apply Rotations
    pageRotations.forEach((info) => {
      if (info.pageNumber <= pages.length) {
        const p = pages[info.pageNumber - 1];
        if (info.rotation !== 0) {
          p.setRotation(degrees(info.rotation));
        }
      }
    });

    // 2. Burn Redaction Blocks (Permanent Black-out)
    for (const red of redactions) {
      if (red.pageNumber <= pages.length) {
        const page = pages[red.pageNumber - 1];
        const { width: pWidth, height: pHeight } = page.getSize();
        const pdfY = pHeight - (red.y * pHeight) - (red.height * pHeight);
        const pdfX = red.x * pWidth;
        const pdfW = red.width * pWidth;
        const pdfH = red.height * pHeight;

        page.drawRectangle({
          x: pdfX,
          y: Math.max(0, pdfY),
          width: pdfW,
          height: pdfH,
          color: rgb(0, 0, 0),
          opacity: 1.0,
        });
      }
    }

    // 3. Burn Signatures
    for (const sig of signatures) {
      if (sig.pageNumber <= pages.length) {
        const page = pages[sig.pageNumber - 1];
        const { width: pWidth, height: pHeight } = page.getSize();
        
        try {
          // Embed PNG signature image
          const pngImage = await pdfDoc.embedPng(sig.dataUrl);
          // Calculate PDF coordinates (PDF origin is bottom-left)
          const pdfY = pHeight - (sig.y * pHeight) - (sig.height * pHeight);
          const pdfX = sig.x * pWidth;
          const pdfW = sig.width * pWidth;
          const pdfH = sig.height * pHeight;

          page.drawImage(pngImage, {
            x: pdfX,
            y: Math.max(0, pdfY),
            width: pdfW,
            height: pdfH,
          });
        } catch (e) {
          console.warn('Could not embed signature:', e);
        }
      }
    }

    // 3. Burn Text Annotations
    for (const txt of textAnnotations) {
      if (txt.pageNumber <= pages.length) {
        const page = pages[txt.pageNumber - 1];
        const { width: pWidth, height: pHeight } = page.getSize();
        
        const pdfY = pHeight - (txt.y * pHeight) - (txt.fontSize * 1.2);
        const pdfX = txt.x * pWidth;

        // Parse hex color to rgb
        const color = this.hexToRgb(txt.color);

        page.drawText(txt.text, {
          x: pdfX,
          y: Math.max(0, pdfY),
          size: txt.fontSize,
          color: rgb(color.r, color.g, color.b),
        });
      }
    }

    // 4. Burn Drawn Strokes
    for (const stroke of strokes) {
      if (stroke.pageNumber <= pages.length && stroke.points.length > 1) {
        const page = pages[stroke.pageNumber - 1];
        const { width: pWidth, height: pHeight } = page.getSize();
        const color = this.hexToRgb(stroke.color);
        const opacity = stroke.isHighlighter ? 0.35 : 1.0;

        for (let i = 0; i < stroke.points.length - 1; i++) {
          const p1 = stroke.points[i];
          const p2 = stroke.points[i + 1];

          page.drawLine({
            start: { x: p1.x * pWidth, y: pHeight - (p1.y * pHeight) },
            end: { x: p2.x * pWidth, y: pHeight - (p2.y * pHeight) },
            thickness: stroke.width,
            color: rgb(color.r, color.g, color.b),
            opacity: opacity,
          });
        }
      }
    }

    return await pdfDoc.save();
  }

  private static hexToRgb(hex: string): { r: number; g: number; b: number } {
    let cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
      cleanHex = cleanHex.split('').map(c => c + c).join('');
    }
    const num = parseInt(cleanHex, 16);
    return {
      r: ((num >> 16) & 255) / 255,
      g: ((num >> 8) & 255) / 255,
      b: (num & 255) / 255,
    };
  }
}
