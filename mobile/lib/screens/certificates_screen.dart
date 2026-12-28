import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../api/api_client.dart';

class CertificatesScreen extends StatefulWidget {
  const CertificatesScreen({super.key});

  @override
  State<CertificatesScreen> createState() => _CertificatesScreenState();
}

class _CertificatesScreenState extends State<CertificatesScreen> {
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
      final res = await ApiClient.dio.get('/me/certificates');
      setState(() => _certs = (res.data['certificates'] as List<dynamic>? ?? []));
    } catch (_) {
      setState(() => _certs = []);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _verify(String code) async {
    final uri = Uri.parse('http://100.124.111.44:5173/verify/${Uri.encodeComponent(code)}');
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_certs.isEmpty) {
      return const Center(child: Text('No certificates issued yet.'));
    }
    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _certs.length,
        separatorBuilder: (_, __) => const SizedBox(height: 10),
        itemBuilder: (context, i) {
          final c = _certs[i] as Map<String, dynamic>;
          final code = (c['code'] ?? '').toString();
          return Card(
            child: ListTile(
              leading: const Icon(Icons.verified, color: Color(0xFF0CD693)),
              title: Text(c['recipientName'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text('${c['courseTitle'] ?? ''}\nCode: $code'),
              isThreeLine: true,
              trailing: TextButton(
                onPressed: code.isEmpty ? null : () => _verify(code),
                child: const Text('Verify'),
              ),
            ),
          );
        },
      ),
    );
  }
}
