import React, { useState, useRef } from 'react';
import { Camera, Upload, Sparkles, Sliders, Check, FileText, RefreshCw, X, Download } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { saveAs } from 'file-saver';

interface DocumentScannerProps {
  onLoadScannedPdf: (arrayBuffer: ArrayBuffer, name: string) => void;
  onClose?: () => void;
}

export const DocumentScanner: React.FC<DocumentScannerProps> = ({
  onLoadScannedPdf,
  onClose,
}) => {
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'original' | 'bw' | 'grayscale' | 'magic'>('magic');
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedOcrText, setExtractedOcrText] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (err) {
      alert('Camera access not available or permission denied. You can upload an image instead.');
    }
  };

  const captureCameraFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(dataUrl);

    // Stop camera stream
    const stream = video.srcObject as MediaStream;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    setIsCameraActive(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setCapturedImage(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const getFilteredCanvas = async (): Promise<HTMLCanvasElement> => {
    return new Promise((resolve) => {
      if (!capturedImage) return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imgData.data;

        if (filterMode === 'bw') {
          // High contrast black & white document threshold
          for (let i = 0; i < d.length; i += 4) {
            const avg = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            const v = avg > 140 ? 255 : 0;
            d[i] = v;
            d[i + 1] = v;
            d[i + 2] = v;
          }
          ctx.putImageData(imgData, 0, 0);
        } else if (filterMode === 'grayscale') {
          for (let i = 0; i < d.length; i += 4) {
            const avg = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            d[i] = avg;
            d[i + 1] = avg;
            d[i + 2] = avg;
          }
          ctx.putImageData(imgData, 0, 0);
        } else if (filterMode === 'magic') {
          // Magic color enhancement (brighten background, darken text)
          for (let i = 0; i < d.length; i += 4) {
            let r = d[i], g = d[i + 1], b = d[i + 2];
            const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
            if (luminance > 160) {
              // Whitewash paper background
              d[i] = Math.min(255, r * 1.15);
              d[i + 1] = Math.min(255, g * 1.15);
              d[i + 2] = Math.min(255, b * 1.15);
            } else {
              // Deepen ink
              d[i] = r * 0.85;
              d[i + 1] = g * 0.85;
              d[i + 2] = b * 0.85;
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }

        resolve(canvas);
      };
      img.src = capturedImage;
    });
  };

  const handleConvertToPdf = async () => {
    if (!capturedImage) return;
    setIsProcessing(true);

    try {
      const filteredCanvas = await getFilteredCanvas();
      const pngDataUrl = filteredCanvas.toDataURL('image/png');

      const pdfDoc = await PDFDocument.create();
      const pngImage = await pdfDoc.embedPng(pngDataUrl);
      const page = pdfDoc.addPage([pngImage.width, pngImage.height]);
      page.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: pngImage.width,
        height: pngImage.height,
      });

      const pdfBytes = await pdfDoc.save();
      const name = `Scan_${new Date().toISOString().slice(0, 10)}.pdf`;
      const cleanBuffer = pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength);
      onLoadScannedPdf(cleanBuffer, name);
      setIsProcessing(false);
    } catch (e) {
      setIsProcessing(false);
      alert('Error creating PDF from scan');
    }
  };

  const handleLoadSampleScan = () => {
    // Generate a clean sample receipt image on an offscreen canvas
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Paper background with warm document tint
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, 600, 800);

    // Border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 560, 760);

    // Header
    ctx.fillStyle = '#1e293b';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText('SAMPLE RETAIL RECEIPT', 50, 80);

    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('Transaction #TXN-90218 • Date: 2026-10-02', 50, 110);
    ctx.fillText('Store: TechHub Supplies & Services Ltd.', 50, 130);

    // Divider
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(50, 160);
    ctx.lineTo(550, 160);
    ctx.stroke();
    ctx.setLineDash([]);

    // Items
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('Item Description', 50, 200);
    ctx.fillText('Qty', 380, 200);
    ctx.fillText('Price', 480, 200);

    ctx.font = '14px Arial, sans-serif';
    ctx.fillStyle = '#334155';
    const items = [
      ['Wireless Stylus Pen Pro', '1', '$59.00'],
      ['Drawing Tablet Matte Film', '2', '$24.00'],
      ['High-Speed USB-C Data Cable', '1', '$18.50'],
      ['Cloud Backup Pro (1 Year)', '1', '$89.00'],
    ];

    let y = 240;
    items.forEach(([desc, qty, price]) => {
      ctx.fillText(desc, 50, y);
      ctx.fillText(qty, 380, y);
      ctx.fillText(price, 480, y);
      y += 40;
    });

    // Divider
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(50, y + 20);
    ctx.lineTo(550, y + 20);
    ctx.stroke();

    // Total
    y += 60;
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillStyle = '#0f172a';
    ctx.fillText('TOTAL PAID:', 280, y);
    ctx.fillStyle = '#059669';
    ctx.fillText('$190.50', 460, y);

    // Barcode mock
    y += 100;
    ctx.fillStyle = '#1e293b';
    ctx.font = '12px monospace';
    ctx.fillText('SCAN-ID: *90218-49102-DOC*', 180, y);
    
    // Draw mock barcode bars
    for (let i = 0; i < 40; i++) {
      const barW = (i % 3 === 0) ? 4 : 2;
      ctx.fillRect(160 + (i * 7), y + 15, barW, 40);
    }

    setCapturedImage(canvas.toDataURL('image/jpeg', 0.92));
  };

  return (
    <div className="glass-card p-5 sm:p-7 max-w-4xl mx-auto my-4 border border-slate-700/80">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-pink-500/20 text-pink-400 border border-pink-500/30">
            <Camera className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-display font-bold text-slate-100">Smart Document Scanner & OCR</h3>
            <p className="text-xs text-slate-400">Capture photos of documents, receipts or book pages into clean PDFs</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="my-6">
        {!capturedImage && !isCameraActive && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div
                onClick={startCamera}
                className="p-8 rounded-2xl border-2 border-dashed border-indigo-500/40 bg-indigo-950/20 hover:bg-indigo-950/40 hover:border-indigo-400 transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-3"
              >
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <Camera className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">Use Live Camera</h4>
                  <p className="text-xs text-slate-400 mt-1">Take a photo using your mobile or laptop camera</p>
                </div>
              </div>

              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-8 rounded-2xl border-2 border-dashed border-purple-500/40 bg-purple-950/20 hover:bg-purple-950/40 hover:border-purple-400 transition-all cursor-pointer text-center flex flex-col items-center justify-center gap-3"
              >
                <div className="w-16 h-16 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <Upload className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-200">Upload Photo / Gallery</h4>
                  <p className="text-xs text-slate-400 mt-1">Select an existing photo from your device storage</p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>
            </div>

            {/* Quick Demo Sample */}
            <div className="text-center pt-2">
              <button
                onClick={handleLoadSampleScan}
                className="btn btn-secondary text-xs py-2 px-4 inline-flex items-center gap-2 border-slate-700 hover:border-indigo-500/50"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>Try Demo Receipt Document Photo</span>
              </button>
            </div>
          </div>
        )}

        {/* Live Camera View */}
        {isCameraActive && (
          <div className="text-center">
            <div className="relative rounded-2xl overflow-hidden bg-black max-w-lg mx-auto shadow-2xl">
              <video ref={videoRef} className="w-full h-auto" autoPlay playsInline muted />
              {/* Scan Overlay Crosshairs */}
              <div className="absolute inset-6 border-2 border-indigo-400/60 rounded-lg pointer-events-none flex items-center justify-center">
                <span className="text-xs font-semibold px-2 py-1 rounded bg-black/60 text-indigo-300">
                  Align Document In Frame
                </span>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={() => setIsCameraActive(false)}
                className="btn btn-secondary text-sm"
              >
                Cancel
              </button>
              <button
                onClick={captureCameraFrame}
                className="btn btn-primary text-sm px-6 py-2.5 flex items-center gap-2"
              >
                <Camera className="w-5 h-5" />
                <span>Capture Document</span>
              </button>
            </div>
          </div>
        )}

        {/* Scanned Image Preview & Filters */}
        {capturedImage && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row gap-5 items-start">
              {/* Image Preview */}
              <div className="w-full md:w-1/2 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-xl flex items-center justify-center p-2 max-h-[380px]">
                <img
                  src={capturedImage}
                  alt="Scanned doc"
                  className={`max-h-[360px] object-contain rounded transition-all ${
                    filterMode === 'bw'
                      ? 'contrast-200 grayscale brightness-125'
                      : filterMode === 'grayscale'
                      ? 'grayscale'
                      : filterMode === 'magic'
                      ? 'contrast-125 brightness-105'
                      : ''
                  }`}
                />
              </div>

              {/* Adjustment Controls */}
              <div className="w-full md:w-1/2 space-y-4">
                <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-200 mb-3">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    <span>Document Filter Enhancements:</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'magic', label: 'Magic Clean', desc: 'Whitewash paper & darken text' },
                      { id: 'bw', label: 'B&W Document', desc: 'Crisp black & white threshold' },
                      { id: 'grayscale', label: 'Grayscale', desc: 'Smooth gray tones' },
                      { id: 'original', label: 'Original', desc: 'No color filter' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setFilterMode(f.id as any)}
                        className={`p-3 rounded-xl text-left border transition-all ${
                          filterMode === f.id
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-200 shadow-md'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <p className="text-xs font-bold">{f.label}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">{f.desc}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    onClick={handleConvertToPdf}
                    disabled={isProcessing}
                    className="btn btn-primary text-sm py-3 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
                  >
                    <FileText className="w-4 h-4" />
                    <span>{isProcessing ? 'Generating PDF...' : 'Import to PDF Reader & Editor'}</span>
                  </button>
                  <button
                    onClick={() => setCapturedImage(null)}
                    className="btn btn-secondary text-xs py-2"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Scan Another Document</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
