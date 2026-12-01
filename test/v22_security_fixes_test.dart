import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pageflow_reader/pdf_page_manager.dart';
import 'package:pageflow_reader/pdfium_object_editor.dart';
import 'package:pageflow_reader/text_file_editor.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  test('parseCropBounds validates finite ordered coordinates', () {
    final valid = parseCropBounds(' 10.5, 20 , 200, 300.25 ');
    expect(valid.left, 10.5);
    expect(valid.bottom, 20);
    expect(valid.right, 200);
    expect(valid.top, 300.25);

    expect(() => parseCropBounds('0,0,100'), throwsArgumentError);
    expect(() => parseCropBounds('0,0,NaN,100'), throwsArgumentError);
    expect(() => parseCropBounds('0,0,Infinity,100'), throwsArgumentError);
    expect(() => parseCropBounds('100,0,50,100'), throwsArgumentError);
    expect(() => parseCropBounds('0,100,100,100'), throwsArgumentError);
  });

  test('parseSplitGroups ignores trailing semicolons and rejects empty input', () {
    expect(parseSplitGroups('1-2; 3; ', 5), [
      [1, 2],
      [3],
    ]);
    expect(() => parseSplitGroups(' ; ; ', 5), throwsArgumentError);
  });

  test('sanitizeTextFileName strips unsafe characters and traverses', () {
    expect(sanitizeTextFileName('../bad:name?*'), '.._bad_name__.txt');
    expect(sanitizeTextFileName('  ..  '), 'Untitled.txt');
    expect(sanitizeTextFileName('   '), 'Untitled.txt');
    expect(sanitizeTextFileName('notes.TXT'), 'notes.TXT');
    expect(sanitizeTextFileName('my report'), 'my report.txt');
  });

  test('PdfiumObjectEditor enforces 256 MB cap', () {
    expect(PdfiumObjectEditor.maxPdfBytes, 256 * 1024 * 1024);
  });

  testWidgets('TextFileEditor rejects unsafe filename and leaves no tmp file', (
    tester,
  ) async {
    final temp = Directory.systemTemp.createTempSync('sara-text-test-');
    addTearDown(() => temp.deleteSync(recursive: true));

    await tester.pumpWidget(
      MaterialApp(home: TextFileEditor(directory: temp)),
    );
    await tester.pump();

    final fields = find.byType(TextField);
    await tester.enterText(fields.first, '../bad:name');
    await tester.enterText(fields.last, 'Sample note body');
    await tester.tap(find.text('Save'));
    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));

    expect(
      find.textContaining('Enter a valid file name without folders'),
      findsOneWidget,
    );
    expect(temp.listSync(), isEmpty);
  });
}
