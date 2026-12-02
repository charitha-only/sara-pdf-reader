## v2.5

- Home Bulk PDF Merge & Folder/Tag Assignment (`_HomePageState` & `PdfiumObjectEditor.mergePdfFiles`):
  - Select two or more PDFs directly on the Home library screen and tap **Merge selected PDFs** (`Icons.call_merge`) to combine them locally with a custom filename into a new library PDF (`PdfiumObjectEditor.mergePdfFiles`).
  - Added **Bulk Folder & Tags** (`Icons.folder_outlined`) to the Home selection bar via a shared `_promptFolderAndTags` dialog, applying folders and tags across multiple documents in one step.
- PDF Forms Undo/Redo & Page Manager 1-Tap Extract (`PdfFormPage` & `PdfPageManager`):
  - Added **Undo** and **Redo** controls directly in `PdfFormPage`'s app bar backed by `PdfiumObjectEditor` history.
  - Added **Extract pages** in `PdfPageManager` to export currently selected pages into a single standalone PDF using the shared batch-save pipeline.
- Complete Sinhala (`si`) UI Coverage & Android Toolchain Upgrade:
  - Localized all remaining raw English UI strings across `main.dart` (Welcome dialog, Bulk Rename dialog, Settings tiles, PDF search/contents/print, and Object Editor zoom/hint), `camera_capture.dart`, and `epub_reader.dart`.
  - Upgraded Android Gradle Plugin in `android/settings.gradle.kts` from `8.13.2` to `9.0.1` and cleaned up `android/app/build.gradle.kts` configuration comments.

## v2.4

- Create New Blank PDF Directly from Library (`AddDocumentMenu` & `PdfiumObjectEditor.createBlankPdfFile`):
  - Added **New blank PDF** directly inside the home `+` add menu so users can create a 1-, 2-, 5-, or 10-page A4 PDF on device with a custom filename and open it straight in the reader/editor for notes, annotations, signatures, or page management.
  - Refactored PDFium document serialization into a shared isolate helper with bounds checks (`1..200` pages, finite positive dimensions) and atomic `.tmp` writes.
- Complete Sinhala (`si`) Localization Coverage:
  - Localized the `AddDocumentMenu` sheet, `New blank PDF` dialog, Home `Recently Added` / `Continue Reading` banner, `Folder and tags` and favorite sheet actions, and `OfficeViewer` page-fit & zoom controls via `LocalizedText` / `tr()`.

## v2.3

- Native PDF Page Rotation, Reordering, and Blank Page Creation (`PdfiumObjectEditor` & `PdfPageManager`):
  - Rotate selected PDF pages by 90° clockwise natively (`FPDFPage_SetRotation`) with full undo/redo and atomic save.
  - Move and reorder individual pages earlier or later (`FPDF_MovePages`) directly from the visual thumbnail grid while preserving selection.
  - Insert blank A4 PDF pages (`FPDFPage_New`) at the end of a document or after any selected page.
  - Added Undo and Redo controls directly in the `PdfPageManager` toolbar and full Sinhala translations (`90° කරකවන්න`, `හිස් පිටුවක්`, `පෙරට ගන්න`, `පසුවට ගන්න`, `ආපසු`, `යළි කරන්න`).

## v2.2

- Security & stability hardening across Android native bridge (`MainActivity.kt`):
  - Enforced app-sandbox canonical path validation (`applicationInfo.dataDir`) and a 100-file cap on `sharePdf`/`sharePdfs` to block symlink/path traversal outside app storage.
  - Hardened `savePdfBatch` with strict filename sanitization, a 256 MB batch limit, and `try/catch` around the folder picker intent so missing document-tree handlers cannot permanently lock split-PDF exports.
  - Completed `permissionResult`/`cameraResult` and abandoned camera file cleanup in `onDestroy`, plus automatic 24-hour pruning of stale temporary `share` and `camera` cache directories on launch.
- Input validation, OOM, and crash fixes across PDF/Text editors:
  - Enforced 256 MB limits in `PdfiumObjectEditor.open`, `_insertPdf`, `PdfPageManager.insert`, and `_mergeWithOtherPdfs` (up to 50 PDFs) before loading bytes into native/Dart memory.
  - Replaced unsafe `double.parse`/`int.parse` calls with finite, positive-bounds validation (`parseCropBounds`, `parseSplitGroups`, object transform fields, and insert page number).
  - Guarded zero-dimension / sub-pixel drags in `PdfRedactionPage` to prevent `NaN` layout/coordinate errors.
  - Sanitized exported TXT filenames and guaranteed `.tmp` cleanup in `TextFileEditor`.

## v2.1

