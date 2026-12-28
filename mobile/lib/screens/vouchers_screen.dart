import 'package:flutter/material.dart';
import '../api/api_client.dart';

class VouchersScreen extends StatefulWidget {
  const VouchersScreen({super.key});

  @override
  State<VouchersScreen> createState() => _VouchersScreenState();
}

class _VouchersScreenState extends State<VouchersScreen> {
  List<dynamic> _vouchers = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.dio.get('/me/vouchers');
      setState(() => _vouchers = (res.data['vouchers'] as List<dynamic>? ?? []));
    } catch (_) {
      setState(() => _vouchers = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_vouchers.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(28),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF3C7),
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: const Icon(Icons.confirmation_num_outlined, color: Color(0xFFD97706)),
                  ),
                  const SizedBox(height: 12),
                  const Text('No active vouchers yet', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 6),
                  const Text(
                    'Eligible ₹500 TCTC vouchers will appear here after your confirmed webinar attendance.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Colors.black54, fontSize: 13),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _vouchers.length,
        separatorBuilder: (_, __) => const SizedBox(height: 10),
        itemBuilder: (_, i) {
          final v = _vouchers[i] as Map<String, dynamic>;
          final redeemed = v['redeemed'] == true;
          final value = ((v['valuePaise'] as int?) ?? 50000) ~/ 100;
          return Card(
            child: ListTile(
              leading: const Icon(Icons.confirmation_num_outlined, color: Color(0xFFD97706)),
              title: Text(v['code'] ?? '', style: const TextStyle(fontWeight: FontWeight.w800)),
              subtitle: Text('₹$value TCTC Voucher'),
              trailing: Chip(label: Text(redeemed ? 'REDEEMED' : 'ACTIVE', style: const TextStyle(fontSize: 10))),
            ),
          );
        },
      ),
    );
  }
}
