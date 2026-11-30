# 📱 Comprehensive Guide: Building a Mobile PDF Reader, Editor & Document Converter App

මෙම ලියවිල්ලෙන් (Documentation) විස්තර කරන්නේ **Modern, High-Performance Mobile PDF Reader, Editor සහ Document Converter (Word, Excel, PowerPoint, Text, etc.)** ඇප් එකක් මුල සිට සරලව සහ නිවැරදි Architecture එකක් සහිතව ගොඩනගන ආකාරයයි.

---

## 📌 පටුන (Table of Contents)
1. [Tech Stack තෝරාගැනීම (Flutter vs React Native vs Native)](#1-tech-stack-තෝරාගැනීම)
2. [ප්‍රධාන Features සහ System Architecture](#2-ප්‍රධාන-features-සහ-system-architecture)
3. [PDF Reading & Viewing තාක්ෂණය](#3-pdf-reading--viewing-තාක්ෂණය)
4. [PDF Editing & Annotation (වෙනස්කම් සිදුකිරීම)](#4-pdf-editing--annotation)
5. [PDF to Word, Excel, PowerPoint Converter Engine](#5-pdf-to-document-converter-engine)
6. [Folder Structure & Project Setup](#6-folder-structure--project-setup)
7. [Step-by-Step Implementation Roadmap](#7-step-by-step-implementation-roadmap)
8. [Code Examples (Core Implementations)](#8-code-examples)
9. [Monetization & Production Checklist](#9-monetization--production-checklist)

---

## 1. Tech Stack තෝරාගැනීම

Mobile Application Expert කෙනෙක් විදියට cross-platform performance, UI fluidity සහ Canvas/Graphics handling සලකා බැලීමේදී හොඳම නිර්දේශය:

### 🏆 Recommended: **Flutter (Dart)**
* **හේතුව:** Skia / Impeller 60-120fps graphics engine එකක් ඇති නිසා PDF rendering, drawing, gestures (pinch-to-zoom, smooth scrolling) ඉතාම smooth වේ.
* **Libraries:** Rich ecosystem (`syncfusion_flutter_pdfviewer`, `pdf`, `flutter_pdfview`, `google_mlkit_text_recognition`).
* **Cross-platform:** තනි Codebase එකකින් Android & iOS දෙකටම export කළ හැක.

### Alternative: **React Native (Expo / Bare)**
* React ecosystem (`react-native-pdf`, `react-native-blob-util`, `react-native-view-shot`).

---

## 2. ප්‍රධාන Features සහ System Architecture

```mermaid
graph TD
    User([User]) --> AppUI[Mobile App UI]
    
    subgraph Core_Modules [Core Modules]
        AppUI --> Viewer[1. PDF Viewer & Navigator]
        AppUI --> Editor[2. PDF Editor & Annotation Canvas]
        AppUI --> Scanner[3. Document Scanner & OCR]
        AppUI --> Converter[4. Export & Converter Engine]
        AppUI --> FileMgr[5. File Manager & Cloud Storage]
    end

    subgraph Converter_Engine [Converter System]
        Converter --> LocalEngine[Local Engine / Fast Extract]
        Converter --> CloudEngine[High-Fidelity Cloud API]
        LocalEngine --> TXT[Text .txt]
        LocalEngine --> IMG[Images .png / .jpg]
        LocalEngine --> BasicXLSX[Tables to .xlsx]
        CloudEngine --> DOCX[Word .docx]
        CloudEngine --> PPTX[PowerPoint .pptx]
        CloudEngine --> FullXLSX[Excel .xlsx]
    end
```

### අවශ්‍ය වන Core Features:
1. **PDF Viewer:** Smooth scrolling (Continuous / Page-by-Page), Horizontal/Vertical scroll, Night Mode / Sepia filter, Zoom in/out, Search text, Bookmarks, Thumbnails grid.
2. **PDF Editor:** 
   - Drawing / Pen tool (Signatures & Freehand sketches)
   - Highlighter / Underline / Strikeout
   - Insert Text Boxes (Custom fonts, colors, sizes)
   - Add Images, Stamps & Watermarks
   - Form field filling
   - Page Management (Add, Delete, Rotate, Merge, Split, Reorder pages)
3. **Document Scanner (OCR):** Camera එකෙන් document එකක් scan කර perspective crop කර searchable PDF එකක් බවට පත් කිරීම.
4. **Document Converter (Export Engine):**
   - PDF ➡️ Word (.docx)
   - PDF ➡️ Excel (.xlsx)
   - PDF ➡️ PowerPoint (.pptx)
   - PDF ➡️ Plain Text (.txt) / Markdown (.md)
   - PDF ➡️ Images (JPG, PNG) / Long Image

---

## 3. PDF Reading & Viewing තාක්ෂණය

PDF එකක් Mobile එකක load කිරීමේදී RAM එක overload නොවී efficiently render කිරීමට:

### Flutter Libraries:
* `syncfusion_flutter_pdfviewer` - Enterprise-grade viewer with text search, text selection, page navigation, bookmarking & annotations.
* `pdfx` - Based on native PDF engines (Pdfium on Android, PDFKit on iOS), ultra fast.
* `pdfrx` - High-performance canvas-based rendering with full text selection support.

---

## 4. PDF Editing & Annotation

PDF Editing ක්‍රම 2කට සිදුවේ:

1. **Canvas Layer Overlay (Non-Destructive Annotation):**
   - PDF page එකට උඩින් `CustomPainter` layer එකක් දමා user අඳින lines, text, signature සහ highlights track කර Save කරන විට PDF එකට burn/flatten කිරීම.
2. **Direct PDF Stream Modification (Destructive / Structural Edit):**
   - `syncfusion_flutter_pdf` හෝ `pdf` package එක හරහා PDF Document stream එක direct manipulate කර text/form fields alter කිරීම හෝ pages merge/split කිරීම.

---

## 5. PDF to Document Converter Engine

PDF එකක් Word, Excel හෝ PowerPoint වලට හරවන ආකාරය (Conversion Architecture):

### Approach A: On-Device / Local Processing (Free, Offline, Fast)
* **Text & Layout Extraction:** PDF එකේ text blocks සහ coordinates extract කිරීම.
* **OCR (Scanned PDFs):** `google_mlkit_text_recognition` මඟින් image-based PDF වල text extract කිරීම.
* **Excel (.xlsx) Generation:** Dart `excel` package මඟින් extract කරගත් tabular data structured rows/columns වලට ලියා `.xlsx` file එකක් generate කිරීම.
* **Word (.docx) Generation:** Dart `docx_template` හෝ custom XML OpenPackaging structure මඟින් `.docx` format එකට export කිරීම.
* **Plain Text (.txt):** සෘජුවම string text file එකක් ලෙස save කිරීම.

### Approach B: High-Fidelity Cloud API / Serverless Backend (Professional Output)
Scanned documents, complex vector layouts, fonts, complex tables සහ PowerPoint slides 100% accurate format එකකින් convert කිරීමට Cloud API එකක් හෝ Backend Service එකක් භාවිතා කිරීම recommended:
1. **Adobe PDF Services API:** Industry standard (PDF to Word, Excel, PPTX high fidelity).
2. **CloudConvert API / ConvertAPI:** Multi-format conversion support.
3. **Custom Python / Node.js Microservice (Self-Hosted):**
   - Serverless Function (AWS Lambda / Google Cloud Run / DigitalOcean) with `pdf2docx`, `openpyxl`, `python-pptx`, `pdfplumber`, `PyMuPDF`.

---

## 6. Folder Structure & Project Setup (Flutter Recommended)

```text
lib/
├── main.dart
├── core/
│   ├── constants/
│   │   ├── app_colors.dart
│   │   └── app_theme.dart
│   ├── utils/
│   │   ├── file_picker_helper.dart
│   │   └── permissions_helper.dart
│   └── services/
│       ├── ocr_service.dart
│       ├── cloud_converter_service.dart
│       └── local_converter_service.dart
├── features/
│   ├── home/
│   │   ├── screens/home_screen.dart
│   │   └── widgets/recent_files_list.dart
│   ├── pdf_viewer/
│   │   ├── screens/viewer_screen.dart
│   │   └── widgets/thumbnail_drawer.dart
│   ├── pdf_editor/
│   │   ├── screens/editor_screen.dart
│   │   ├── controllers/drawing_controller.dart
│   │   ├── widgets/annotation_toolbar.dart
│   │   └── widgets/signature_dialog.dart
│   ├── page_organizer/
│   │   └── screens/organize_pages_screen.dart
│   ├── converter/
│   │   ├── screens/converter_hub_screen.dart
│   │   └── widgets/conversion_progress_dialog.dart
│   └── scanner/
│       ├── screens/camera_scanner_screen.dart
│       └── widgets/edge_cropper_widget.dart
└── models/
    ├── pdf_annotation.dart
    ├── conversion_job.dart
    └── document_item.dart
```

---

## 7. Step-by-Step Implementation Roadmap

### 🏁 Phase 1: Foundation & UI Design
* Flutter project එක setup කර Clean Architecture / BLoC හෝ Riverpod state management install කිරීම.
* Modern Dark/Light Glassmorphism Theme සහ Document Management UI (Recent Files, Favorites, Folders) නිර්මාණය.

### 📄 Phase 2: PDF Viewer & Core Navigation
* File Picker integration (`file_picker`) මඟින් device storage එකෙන් PDF open කිරීම.
* PDF Viewer integration (`syncfusion_flutter_pdfviewer` or `pdfrx`).
* Zooming, Search keyword highlighting, Bookmarking සහ Page jumps implement කිරීම.

### ✍️ Phase 3: PDF Editor, Drawing & Annotations
* Canvas Layer එකක් Viewer එකට උඩින් integrate කිරීම.
* Color picker, Stroke width slider, Eraser, Pen tools.
* Digital Signature capture module (User ඇඟිල්ලෙන් sign කර PDF එකට watermark / signature stamp එකක් ලෙස place කිරීම).
* Save & Flatten PDF module (`syncfusion_flutter_pdf`).

### 🔄 Phase 4: Document Converter System
* **Local Converters:**
  - PDF ➡️ TXT (Text extraction)
  - PDF ➡️ Images (PNG/JPG per page)
  - PDF ➡️ Basic CSV / XLSX
* **Advanced Converters (Word .docx, PowerPoint .pptx, Complex Excel):**
  - CloudConvert API or Python Backend Endpoint integration.
* Background Progress indicator & Download/Share button (`share_plus`).

### 📷 Phase 5: Document Scanner with OCR
* Camera plugin (`camerawesome` or `camera`).
* Perspective distortion correction & filter (B&W, Magic Color, Grayscale).
* `google_mlkit_text_recognition` මඟින් scanned image එකෙන් text extract කර Text file or Searchable PDF එකක් සෑදීම.

### 🚀 Phase 6: Performance Optimization & Security
* Large PDF Memory Management (Virtual rendering).
* PDF Password Protection (Encrypt & Decrypt PDF files).
* Cloud Backup (Google Drive / Dropbox integration).

---

## 8. Code Examples

### 1. Flutter `pubspec.yaml` Dependencies
```yaml
dependencies:
  flutter:
    sdk: flutter
  
  # State Management
  flutter_riverpod: ^2.5.1
  
  # PDF Viewing & Manipulation
  syncfusion_flutter_pdfviewer: ^25.1.41
  syncfusion_flutter_pdf: ^25.1.41
  pdf: ^3.10.8
  printing: ^5.12.0
  
  # Document Conversion & File Processing
  excel: ^4.0.3
  archive: ^3.6.1
  path_provider: ^2.1.2
  file_picker: ^8.0.0+1
  share_plus: ^9.0.0
  http: ^1.2.1
  
  # Camera & OCR
  google_mlkit_text_recognition: ^0.12.0
  image_picker: ^1.0.7
  
  # UI & Utilities
  flutter_svg: ^2.0.10+1
  intl: ^0.19.0
```

### 2. PDF Text Extraction & TXT/CSV Export Sample
```dart
import 'dart:io';
import 'package:syncfusion_flutter_pdf/pdf.dart';
import 'package:path_provider/path_provider.dart';

class DocumentExportService {
  // Extract all text from PDF and save as .txt file
  static Future<File> exportPdfToTxt(File pdfFile) async {
    final List<int> bytes = await pdfFile.readAsBytes();
    final PdfDocument document = PdfDocument(inputBytes: bytes);
    
    // Extract text from all pages
    final PdfTextExtractor extractor = PdfTextExtractor(document);
    final String extractedText = extractor.extractText();
    
    document.dispose();
    
    // Save as TXT
    final directory = await getApplicationDocumentsDirectory();
    final String txtPath = '${directory.path}/extracted_${DateTime.now().millisecondsSinceEpoch}.txt';
    final File txtFile = File(txtPath);
    await txtFile.writeAsString(extractedText);
    
    return txtFile;
  }
}
```

### 3. Electronic Signature to PDF Embed Sample
```dart
import 'dart:io';
import 'dart:typed_data';
import 'package:syncfusion_flutter_pdf/pdf.dart';

class PdfSignatureService {
  static Future<List<int>> addSignatureToPdf({
    required File originalPdf,
    required Uint8List signatureImagePngBytes,
    required int pageIndex,
    required double x,
    required double y,
    required double width,
    required double height,
  }) async {
    final List<int> bytes = await originalPdf.readAsBytes();
    final PdfDocument document = PdfDocument(inputBytes: bytes);
    
    // Get target page
    final PdfPage page = document.pages[pageIndex];
    
    // Create image from PNG bytes
    final PdfBitmap signatureBitmap = PdfBitmap(signatureImagePngBytes);
    
    // Draw signature on page graphics
    page.graphics.drawImage(
      signatureBitmap,
      Rect.fromLTWH(x, y, width, height),
    );
    
    // Save modified PDF
    final List<int> outputBytes = await document.save();
    document.dispose();
    
    return outputBytes;
  }
}
```

---

## 9. Monetization & Production Checklist

1. **Monetization Models:**
   - **Freemium:** Free PDF reading, basic drawing & text export.
   - **Pro Subscription (RevenueCat / In-App Purchase):** Unlimited Cloud conversions (PDF to Word/PowerPoint/Excel), No Ads, Watermark removal, OCR Camera scan.
   - **AdMob:** Banner ads on file list, interstitial ads on file save/export.
2. **App Store & Play Store Guidelines:**
   - Manage External Storage Permissions (Android 11+ `MANAGE_EXTERNAL_STORAGE` or `Scoped Storage` with Storage Access Framework).
   - Apple Privacy Permissions (Camera usage description for scanner).

---

> 💡 **ඊළඟ පියවර (Next Step):** 
> ඔබ කැමති නම්, අපට මේ project එක සඳහා **Flutter Application Codebase එකක් (Complete Source Code with Modern UI, PDF Viewer, Signature & Export System)** එකවර සකස් කිරීම ආරම්භ කළ හැකිය!
