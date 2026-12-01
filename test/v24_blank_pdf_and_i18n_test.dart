import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pageflow_reader/add_document_menu.dart';
import 'package:pageflow_reader/app_language.dart';
import 'package:pageflow_reader/pdfium_object_editor.dart';
import 'package:pdfrx/pdfrx.dart' as pdfrx;

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  tearDown(() {
    AppLanguage.instance.value = 'en';
  });

  test(
    'createBlankPdfFile builds valid A4 multi-page PDF that can be opened and edited',
    () async {
      final folder = await Directory.systemTemp.createTemp('sara-v24-blank-');
      pdfrx.Pdfrx.cacheDirectoryPath ??= folder.path;
      final path = '${folder.path}/nested/blank_notes.pdf';

      try {
        await expectLater(
          PdfiumObjectEditor.createBlankPdfFile(path, pages: 0),
          throwsArgumentError,
        );
        await expectLater(
          PdfiumObjectEditor.createBlankPdfFile(
            path,
            pages: PdfiumObjectEditor.maxBlankPages + 1,
          ),
          throwsArgumentError,
        );
        await expectLater(
          PdfiumObjectEditor.createBlankPdfFile(path, width: -10),
          throwsArgumentError,
        );

        await PdfiumObjectEditor.createBlankPdfFile(path, pages: 3);
        expect(await File(path).exists(), isTrue);

        final reopened = await pdfrx.PdfDocument.openFile(path);
        try {
          expect(reopened.pages.length, 3);
          expect(reopened.pages.first.width, closeTo(595, 1.0));
          expect(reopened.pages.first.height, closeTo(842, 1.0));
        } finally {
          await reopened.dispose();
        }

        final editor = await PdfiumObjectEditor.open(path);
        try {
          expect(editor.pageCount, 3);
          await editor.addBlankPage();
          expect(editor.pageCount, 4);
          await editor.saveTo(path);
        } finally {
          await editor.dispose();
        }
      } finally {
        await folder.delete(recursive: true);
      }
    },
  );

  testWidgets('AddDocumentMenu supports New blank PDF and Sinhala mode', (
    tester,
  ) async {
    String? picked;
    await tester.pumpWidget(
      MaterialApp(
        home: Builder(
          builder: (context) => Scaffold(
            body: TextButton(
              onPressed: () async {
                picked = await showModalBottomSheet<String>(
                  context: context,
                  builder: (_) => const AddDocumentMenu(),
                );
              },
              child: const Text('OpenMenu'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('OpenMenu'));
    await tester.pumpAndSettle();
    expect(find.text('New blank PDF'), findsOneWidget);

    await tester.tap(find.text('New blank PDF'));
    await tester.pumpAndSettle();
    expect(picked, 'blank_pdf');

    AppLanguage.instance.value = 'si';
    picked = null;
    await tester.tap(find.text('OpenMenu'));
    await tester.pumpAndSettle();
    expect(find.text(tr('New blank PDF')), findsOneWidget);
    expect(find.text(tr('Documents')), findsOneWidget);
    await tester.tap(find.text(tr('New blank PDF')));
    await tester.pumpAndSettle();
    expect(picked, 'blank_pdf');
  });

  test('v2.4 Sinhala strings resolve to localized translations', () {
    AppLanguage.instance.value = 'si';
    const keys = [
      'New blank PDF',
      'File name',
      'Page count',
      'Create',
      'Add to favorites',
      'Remove from favorites',
      'Recently Added',
      'Continue Reading',
      'View your latest files in one place',
      'Resume reading',
      'Page fit',
      'Fit page / overview',
      'Original size (100%)',
      'Zoom in',
      'Zoom out',
    ];
    for (final key in keys) {
      final translated = tr(key);
      expect(translated, isNotEmpty);
      expect(translated, isNot(key));
    }
  });
}
