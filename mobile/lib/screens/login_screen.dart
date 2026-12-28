import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, this.expectedRole = 'USER'});
  final String expectedRole;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _loading = false;
  bool _obscure = true;
  String? _error;

  String get _roleLabel {
    if (widget.expectedRole == 'ADMIN') return 'Admin';
    if (widget.expectedRole == 'STAFF') return 'Staff';
    return 'Client';
  }

  Future<void> _submit() async {
    final email = _email.text.trim();
    final password = _password.text;
    if (email.isEmpty || password.isEmpty) {
      setState(() => _error = 'Please enter both email and password.');
      return;
    }
    setState(() { _loading = true; _error = null; });
    try {
      final endpoint = widget.expectedRole == 'ADMIN' ? '/admin/login' : '/auth/login';
      final res = await ApiClient.dio.post(endpoint, data: {
        'email': email,
        'password': password,
      });
      final data = res.data as Map<String, dynamic>;
      final user = (data['admin'] ?? data['user']) as Map<String, dynamic>?;
      final token = data['token'] as String?;
      final role = user?['role']?.toString() ?? '';

      if (user == null || token == null) {
        setState(() => _error = 'Invalid response from server.');
        return;
      }
      if (role != widget.expectedRole) {
        final rt = data['refreshToken'] as String?;
        if (rt != null && rt.isNotEmpty) {
          try { await ApiClient.dio.post('/auth/logout', data: {'refreshToken': rt}); } catch (_) {}
        }
        await ApiClient.clearLocalSession();
        setState(() => _error = 'This account is not registered as $_roleLabel. Please choose the correct role.');
        return;
      }
      await ApiClient.saveSession(
        token: token,
        refresh: data['refreshToken'] as String?,
        user: user,
      );
      if (mounted) {
        if (role == 'ADMIN') {
          context.go('/admin');
        } else if (role == 'STAFF') {
          context.go('/staff');
        } else {
          context.go('/overview');
        }
      }
    } catch (e) {
      setState(() => _error = ApiClient.extractError(e, fallback: 'Invalid credentials.'));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isClient = widget.expectedRole == 'USER';
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                RichText(
                  text: const TextSpan(
                    style: TextStyle(fontSize: 30, fontWeight: FontWeight.w900, letterSpacing: -0.5, color: Color(0xFF0B1437)),
                    children: [
                      TextSpan(text: 'e'),
                      TextSpan(text: 'a', style: TextStyle(color: Color(0xFF0CD693))),
                      TextSpan(text: 'zzio'),
                    ],
                  ),
                ),
                const SizedBox(height: 2),
                const Text('TRAINING PORTAL', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1.8, color: Color(0xFF0CD693))),
                const SizedBox(height: 12),
                Text('$_roleLabel sign in', style: const TextStyle(color: Color(0xFF64748B), fontSize: 13, fontWeight: FontWeight.w600)),
                const SizedBox(height: 18),
                Card(
                  color: Colors.white,
                  elevation: 0,
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        TextField(
                          controller: _email,
                          keyboardType: TextInputType.emailAddress,
                          decoration: const InputDecoration(labelText: 'Email Address'),
                        ),
                        const SizedBox(height: 14),
                        TextField(
                          controller: _password,
                          obscureText: _obscure,
                          decoration: InputDecoration(
                            labelText: 'Password',
                            suffixIcon: IconButton(
                              icon: Icon(_obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined),
                              onPressed: () => setState(() => _obscure = !_obscure),
                            ),
                          ),
                        ),
                        if (isClient)
                          Align(
                            alignment: Alignment.centerRight,
                            child: TextButton(
                              onPressed: () => context.push('/forgot-password'),
                              child: const Text('Forgot password?', style: TextStyle(fontSize: 12, color: Color(0xFF2563EB))),
                            ),
                          )
                        else
                          const SizedBox(height: 14),
                        if (_error != null) ...[
                          Container(
                            padding: const EdgeInsets.all(10),
                            margin: const EdgeInsets.only(bottom: 10),
                            decoration: BoxDecoration(
                              color: const Color(0xFFFEE2E2),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: Text(_error!, style: const TextStyle(color: Color(0xFFDC2626), fontSize: 12, fontWeight: FontWeight.w600)),
                          ),
                        ],
                        FilledButton(
                          onPressed: _loading ? null : _submit,
                          child: Text(_loading ? 'Please wait...' : 'Sign In →'),
                        ),
                        if (isClient) ...[
                          const SizedBox(height: 10),
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              const Text("Don't have an account? ", style: TextStyle(fontSize: 12, color: Colors.black54)),
                              GestureDetector(
                                onTap: () => context.push('/signup'),
                                child: const Text('Register here', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Color(0xFF2563EB))),
                              ),
                            ],
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                TextButton(
                  onPressed: () => context.go('/selector'),
                  child: const Text('← Change role', style: TextStyle(color: Color(0xFF64748B), fontSize: 12, fontWeight: FontWeight.w600)),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
