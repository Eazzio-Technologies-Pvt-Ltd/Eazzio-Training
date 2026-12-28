import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class ClientOverviewScreen extends StatefulWidget {
  const ClientOverviewScreen({super.key});

  @override
  State<ClientOverviewScreen> createState() => _ClientOverviewScreenState();
}

class _ClientOverviewScreenState extends State<ClientOverviewScreen> {
  List<dynamic> _appointments = [];
  List<dynamic> _vouchers = [];
  List<dynamic> _certs = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        ApiClient.dio.get('/me/appointments'),
        ApiClient.dio.get('/me/vouchers'),
        ApiClient.dio.get('/me/certificates'),
      ]);
      setState(() {
        _appointments = (results[0].data['appointments'] as List<dynamic>? ?? []);
        _vouchers = (results[1].data['vouchers'] as List<dynamic>? ?? []);
        _certs = (results[2].data['certificates'] as List<dynamic>? ?? []);
      });
    } catch (_) {} finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final name = (ApiClient.currentUser?['name'] ?? 'Learner').toString();
    final upcoming = _appointments
        .where((a) => a['workflowStatus'] != 'COMPLETED' && a['workflowStatus'] != 'CANCELLED')
        .length;
    final completed = _appointments
        .where((a) => a['workflowStatus'] == 'COMPLETED')
        .length;

    if (_loading) return const Center(child: CircularProgressIndicator());

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text('Welcome, $name', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 14),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 1.65,
            children: [
              _KpiCard(label: 'Upcoming', value: '$upcoming', icon: Icons.event_outlined, color: const Color(0xFF2563EB), bg: const Color(0xFFEFF6FF), onTap: () => context.go('/appointments')),
              _KpiCard(label: 'Completed', value: '$completed', icon: Icons.grid_view_rounded, color: const Color(0xFF16A34A), bg: const Color(0xFFDCFCE7), onTap: () => context.go('/appointments')),
              _KpiCard(label: 'Vouchers', value: '${_vouchers.length}', icon: Icons.confirmation_num_outlined, color: const Color(0xFFD97706), bg: const Color(0xFFFEF3C7), onTap: () => context.go('/vouchers')),
              _KpiCard(label: 'Certificates', value: '${_certs.length}', icon: Icons.verified_outlined, color: const Color(0xFF7E22CE), bg: const Color(0xFFF3E8FF), onTap: () => context.go('/certificates')),
            ],
          ),
          const SizedBox(height: 16),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('My Bookings', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                      TextButton(onPressed: () => context.go('/services'), child: const Text('View all services →', style: TextStyle(fontSize: 12))),
                    ],
                  ),
                  if (_appointments.isEmpty)
                    Container(
                      padding: const EdgeInsets.all(18),
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: const Color(0xFFCBD5E0)),
                      ),
                      child: const Text(
                        'No bookings yet. Schedule a custom training appointment or browse upcoming services.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: Colors.black54, fontSize: 12),
                      ),
                    )
                  else
                    ..._appointments.take(3).map((a) {
                      final row = a as Map<String, dynamic>;
                      return ListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(row['organisation'] ?? row['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                        subtitle: Text(row['topic'] ?? row['interest'] ?? '', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                        trailing: Chip(label: Text((row['workflowStatus'] ?? 'REQUESTED').toString(), style: const TextStyle(fontSize: 10))),
                        onTap: () => context.go('/appointments'),
                      );
                    }),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Book Custom Training', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  const Text(
                    'Request a webinar, college seminar, or corporate AI & automation sprint priced for Jamshedpur, Ranchi, or Live Online.',
                    style: TextStyle(color: Colors.black54, fontSize: 12),
                  ),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () => context.go('/book'),
                    child: const Text('Book Appointment →'),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _KpiCard extends StatelessWidget {
  const _KpiCard({required this.label, required this.value, required this.icon, required this.color, required this.bg, this.onTap});
  final String label;
  final String value;
  final IconData icon;
  final Color color;
  final Color bg;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(label, style: const TextStyle(fontSize: 12, color: Colors.black54, fontWeight: FontWeight.w500)),
                    const SizedBox(height: 4),
                    Text(value, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
                  ],
                ),
              ),
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(10)),
                child: Icon(icon, color: color, size: 18),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