- Direct 1-tap access to Pages (reorder, rotate, delete, split), Forms (AcroForms), Redact (permanent black-out), and Convert & Export (Word, Excel, PowerPoint, TXT, CSV, PNG, JPEG, Merge PDFs) right from the PDF reader Edit Tools strip.
- Horizontally scrollable Edit Tools bar with accessible touch targets and full Sinhala localization across Edit Tools, Convert & Export sheet, Reading options menu, and Home screen controls.
- Shared save-copy / replace-library-original workflow across all direct editing tools.

## v2.0

- Native PDF Object Editor is fully enabled: edit, move, transform or delete text, vector lines, and image objects with atomic save.
- PDF Page Manager: reorder pages, rotate clockwise/counter-clockwise, and delete unneeded pages with live thumbnail previews.
- PDF Forms & Annotations: fill standard AcroForm text fields and checkboxes with undo/redo support.
- Text boxes and annotations: insert editable text notes with font size, color, bold style, and Sinhala font fallback.
- Permanent redaction: black out sensitive text, credentials or private numbers, writing clean raster streams that permanently omit underlying data.
- Retains all offline privacy guarantees, zero Internet permissions, and bundled Sinhala OCR recognition.

## v1.16

- New Office documents open in Fit width so wide Word pages and Excel sheets are visible across the screen. Existing saved view settings still take precedence.
- Fit width and Fit page display the effective renderer percentage. Word, Excel, PowerPoint and legacy/text viewers report their applied CSS scale through the existing local bridge; invalid or non-finite reports are ignored.
- Zoom buttons step from the currently displayed scale instead of treating every fit as 100% and jumping to 125%. Added 10% and 25% manual levels for wide sheets; manual zoom is bounded to 10–300%. Fit modes can still go smaller to show a very wide document.
- Zoom buttons disable at their respective limits, while loading/restoring, and while a zoom command is pending. Low manual zoom settings are retained in reading data and manual backups.

## v1.15

- Adaptive B&W text processing uses local lighting and contrast, with soft transitions around text edges. This improves readability across unevenly lit receipt/document pages while retaining solid dark ink. Both the scan toggle and image-cleanup B&W preset use the same processing.
- Clean PNG exports process the decoded image directly, removing intermediate JPEG encode/decode cycles that could damage fine strokes and coloured stamp edges. JPEG exports still use their selected compression settings.
- Camera photo reduction and shadow estimation now use area averaging to reduce aliasing in fine lines. Cleanup previews use JPEG quality 94.
- The scan toggle is labelled B&W text, with a hint to turn it off when colours matter. Clean colour and the retained original remain available; source gallery files are unchanged.

## v1.14

- Backup creation writes a temporary ZIP on private storage instead of retaining every source file in an in-memory archive. File changes during creation are detected; temporary files are cleaned on success/failure.
- Restore checks a bounded central directory before invoking the ZIP decoder: entry count, supported methods, encryption flags, names, offsets and declared expanded sizes. Unsupported ZIP64/multi-disk/encrypted archives are rejected.
- Entries inflate to bounded private staging files. A dishonest declared size cannot write unlimited output; actual lengths and streamed SHA-256 hashes must match before library copies are committed. Staging is removed even on failure/cancellation.
- Manual backup retains folders/tags, reading positions and EPUB bookmarks. Automatic Android cloud/device-transfer backups remain disabled; no Internet or all-files permission is added.

## v1.13

- Bookmark exact chapter/scroll positions, list bookmarks, jump back to them and remove them. Each book retains up to 100 bookmarks in its private reading state; manual library backup/restore carries that state.
- Changing EPUB text size or line spacing preserves the relative reading position after reflow instead of leaving you at an unrelated offset.
- Book tools (contents, search, appearance and bookmarks) use a compact menu so narrow screens retain usable controls. Paper/sepia/night, Sinhala text and existing position recovery remain available.
- Restored bookmark values, counts and label lengths are bounded before use.

## v1.12

- Find duplicate files from the library sort menu. Comparisons use file size followed by streaming SHA-256 content hashes, with progress/cancel. Missing files are skipped and repeated references are counted once.
- Duplicate results let you review each copy. No files are removed automatically; the existing document menu handles removal with confirmation.
- Search supports multiple required terms, quoted phrases, tag:paid, folder:work, type:pdf and negative terms such as -draft. Matching includes names, folders and tags; it is not a full document-content index.
- Existing folders/tags, favourites, recently-opened sorting and bulk display-name rename are retained.

## v1.11

- Fix PowerPoint numeric zoom: 50–300% and Original size now use the requested scale, including slides narrower than the viewport. Previously slides were always reduced to width.
- Add Fit page / overview for Word, Excel, PowerPoint and legacy Word previews, using the available view height as well as width. Large sheets may look small in overview; use Fit width or numeric zoom for reading.
- A shared bounded scale calculation preserves authored table/cell/slide geometry and supports resizing without changing the original document. Existing merged-cell/print-range/resource limits remain in place.
- Excel custom font styles now retain the requested font first and include the bundled Sinhala font as a glyph fallback, alongside the existing metric-compatible Office substitutes.

