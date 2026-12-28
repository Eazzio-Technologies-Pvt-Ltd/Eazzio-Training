import 'package:flutter/material.dart';
import '../api/api_client.dart';

class ParticipantsScreen extends StatefulWidget {
  const ParticipantsScreen({super.key, required this.leadId});
  final String leadId;

  @override
  State<ParticipantsScreen> createState() => _ParticipantsScreenState();
}

class _ParticipantsScreenState extends State<ParticipantsScreen> {
  final _name = TextEditingController();
  final _email = TextEditingController();
  final _mobile = TextEditingController();
  bool _consent = false;
  List<dynamic> _items = [];
  int? _limit;
  bool _editable = false;
  bool _loading = true;
  bool _expanded = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() { _loading = true; _error = null; });
    try {
      final res = await ApiClient.dio.get('/me/appointments/${widget.leadId}/participants');
      setState(() {
        _items = (res.data['participants'] as List<dynamic>? ?? []);
        _limit = res.data['limit'] as int?;
        _editable = res.data['editable'] == true;
        if (_limit != null && _limit! > 0 && _items.length >= _limit!) {
          _expanded = false;
        }
      });
    } catch (_) {
      setState(() => _error = 'Could not load participants.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _add() async {
    if (!_consent) {
      setState(() => _error = 'Please confirm participant consent.');
      return;
    }
    setState(() => _error = null);
    try {
      await ApiClient.dio.post('/me/appointments/${widget.leadId}/participants', data: {
        'name': _name.text.trim(),
        'email': _email.text.trim(),
        'mobile': _mobile.text.trim(),
        'consent': true,
      });
      _name.clear();
      _email.clear();
      _mobile.clear();
      await _load();
    } catch (_) {
      setState(() => _error = 'Could not add participant (check limit or duplicate email).');
    }
  }

  Future<void> _delete(String pid) async {
    await ApiClient.dio.delete('/me/appointments/${widget.leadId}/participants/$pid');
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final full = _limit != null && _limit! > 0 && _items.length >= _limit!;
    return Scaffold(
      appBar: AppBar(
        title: Text('Participants (${_items.length}/${_limit ?? "—"})'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                if (_items.isNotEmpty)
                  Card(
                    child: ListTile(
                      leading: Icon(full ? Icons.check_circle : Icons.group_outlined, color: const Color(0xFF0CD693)),
                      title: Text(full ? 'All ${_items.length} participants added' : '${_items.length} participant(s) added', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                      trailing: TextButton(
                        onPressed: () => setState(() => _expanded = !_expanded),
                        child: Text(_expanded ? 'Hide list' : 'Show list'),
                      ),
                    ),
                  ),
                const SizedBox(height: 8),
                if (_editable && _limit != null && _limit! > 0 && !full) ...[
                  TextField(controller: _name, decoration: const InputDecoration(labelText: 'Full Name *')),
                  const SizedBox(height: 8),
                  TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email *')),
                  const SizedBox(height: 8),
                  TextField(controller: _mobile, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Mobile (optional)')),
                  CheckboxListTile(
                    value: _consent,
                    onChanged: (v) => setState(() => _consent = v ?? false),
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Participants agreed to share details.', style: TextStyle(fontSize: 13)),
                  ),
                  FilledButton(onPressed: _add, child: const Text('Add Participant')),
                  const SizedBox(height: 12),
                ],
                if (_error != null) Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13)),
                if (_expanded)
                  ..._items.map((p) {
                    final row = p as Map<String, dynamic>;
                    return Card(
                      child: ListTile(
                        title: Text(row['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                        subtitle: Text('${row['email'] ?? ''} · ${row['attendance'] ?? 'UNMARKED'}'),
                        trailing: _editable
                            ? IconButton(icon: const Icon(Icons.delete_outline, color: Colors.red), onPressed: () => _delete(row['id'].toString()))
                            : null,
                      ),
                    );
                  }),
              ],
            ),
    );
  }
}
