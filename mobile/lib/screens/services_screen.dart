import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class ServicesScreen extends StatefulWidget {
  const ServicesScreen({super.key});

  @override
  State<ServicesScreen> createState() => _ServicesScreenState();
}

class _ServicesScreenState extends State<ServicesScreen> {
  List<dynamic> _services = [];
  String _filter = 'ALL';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final res = await ApiClient.dio.get('/services');
      setState(() => _services = (res.data['services'] as List<dynamic>? ?? []));
    } catch (_) {
      setState(() => _error = 'Could not load services. Check API connection.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_error != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(_error!),
            const SizedBox(height: 8),
            ElevatedButton(onPressed: _load, child: const Text('Retry')),
          ],
        ),
      );
    }
    final filters = [
      ('ALL', 'All'),
      ('students', 'Students'),
      ('colleges', 'Colleges'),
      ('businesses', 'Businesses'),
      ('custom', 'Custom'),
    ];
    final shown = _filter == 'ALL'
        ? _services
        : _services.where((s) => (s['section'] ?? '').toString().toLowerCase() == _filter).toList();

    return Column(
      children: [
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
          child: Row(
            children: filters.map((f) {
              final selected = _filter == f.$1;
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(
                  label: Text(f.$2),
                  selected: selected,
                  onSelected: (_) => setState(() => _filter = f.$1),
                ),
              );
            }).toList(),
          ),
        ),
        Expanded(
          child: RefreshIndicator(
            onRefresh: _load,
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: shown.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, i) {
                final s = shown[i] as Map<String, dynamic>;
                return Card(
                  child: ListTile(
                    onTap: () {
                      final serviceName = (s['name'] ?? '').toString();
                      context.go('/book?service=${Uri.encodeComponent(serviceName)}');
                    },
                    title: Text(s['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                    subtitle: Text('${s['sectionTitle'] ?? ''}\n${s['price'] ?? 'Quoted on request'}'),
                    isThreeLine: true,
                    trailing: Chip(label: Text((s['action'] ?? 'request').toString().toUpperCase(), style: const TextStyle(fontSize: 10))),
                  ),
                );
              },
            ),
          ),
        ),
      ],
    );
  }
}
