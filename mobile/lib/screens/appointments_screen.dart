import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class AppointmentsScreen extends StatefulWidget {
  const AppointmentsScreen({super.key});

  @override
  State<AppointmentsScreen> createState() => _AppointmentsScreenState();
}

class _AppointmentsScreenState extends State<AppointmentsScreen> {
  List<dynamic> _items = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.dio.get('/me/appointments');
      setState(() => _items = (res.data['appointments'] as List<dynamic>? ?? []));
    } catch (_) {
      setState(() => _items = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _accept(String id) async {
    await ApiClient.dio.post('/me/appointments/$id/accept');
    await _load();
  }

  String _fmtInr(dynamic paise) {
    final n = int.tryParse(paise?.toString() ?? '') ?? 0;
    if (n <= 0) return '—';
    return '₹${(n / 100).toStringAsFixed(n % 100 == 0 ? 0 : 2)}';
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_items.isEmpty) {
      return const Center(child: Text('No appointments yet.'));
    }
    const participantStages = {
      'ACCEPTED',
      'ADVANCE_PAID',
      'TRAINER_ASSIGNED',
      'DELIVERED',
      'BALANCE_PAID',
      'COMPLETED',
      'CANCELLED',
    };
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _items.length,
        separatorBuilder: (_, __) => const SizedBox(height: 10),
        itemBuilder: (context, i) {
          final a = _items[i] as Map<String, dynamic>;
          final status = (a['workflowStatus'] ?? 'REQUESTED').toString();
          final hasMoney = a['quoteAmountPaise'] != null || a['advancePaidPaise'] != null || a['balancePaidPaise'] != null;
          return Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Chip(label: Text(status, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700))),
                  const SizedBox(height: 6),
                  Text(a['organisation'] ?? a['name'] ?? '', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  Text(a['topic'] ?? a['interest'] ?? '', style: const TextStyle(color: Colors.black54, fontSize: 13)),
                  if (hasMoney) ...[
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        Expanded(child: _MoneyBox(label: 'Quote', value: _fmtInr(a['quoteAmountPaise']))),
                        const SizedBox(width: 6),
                        Expanded(child: _MoneyBox(label: 'Advance', value: _fmtInr(a['advancePaidPaise']))),
                        const SizedBox(width: 6),
                        Expanded(child: _MoneyBox(label: 'Balance', value: _fmtInr(a['balancePaidPaise']))),
                      ],
                    ),
                  ],
                  if (status == 'QUOTED') ...[
                    const SizedBox(height: 12),
                    FilledButton(
                      onPressed: () => _accept(a['id'].toString()),
                      child: const Text('Accept Quote'),
                    ),
                  ],
                  if (participantStages.contains(status)) ...[
                    const SizedBox(height: 10),
                    OutlinedButton.icon(
                      onPressed: () => context.push('/participants/${a['id']}'),
                      icon: const Icon(Icons.group_outlined, size: 16),
                      label: const Text('Manage Participants'),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

class _MoneyBox extends StatelessWidget {
  const _MoneyBox({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: const Color(0xFFF8FAFC),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFFE2E8F0)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(fontSize: 10, color: Colors.black45)),
          Text(value, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800)),
        ],
      ),
    );
  }
}
