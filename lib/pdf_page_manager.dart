import 'app_language.dart';

import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:pdfrx/pdfrx.dart' as pdfrx;

import 'pdfium_object_editor.dart';

({double left, double bottom, double right, double top}) parseCropBounds(
  String expression,
) {
  final raw = expression.split(',');
  if (raw.length != 4) {
    throw ArgumentError('Enter four crop coordinates.');
  }
  final parts = raw.map((part) {
    final value = double.tryParse(part.trim());
    if (value == null || !value.isFinite) {
      throw ArgumentError('Enter finite crop numbers.');
    }
    return value;
  }).toList();
  if (parts[0] >= parts[2] || parts[1] >= parts[3]) {
    throw ArgumentError('Right must exceed left and top must exceed bottom.');
  }
  return (left: parts[0], bottom: parts[1], right: parts[2], top: parts[3]);
}

List<List<int>> parseSplitGroups(String expression, int pageCount) {
  final parts = expression
      .split(';')
      .map((part) => part.trim())
      .where((part) => part.isNotEmpty)
      .toList();
  if (parts.isEmpty) {
    throw ArgumentError('Enter at least one page or range.');
  }
  return parts.map((group) => parsePdfPages(group, pageCount)).toList();
}

List<int> parsePdfPages(String expression, int pageCount) {
  final pages = <int>[];
  for (final part in expression.split(',')) {
    final match = RegExp(r'^\s*(\d+)(?:\s*-\s*(\d+))?\s*$').firstMatch(part);
    if (match == null) throw ArgumentError('Use pages such as 1, 3-5.');
    final start = int.parse(match.group(1)!),
        end = int.parse(match.group(2) ?? match.group(1)!);
    if (start < 1 || end < start || end > pageCount) {
      throw ArgumentError('Choose pages between 1 and $pageCount.');
    }
    for (var p = start; p <= end; p++) {
      if (!pages.contains(p)) pages.add(p);
    }
  }
  return pages;
}

class PdfPageManager extends StatefulWidget {
  const PdfPageManager({super.key, required this.editor});
  final PdfiumObjectEditor editor;
  @override
  State<PdfPageManager> createState() => _PdfPageManagerState();
}

class _PdfPageManagerState extends State<PdfPageManager> {
  late Future<pdfrx.PdfDocument> loading;
  pdfrx.PdfDocument? document;
  final selected = <int>{};
  bool busy = false, changed = false;
  final outputs = <String>[];
  @override
  void initState() {
    super.initState();
    loading = _load();
  }

  Future<pdfrx.PdfDocument> _load() async {
    final doc = await pdfrx.PdfDocument.openData(widget.editor.currentBytes);
    if (!mounted) {
      await doc.dispose();
      return doc;
    }
    final old = document;
    document = doc;
    await old?.dispose();
    return doc;
  }

  @override
  void dispose() {
    document?.dispose();
    super.dispose();
  }

