import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  late final TextEditingController _name;
  late final TextEditingController _mobile;
  late final TextEditingController _org;
  late final TextEditingController _city;
  bool _saving = false;
  String? _message;
  String? _error;

  @override
  void initState() {
    super.initState();
    final u = ApiClient.currentUser ?? {};
    _name = TextEditingController(text: (u['name'] ?? '').toString());
    _mobile = TextEditingController(text: (u['mobile'] ?? '').toString());
    _org = TextEditingController(text: (u['organisation'] ?? '').toString());
    _city = TextEditingController(text: (u['city'] ?? '').toString());
  }

  Future<void> _save() async {
    setState(() { _saving = true; _message = null; _error = null; });
    try {
      final res = await ApiClient.dio.patch('/me/profile', data: {
        'name': _name.text.trim(),
        'mobile': _mobile.text.trim(),
        'organisation': _org.text.trim(),
        'city': _city.text.trim(),
      });
      final user = res.data['user'] as Map<String, dynamic>?;
      if (user != null && ApiClient.accessToken != null) {
        await ApiClient.saveSession(token: ApiClient.accessToken!, refresh: ApiClient.refreshToken, user: user);
      }
      setState(() => _message = 'Profile updated!');
    } catch (e) {
      setState(() => _error = ApiClient.extractError(e, fallback: 'Could not update profile.'));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _confirmDelete() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Account?'),
        content: const Text('This permanently deletes your account and cannot be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626), foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (ok != true) return;
    try {
      await ApiClient.dio.delete('/me/account');
      await ApiClient.clearLocalSession();
      if (mounted) context.go('/selector');
    } catch (e) {
      setState(() => _error = ApiClient.extractError(e, fallback: 'Could not delete account.'));
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = ApiClient.currentUser ?? {};
    final name = (user['name'] ?? 'User').toString();
    final email = (user['email'] ?? '—').toString();
    final role = (user['role'] ?? 'USER').toString();
    final initials = name.split(' ').where((p) => p.isNotEmpty).map((p) => p[0]).take(2).join().toUpperCase();

    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Center(
          child: CircleAvatar(
            radius: 36,
            backgroundColor: const Color(0xFF0B1437),
            child: Text(initials, style: const TextStyle(color: Color(0xFF0CD693), fontSize: 22, fontWeight: FontWeight.w800)),
          ),
        ),
        const SizedBox(height: 10),
        Center(child: Text(name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800))),
        Center(child: Text(email, style: const TextStyle(color: Colors.black54))),
        const SizedBox(height: 6),
        Center(child: Chip(label: Text(role))),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Edit Profile', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                TextField(controller: _name, decoration: const InputDecoration(labelText: 'Full Name')),
                const SizedBox(height: 10),
                TextField(controller: _mobile, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Mobile Number')),
                const SizedBox(height: 10),
                TextField(controller: _org, decoration: const InputDecoration(labelText: 'College / Company')),
                const SizedBox(height: 10),
                TextField(controller: _city, decoration: const InputDecoration(labelText: 'City')),
                if (_message != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(_message!, style: const TextStyle(color: Colors.green, fontSize: 12, fontWeight: FontWeight.w600))),
                if (_error != null) Padding(padding: const EdgeInsets.only(top: 10), child: Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 12, fontWeight: FontWeight.w600))),
                const SizedBox(height: 14),
                FilledButton(
                  onPressed: _saving ? null : _save,
                  child: Text(_saving ? 'Saving...' : 'Save Changes'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        FilledButton.icon(
          onPressed: () async {
            await ApiClient.logout();
            if (context.mounted) context.go('/selector');
          },
          icon: const Icon(Icons.logout),
          label: const Text('Logout'),
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFF0B1437),
            foregroundColor: Colors.white,
          ),
        ),
        if (role == 'USER') ...[
          const SizedBox(height: 10),
          TextButton.icon(
            onPressed: _confirmDelete,
            icon: const Icon(Icons.delete_outline, color: Color(0xFFDC2626), size: 18),
            label: const Text('Delete Account', style: TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.w700)),
          ),
        ],
      ],
    );
  }
}