## v1.10

- Camera captures open page-corner review before cleanup. Apply perspective correction or go back to keep the full photo. The Review page edges chip can turn this step off.
- Advisory low-light/dark-surround and weak-edge/focus hints help you decide whether to retake. These are heuristic hints, not a guarantee that a page is blurry or readable.
- High quality (2400 px/JPEG 94), Balanced size (2000 px/JPEG 86), and Small file (1400 px/JPEG 76) export choices control PDF/JPEG size. PNG exports use the chosen resolution. Upscaling is never used; earlier capture detail cannot be recovered.
- Searchable OCR and print use the same prepared page images as the PDF, preserving alignment. Existing selected-page retake, original comparison, cleanup and draft recovery remain available.

## v1.09.4

- EPUB reading position is restored after the actual chapter list has laid out, instead of before the asynchronous book view exists. Chapter navigation resets and saves the new chapter position after layout.
- Office zoom choices wait until the viewer is ready, catch failures, and update the displayed scale only after a successful change. The fit menu uses the same guarded path as zoom buttons.
- Includes the v1.09.3 logo animation and all previous scanning/reader features.

## v1.09.3

- Replace Get Started with an automatic 1.8-second logo animation.
- Animate the existing cap and stars independently, honour reduced motion, and skip animation for external document launches.
- Keep first-time permission/default-reader setup and previous scan/reader features.

## v1.09.2

- Retake only the selected scan page; cancelled retakes retain the existing page.
- Clean-colour/black-and-white cleanup presets and original comparison.
- Faster background estimation and smooth illumination/ink transitions.

## v1.09.1

- Add-source menu with separate document/image opening.
- Automatic offline camera shadow cleanup with recoverable original comparison and saved per-page selection.
- Bounded illumination estimation and scan input validation.

# v1.09

Scan brightness/contrast/shadow cleanup, saved PDF view rotation and fit, bulk display-name renaming, accessible header controls, bounded spreadsheet/merged-cell rendering and native import queue limits. See release-notes/v1.09.md.

# v1.08

Android printing for PDF/images/scans and Office previews, welcome label visibility fix, print-specific layout and stricter local viewer navigation. See release-notes/v1.08.md.

# v1.07

Office zoom/pan and Excel print-range previews; recoverable scan drafts; reviewed page-edge suggestions and perspective correction; searchable offline OCR PDF export; multi-photo Gallery imports. Physical-phone validation remains pending. See release-notes/v1.07.md.

# v1.06

First-open Android Camera/Photos permission requests, partial photo-access status, settings/retry controls and denial-safe camera capture.

# v1.05

Manual scan page crop and multi-page PDF capture/export, per-page selection, ordering and deletion.

# v1.04

Camera capture and PNG/JPEG/PDF save/share, scan contrast, Office zoom/pan controls and first-open reader/access guidance. See release-notes/v1.04.md for limits.

# Changelog

## v1.03 — 2026-10-21

- EPUB chapter/text/image reading, book appearance and resume support.
- Read-only offline Sinhala/English OCR search/copy for scanned PDFs.
- PDF contents navigation and internal document links.
- Sinhala Office font fallbacks, Word endnotes, common Excel chart/conditional-format previews and cell navigation.
- Virtual library folders/tags and persistent folder filtering.
- Full screen, orientation and keep-screen-on controls across readers.
- Corrupt-index recovery snapshot, bounded image memory and OCR cache cleanup.
- Android build 8, retaining signing identity and version-specific downloads.

See [v1.03 release notes](release-notes/v1.03.md) for supported scope and verification.

## v1.02 — 2026-10-21

- Eight reader improvements: Office fit/search, Android incoming files, PDF search, reading positions, library browsing, cancellable imports, memory/loading polish, and release links.
- New cyan/pink Sara launcher and splash logo, with PNG download.
- Android build 7; same publisher certificate and application ID for updates.
- Smaller ARM64/ARMv7 downloads and universal APK retained.

See [v1.02 release notes](release-notes/v1.02.md) for verification and limits.

## v1.01 — 2026-10-21

- First public GitHub APK release under the Sara PDF Reader name.
- Visible app version v1.01, Android build 6 (Flutter 1.0.1+6).
- Offline PDF, Office, text and image reader; editing deferred.
- Version-specific signed APK and checksum, update notes and download links.
- Added smaller ARM64 (53.8 MB) and ARMv7 (47.7 MB) APK downloads with the same
  reader features and offline resources; universal APK retained.

See [release notes](release-notes/v1.01.md) for supported scope and limitations.
