import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class ForgotPasswordScreen extends StatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  State<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends State<ForgotPasswordScreen> {
  final _email = TextEditingController();
  final _otp = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _codeSent = false;
  bool _loading = false;
  String? _message;
  String? _error;

  Future<void> _sendCode() async {
    setState(() { _loading = true; _error = null; _message = null; });
    try {
      await ApiClient.dio.post('/auth/forgot-password', data: {'email': _email.text.trim()});
      setState(() { _codeSent = true; _message = 'If the account exists, a 6-digit code was sent.'; });
    } catch (_) {
      setState(() => _error = 'Please enter a valid email address.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reset() async {
    setState(() { _loading = true; _error = null; _message = null; });
    try {
      await ApiClient.dio.post('/auth/reset-password', data: {
        'email': _email.text.trim(),
        'otp': _otp.text.trim(),
        'password': _password.text,
        'confirmPassword': _confirm.text,
      });
      if (mounted) context.go('/login');
    } catch (_) {
      setState(() => _error = 'Invalid code or password does not meet rules.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        backgroundColor: Colors.white,
        foregroundColor: const Color(0xFF0B1437),
        elevation: 0,
        title: const Text('Reset Password'),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email *', border: OutlineInputBorder())),
            if (_codeSent) ...[
              const SizedBox(height: 12),
              TextField(controller: _otp, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: '6-digit Code *', border: OutlineInputBorder())),
              const SizedBox(height: 12),
              TextField(controller: _password, obscureText: true, decoration: const InputDecoration(labelText: 'New Password *', border: OutlineInputBorder())),
              const SizedBox(height: 12),
              TextField(controller: _confirm, obscureText: true, decoration: const InputDecoration(labelText: 'Confirm Password *', border: OutlineInputBorder())),
            ],
            if (_message != null) ...[const SizedBox(height: 10), Text(_message!, style: const TextStyle(color: Colors.green, fontSize: 13))],
            if (_error != null) ...[const SizedBox(height: 10), Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 13))],
            const SizedBox(height: 16),
            FilledButton(
              onPressed: _loading ? null : (_codeSent ? _reset : _sendCode),
              style: FilledButton.styleFrom(
                backgroundColor: const Color(0xFF0CD693),
                foregroundColor: const Color(0xFF0B1437),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              child: Text(_loading ? 'Please wait...' : (_codeSent ? 'Reset Password' : 'Send Code')),
            ),
          ],
        ),
      ),
    );
  }
}
