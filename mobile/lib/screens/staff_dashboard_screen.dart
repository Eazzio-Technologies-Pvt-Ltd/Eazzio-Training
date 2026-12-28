import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class StaffDashboardScreen extends StatefulWidget {
  const StaffDashboardScreen({super.key});

  @override
  State<StaffDashboardScreen> createState() => _StaffDashboardScreenState();
}

class _StaffDashboardScreenState extends State<StaffDashboardScreen> {
  int _tab = 0;
  List<dynamic> _jobs = [];
  List<dynamic> _sessions = [];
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
        ApiClient.dio.get('/staff/requests'),
        ApiClient.dio.get('/staff/sessions'),
      ]);
      setState(() {
        _jobs = (results[0].data['requests'] as List<dynamic>? ?? []);
        _sessions = (results[1].data['sessions'] as List<dynamic>? ?? []);
      });
    } catch (_) {
      setState(() { _jobs = []; _sessions = []; });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final active = _jobs.where((j) => j['workflowStatus'] != 'DELIVERED' && j['workflowStatus'] != 'COMPLETED').toList();
    final completed = _jobs.where((j) => j['workflowStatus'] == 'DELIVERED' || j['workflowStatus'] == 'COMPLETED').toList();
    final titles = ['Assigned Jobs', 'Sessions', 'Completed'];

    return Scaffold(
      appBar: AppBar(
        title: Text('Eazzio Staff · ${titles[_tab]}'),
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
          : RefreshIndicator(
              onRefresh: _load,
              child: _buildList(_tab == 0 ? active : _tab == 1 ? _sessions : completed, isSession: _tab == 1),
            ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: [
          NavigationDestination(icon: const Icon(Icons.work_outline), label: 'Jobs (${active.length})'),
          NavigationDestination(icon: const Icon(Icons.event_outlined), label: 'Sessions (${_sessions.length})'),
          NavigationDestination(icon: const Icon(Icons.verified_outlined), label: 'Done (${completed.length})'),
        ],
      ),
    );
  }

  Widget _buildList(List<dynamic> items, {required bool isSession}) {
    if (items.isEmpty) {
      return ListView(
        children: const [
          SizedBox(height: 120),
          Center(child: Text('Nothing here yet.', style: TextStyle(color: Colors.black54))),
        ],
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: items.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) {
        final j = items[i] as Map<String, dynamic>;
        return Card(
          child: ListTile(
            title: Text((isSession ? j['title'] : (j['organisation'] ?? j['name'])) ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('${(isSession ? j['mode'] : (j['topic'] ?? j['interest'])) ?? ''}\n${(isSession ? j['venue'] : j['location']) ?? 'Online'}'),
            isThreeLine: true,
            trailing: Chip(label: Text((isSession ? j['status'] : j['workflowStatus'] ?? '').toString(), style: const TextStyle(fontSize: 10))),
          ),
        );
      },
    );
  }
}
