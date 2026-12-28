import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class AdminDashboardScreen extends StatefulWidget {
  const AdminDashboardScreen({super.key});

  @override
  State<AdminDashboardScreen> createState() => _AdminDashboardScreenState();
}

class _AdminDashboardScreenState extends State<AdminDashboardScreen> {
  int _tab = 0;
  List<dynamic> _leads = [];
  List<dynamic> _services = [];
  List<dynamic> _staff = [];
  List<dynamic> _clients = [];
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
        ApiClient.dio.get('/admin/leads'),
        ApiClient.dio.get('/services'),
        ApiClient.dio.get('/admin/staff'),
        ApiClient.dio.get('/admin/clients'),
      ]);
      setState(() {
        _leads = (results[0].data['leads'] as List<dynamic>? ?? []);
        _services = (results[1].data['services'] as List<dynamic>? ?? []);
        _staff = (results[2].data['staff'] as List<dynamic>? ?? []);
        _clients = (results[3].data['clients'] as List<dynamic>? ?? []);
      });
    } catch (_) {
      setState(() => _leads = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final titles = ['Requests', 'Services', 'Staff', 'Clients'];
    return Scaffold(
      appBar: AppBar(
        title: Text('Eazzio Admin · ${titles[_tab]}'),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
          IconButton(
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ApiClient.logout();
              if (context.mounted) context.go('/selector');
            },
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(onRefresh: _load, child: _buildBody()),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          NavigationDestination(icon: const Icon(Icons.receipt_long_outlined), label: 'Requests (${_leads.length})'),
          NavigationDestination(icon: const Icon(Icons.work_outline), label: 'Services (${_services.length})'),
          NavigationDestination(icon: const Icon(Icons.badge_outlined), label: 'Staff (${_staff.length})'),
          NavigationDestination(icon: const Icon(Icons.people_outline), label: 'Clients (${_clients.length})'),
        ],
      ),
    );
  }

  Widget _buildBody() {
    if (_tab == 0) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(child: _StatCard(label: 'Requests', value: '${_leads.length}')),
              const SizedBox(width: 8),
              Expanded(child: _StatCard(label: 'Staff', value: '${_staff.length}')),
              const SizedBox(width: 8),
              Expanded(child: _StatCard(label: 'Clients', value: '${_clients.length}')),
            ],
          ),
          const SizedBox(height: 12),
          ..._leads.map((l) {
            final row = l as Map<String, dynamic>;
            return Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: ListTile(
                title: Text(row['organisation'] ?? row['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${row['name'] ?? ''} · ${row['mobile'] ?? ''}\n${row['topic'] ?? row['interest'] ?? ''}'),
                isThreeLine: true,
                trailing: Chip(label: Text((row['workflowStatus'] ?? '').toString(), style: const TextStyle(fontSize: 10))),
              ),
            );
          }),
        ],
      );
    }
    if (_tab == 1) {
      return ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _services.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (_, i) {
          final s = _services[i] as Map<String, dynamic>;
          return Card(
            child: ListTile(
              title: Text(s['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text('${s['sectionTitle'] ?? ''} · ${s['price'] ?? 'Quoted'}'),
              trailing: Chip(label: Text((s['action'] ?? '').toString().toUpperCase(), style: const TextStyle(fontSize: 10))),
            ),
          );
        },
      );
    }
    if (_tab == 2) {
      return ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _staff.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (_, i) {
          final st = _staff[i] as Map<String, dynamic>;
          return Card(
            child: ListTile(
              leading: const CircleAvatar(child: Icon(Icons.person_outline)),
              title: Text(st['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(st['email'] ?? ''),
              trailing: Chip(label: Text((st['role'] ?? 'STAFF').toString(), style: const TextStyle(fontSize: 10))),
            ),
          );
        },
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: _clients.length,
      separatorBuilder: (_, __) => const SizedBox(height: 8),
      itemBuilder: (_, i) {
        final c = _clients[i] as Map<String, dynamic>;
        return Card(
          child: ListTile(
            leading: const CircleAvatar(child: Icon(Icons.account_circle_outlined)),
            title: Text(c['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('${c['email'] ?? ''}${c['organisation'] != null ? ' · ${c['organisation']}' : ''}'),
          ),
        );
      },
    );
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          children: [
            Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
            Text(label, style: const TextStyle(fontSize: 12, color: Colors.black54)),
          ],
        ),
      ),
    );
  }
}
