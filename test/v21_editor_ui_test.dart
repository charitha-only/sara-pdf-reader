import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:pageflow_reader/app_language.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  tearDown(() {
    AppLanguage.instance.value = 'en';
  });

  testWidgets('v2.1 edit and convert labels translate to Sinhala', (
    tester,
  ) async {
    AppLanguage.instance.value = 'si';
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: Column(
            children: [
              LocalizedText('Reader & Editor 👋'),
              LocalizedText('Pages'),
              LocalizedText('Forms'),
              LocalizedText('Convert'),
              LocalizedText('Convert & Export'),
              LocalizedText('Rotate view 90°'),
              LocalizedText('New text document'),
            ],
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('පාඨකයා සහ සංස්කාරකය 👋'), findsOneWidget);
    expect(find.text('පිටු'), findsOneWidget);
    expect(find.text('පෝරම'), findsOneWidget);
    expect(find.text('හරවන්න'), findsOneWidget);
    expect(find.text('හරවන්න සහ අපනයනය'), findsOneWidget);
    expect(find.text('දසුන 90° කරකවන්න'), findsOneWidget);
    expect(find.text('නව පෙළ ලේඛනයක්'), findsOneWidget);
  });

  testWidgets('scrollable edit tool strip fits 320px screen with 1.5x text', (
    tester,
  ) async {
    tester.view.devicePixelRatio = 1;
    tester.view.physicalSize = const Size(320, 640);
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    const tools = [
      ('Objects', Icons.select_all),
      ('Pages', Icons.view_module_outlined),
      ('Forms', Icons.edit_document),
      ('Redact', Icons.security_outlined),
      ('Annotate', Icons.draw_outlined),
      ('Highlight', Icons.highlight_outlined),
      ('Text', Icons.text_fields),
      ('Sign', Icons.gesture),
      ('Replace', Icons.find_replace),
      ('Convert', Icons.transform),
    ];

    await tester.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: const MediaQueryData(
            size: Size(320, 640),
            textScaler: TextScaler.linear(1.5),
          ),
          child: Scaffold(
            body: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: [
                  for (final tool in tools)
                    SizedBox(
                      width: 60,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(tool.$2),
                          LocalizedText(
                            tool.$1,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    await tester.pump();

    expect(find.text('Objects'), findsOneWidget);
    expect(find.text('Convert'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
