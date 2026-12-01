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
    'native rotatePages, movePage and addBlankPage persist and support undo',
    () async {
      final folder = await Directory.systemTemp.createTemp('sara-v23-pages-');
      pdfrx.Pdfrx.cacheDirectoryPath ??= folder.path;

      final pdf = pw.Document();
      for (final label in ['PAGE_ALPHA', 'PAGE_BETA', 'PAGE_GAMMA']) {
        pdf.addPage(
          pw.Page(
            pageFormat: PdfPageFormat.a4,
            build: (_) => pw.Text(label),
          ),
        );
      }
      final path = '${folder.path}/multi.pdf';
      await File(path).writeAsBytes(await pdf.save());

      final editor = await PdfiumObjectEditor.open(path);
      try {
        // 1. Rotate page 1 by 90 degrees clockwise (A4 portrait -> landscape dimensions).
        final beforeSize = await editor.pageSize(1);
        await editor.rotatePages([1]);
        final rotatedSize = await editor.pageSize(1);
        expect(rotatedSize.width, closeTo(beforeSize.height, 1.0));
        expect(rotatedSize.height, closeTo(beforeSize.width, 1.0));

        // 2. Move page 3 ('PAGE_GAMMA') to position 1.
        await editor.movePage(3, 1);

        // 3. Insert a blank page after page 1.
        await editor.addBlankPage(afterPage: 1);
        expect(editor.pageCount, 4);

        await editor.saveTo(path);
        final reopened = await pdfrx.PdfDocument.openFile(path);
        try {
          expect(reopened.pages.length, 4);
          expect(
            (await reopened.pages[0].loadText())!.fullText,
            contains('PAGE_GAMMA'),
          );
          expect(
            (await reopened.pages[1].loadText())!.fullText.trim(),
            isEmpty,
          );
          expect(
            (await reopened.pages[2].loadText())!.fullText,
            contains('PAGE_ALPHA'),
          );
          expect(reopened.pages[2].width, greaterThan(reopened.pages[2].height));
          expect(
            (await reopened.pages[3].loadText())!.fullText,
            contains('PAGE_BETA'),
          );
        } finally {
          await reopened.dispose();
        }

        // Undo blank page, undo movePage, undo rotatePages.
        await editor.undo();
        expect(editor.pageCount, 3);
        await editor.undo();
        await editor.undo();
        final restoredSize = await editor.pageSize(1);
        expect(restoredSize.width, closeTo(beforeSize.width, 1.0));
      } finally {
        await editor.dispose();
        await folder.delete(recursive: true);
      }
    },
  );

  testWidgets('v2.3 page manager actions translate to Sinhala', (tester) async {
    AppLanguage.instance.value = 'si';
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              LocalizedText('Rotate 90°'),
              LocalizedText('Blank page'),
              LocalizedText('Move earlier'),
              LocalizedText('Move later'),
              LocalizedText('Undo'),
              LocalizedText('Redo'),
            ],
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('90° කරකවන්න'), findsOneWidget);
    expect(find.text('හිස් පිටුවක්'), findsOneWidget);
    expect(find.text('පෙරට ගන්න'), findsOneWidget);
    expect(find.text('පසුවට ගන්න'), findsOneWidget);
    expect(find.text('ආපසු'), findsOneWidget);
    expect(find.text('යළි කරන්න'), findsOneWidget);
  });
}
