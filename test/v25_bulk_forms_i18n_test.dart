import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pageflow_reader/app_language.dart';
import 'package:pageflow_reader/pdfium_object_editor.dart';
import 'package:pdf/pdf.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:pdfrx/pdfrx.dart' as pdfrx;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  tearDown(() {
    AppLanguage.instance.value = 'en';
  });

  test(
    'mergePdfFiles validates inputs, merges PDFs in order, and extract splits cleanly',
    () async {
      final folder = await Directory.systemTemp.createTemp('sara-v25-merge-');
      pdfrx.Pdfrx.cacheDirectoryPath ??= folder.path;

      Future<String> makePdf(String name, List<String> labels) async {
        final doc = pw.Document();
        for (final label in labels) {
          doc.addPage(
            pw.Page(
              pageFormat: PdfPageFormat.a4,
              build: (_) => pw.Text(label),
            ),
          );
        }
        final path = '${folder.path}/$name';
        await File(path).writeAsBytes(await doc.save());
        return path;
      }

      try {
        final first = await makePdf('first.pdf', ['FIRST_ONE', 'FIRST_TWO']);
        final second = await makePdf('second.pdf', ['SECOND_ONE']);
        final merged = '${folder.path}/out/merged.pdf';

        await expectLater(
          PdfiumObjectEditor.mergePdfFiles([first], merged),
          throwsArgumentError,
        );
        await expectLater(
          PdfiumObjectEditor.mergePdfFiles(
            [first, '${folder.path}/note.txt'],
            merged,
          ),
          throwsArgumentError,
        );

        await PdfiumObjectEditor.mergePdfFiles([first, second], merged);
        expect(await File(merged).exists(), isTrue);

        final reopened = await pdfrx.PdfDocument.openFile(merged);
        try {
          expect(reopened.pages.length, 3);
          expect(
            (await reopened.pages[0].loadText())!.fullText,
            contains('FIRST_ONE'),
          );
          expect(
            (await reopened.pages[1].loadText())!.fullText,
            contains('FIRST_TWO'),
          );
          expect(
            (await reopened.pages[2].loadText())!.fullText,
            contains('SECOND_ONE'),
          );
        } finally {
          await reopened.dispose();
        }

        // Verify selected-page extraction & undo/redo via PdfiumObjectEditor.
        final editor = await PdfiumObjectEditor.open(merged);
        try {
          final extracted = await editor.splitPages([
            [2],
          ]);
          expect(extracted.length, 1);
          final extractDoc = await pdfrx.PdfDocument.openData(extracted.single);
          try {
            expect(extractDoc.pages.length, 1);
            expect(
              (await extractDoc.pages[0].loadText())!.fullText,
              contains('FIRST_TWO'),
            );
          } finally {
            await extractDoc.dispose();
          }

          await editor.addBlankPage();
          expect(editor.pageCount, 4);
          expect(editor.canUndo, isTrue);
          await editor.undo();
          expect(editor.pageCount, 3);
          expect(editor.canRedo, isTrue);
          await editor.redo();
          expect(editor.pageCount, 4);
        } finally {
          await editor.dispose();
        }
      } finally {
        await folder.delete(recursive: true);
      }
    },
  );

  testWidgets('v2.5 Sinhala UI strings render cleanly via LocalizedText', (
    tester,
  ) async {
    const keys = [
      'Merge selected PDFs',
      'Merge',
      'Choose at least two PDFs to merge.',
      'Extract pages',
      'Favorite selected PDFs',
      'Share selected PDFs',
      'Remove selected PDFs',
      'Cancel selection',
      'Rename selected documents',
      'Rename',
      'Welcome to Sara PDF Reader',
      'Open app settings',
      'Permissions',
      'Camera, photos and file access',
      'Latest version / update notes',
      'Open GitHub releases in your browser',
      'All versions and APK downloads',
      'Find',
      'Print',
      'Zoom page',
      'Save as…',
      'Share',
      'Add to library',
      'Bookmarked this position',
    ];

    AppLanguage.instance.value = 'si';
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: SingleChildScrollView(
            child: Column(
              children: [for (final key in keys) LocalizedText(key)],
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    for (final key in keys) {
      final translated = tr(key);
      expect(translated, isNotEmpty);
      expect(translated, isNot(key));
      expect(find.text(translated), findsOneWidget);
    }
  });
}