  Future<void> run(
    Future<void> Function() action, {
    List<int> nextSelection = const [],
  }) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await action();
      changed = true;
      if (mounted) {
        setState(() {
          selected
            ..clear()
            ..addAll(nextSelection);
          loading = _load();
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: LocalizedText('$e')));
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<String?> input(String title, String hint, {String value = ''}) async {
    final controller = TextEditingController(text: value);
    final result = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: TextField(
          controller: controller,
          decoration: InputDecoration(hintText: hint),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const LocalizedText('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, controller.text),
            child: const LocalizedText('Continue'),
          ),
        ],
      ),
    );
    Future<void>.delayed(const Duration(milliseconds: 300), controller.dispose);
    return result;
  }

  Future<void> split() async {
    final selectedPages = selected.toList()..sort();
    final expression = await input(
      'Split PDF',
      'Separate groups with ; e.g. 1-2;3-4;5',
      value: selectedPages.join(';'),
    );
    if (!mounted || expression == null) return;
    await run(() async {
      final groups = parseSplitGroups(expression, widget.editor.pageCount);
      final parts = await widget.editor.splitPages(groups);
      await _saveBatchParts(parts, 'pageflow-part');
    });
  }

  Future<void> _saveBatchParts(List<Uint8List> parts, String prefix) async {
    if (Platform.isAndroid) {
      final stamp = DateTime.now().microsecondsSinceEpoch;
      final saved = await const MethodChannel('pageflow_reader/files')
          .invokeMethod<List<dynamic>>('savePdfBatch', {
            'names': [
              for (var i = 0; i < parts.length; i++)
                '$prefix-${i + 1}-$stamp.pdf',
            ],
            'bytes': parts,
          });
      if (saved != null) outputs.addAll(saved.cast<String>());
      if (mounted && saved != null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: LocalizedText('${saved.length} PDFs saved.')),
        );
      }
      return;
    }
    final result = await FilePicker.getDirectoryPath(
      dialogTitle: 'Choose a folder for split PDFs',
    );
    if (result == null) return;
    for (var i = 0; i < parts.length; i++) {
      final path =
          '$result${Platform.pathSeparator}$prefix-${i + 1}-${DateTime.now().microsecondsSinceEpoch}.pdf';
      await File(path).writeAsBytes(parts[i], flush: true);
      outputs.add(path);
    }
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: LocalizedText('${parts.length} PDFs saved.')),
      );
    }
  }

  Future<void> extractSelected() async {
    if (selected.isEmpty) return;
    final pages = selected.toList()..sort();
    await run(() async {
      final parts = await widget.editor.splitPages([pages]);
      await _saveBatchParts(parts, 'pageflow-extract');
    }, nextSelection: pages);
  }

  Future<void> insert() async {
    final position = await input(
      'Insert before page',
      '1 to ${widget.editor.pageCount + 1}',
      value: '${selected.isEmpty ? 1 : selected.first}',
    );
    if (!mounted || position == null) return;
    final pageIndex = int.tryParse(position.trim());
    if (pageIndex == null) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: LocalizedText('Enter a valid page number.')),
        );
      }
      return;
    }
    final picked = await FilePicker.pickFile(
      type: FileType.custom,
      allowedExtensions: ['pdf'],
    );
    if (!mounted || picked == null) return;
    await run(() async {
      final path = picked.path;
      if (path != null && await File(path).length() > PdfiumObjectEditor.maxPdfBytes) {
        throw const FormatException('Insert PDF files up to 256 MB.');
      }
      await widget.editor.insertPdf(pageIndex, await picked.readAsBytes());
    });
  }

  Future<void> crop() async {
    if (selected.length != 1) return;
    final page = selected.single,
        size = await widget.editor.pageSize(selected.single);
    if (!mounted) return;
    final values = await input(
      'Crop page $page',
      'Left, bottom, right, top (PDF points)',
      value: '0,0,${size.width},${size.height}',
    );
    if (!mounted || values == null) return;
    await run(() async {
      final bounds = parseCropBounds(values);
      await widget.editor.cropPage(
        page,
        left: bounds.left,
        bottom: bounds.bottom,
        right: bounds.right,
        top: bounds.top,
      );
    });
  }

  @override
  Widget build(BuildContext context) => PopScope(
    canPop: false,
    onPopInvokedWithResult: (didPop, result) {
      if (!didPop && !busy) Navigator.pop(context, changed);
    },
    child: Scaffold(
      appBar: AppBar(
        title: const LocalizedText('Pages and split PDF'),
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: busy ? null : () => Navigator.pop(context, changed),
        ),
        actions: [
          IconButton(
            tooltip: tr('Undo'),
            onPressed: busy || !widget.editor.canUndo
                ? null
                : () => run(widget.editor.undo),
            icon: const Icon(Icons.undo),
          ),
          IconButton(
            tooltip: tr('Redo'),
            onPressed: busy || !widget.editor.canRedo
                ? null
                : () => run(widget.editor.redo),
            icon: const Icon(Icons.redo),
          ),
        ],
      ),
      body: Column(
        children: [
          Wrap(
            spacing: 4,
            children: [
              TextButton.icon(
                onPressed: busy
                    ? null
                    : () => run(
                        () => widget.editor.addBlankPage(
                          afterPage: selected.isEmpty
                              ? null
                              : (selected.toList()..sort()).last,
                        ),
                      ),
                icon: const Icon(Icons.note_add_outlined, size: 18),
                label: const LocalizedText('Blank page'),
              ),
              TextButton.icon(
                onPressed: busy ? null : insert,
                icon: const Icon(Icons.post_add_outlined, size: 18),
                label: const LocalizedText('Insert PDF'),
              ),
              TextButton.icon(
                onPressed: busy || selected.isEmpty
                    ? null
                    : () => run(
                        () => widget.editor.rotatePages(selected.toList()),
                        nextSelection: selected.toList(),
                      ),
                icon: const Icon(Icons.rotate_right, size: 18),
                label: const LocalizedText('Rotate 90°'),
              ),
              TextButton.icon(
                onPressed: busy ||
                        selected.length != 1 ||
                        selected.single <= 1
                    ? null
                    : () {
                        final target = selected.single - 1;
                        run(
                          () => widget.editor.movePage(selected.single, target),
                          nextSelection: [target],
                        );
                      },
                icon: const Icon(Icons.arrow_back, size: 18),
                label: const LocalizedText('Move earlier'),
              ),
              TextButton.icon(
                onPressed: busy ||
                        selected.length != 1 ||
                        selected.single >= widget.editor.pageCount
                    ? null
                    : () {
                        final target = selected.single + 1;
                        run(
                          () => widget.editor.movePage(selected.single, target),
                          nextSelection: [target],
                        );
                      },
                icon: const Icon(Icons.arrow_forward, size: 18),
                label: const LocalizedText('Move later'),
              ),
              TextButton.icon(
                onPressed: busy || selected.isEmpty
                    ? null
                    : () => run(
                        () async =>
                            widget.editor.deletePages(selected.toList()),
                      ),
                icon: const Icon(Icons.delete_outline, size: 18),
                label: const LocalizedText('Delete selected'),
              ),
              TextButton.icon(
                onPressed: busy || selected.length != 1 ? null : crop,
                icon: const Icon(Icons.crop, size: 18),
                label: const LocalizedText('Crop page'),
              ),
              TextButton.icon(
                onPressed: busy ? null : split,
                icon: const Icon(Icons.call_split, size: 18),
                label: const LocalizedText('Split PDF'),
              ),
              TextButton.icon(
                onPressed: busy || selected.isEmpty ? null : extractSelected,
                icon: const Icon(Icons.file_download_outlined, size: 18),
                label: const LocalizedText('Extract pages'),
              ),
            ],
          ),
          if (busy) const LinearProgressIndicator(),
          Expanded(
            child: FutureBuilder<pdfrx.PdfDocument>(
              future: loading,
              builder: (context, snapshot) {
                if (snapshot.hasError) {
                  return Center(child: LocalizedText('${snapshot.error}'));
                }
                if (!snapshot.hasData) {
                  return const Center(child: CircularProgressIndicator());
                }
                final doc = snapshot.data!;
                return GridView.builder(
                  padding: const EdgeInsets.all(16),
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2,
                    childAspectRatio: .65,
                    crossAxisSpacing: 12,
                    mainAxisSpacing: 12,
                  ),
                  itemCount: doc.pages.length,
                  itemBuilder: (context, i) => InkWell(
                    onTap: busy
                        ? null
                        : () => setState(
                            () => selected.contains(i + 1)
                                ? selected.remove(i + 1)
                                : selected.add(i + 1),
                          ),
                    child: Card(
                      color: selected.contains(i + 1)
                          ? Theme.of(context).colorScheme.primaryContainer
                          : null,
                      child: Column(
                        children: [
                          Expanded(
                            child: pdfrx.PdfPageView(
                              document: doc,
                              pageNumber: i + 1,
                              maximumDpi: 100,
                            ),
                          ),
                          CheckboxListTile(
                            value: selected.contains(i + 1),
                            title: LocalizedText('Page ${i + 1}'),
                            onChanged: busy
                                ? null
                                : (v) => setState(
                                    () => v == true
                                        ? selected.add(i + 1)
                                        : selected.remove(i + 1),
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ],
      ),
    ),
  );
}
