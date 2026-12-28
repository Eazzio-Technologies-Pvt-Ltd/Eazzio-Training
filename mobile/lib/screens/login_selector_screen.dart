import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class LoginSelectorScreen extends StatelessWidget {
  const LoginSelectorScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final items = [
      (label: 'Client\nLogin', icon: Icons.person_outline, color: const Color(0xFF2563EB), role: 'USER'),
      (label: 'Staff\nLogin', icon: Icons.groups_outlined, color: const Color(0xFF0D9488), role: 'STAFF'),
      (label: 'Admin\nLogin', icon: Icons.shield_outlined, color: const Color(0xFF0B1437), role: 'ADMIN'),
    ];

    return Scaffold(
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 24),
          child: Column(
            children: [
              const Spacer(),
              // Wordmark: eazzio with emerald 'a'
              RichText(
                text: const TextSpan(
                  style: TextStyle(fontSize: 32, fontWeight: FontWeight.w900, letterSpacing: -0.5, color: Color(0xFF0B1437)),
                  children: [
                    TextSpan(text: 'e'),
                    TextSpan(text: 'a', style: TextStyle(color: Color(0xFF0CD693))),
                    TextSpan(text: 'zzio'),
                  ],
                ),
              ),
              const SizedBox(height: 2),
              const Text(
                'TRAINING PORTAL',
                style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, letterSpacing: 1.8, color: Color(0xFF0CD693)),
              ),
              const SizedBox(height: 20),
              const Text(
                'Welcome Back',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.w900, color: Color(0xFF0B1437)),
              ),
              const SizedBox(height: 4),
              const Text(
                'Select your account type to continue',
                style: TextStyle(fontSize: 13, color: Color(0xFF64748B)),
              ),
              const SizedBox(height: 26),
              Row(
                children: items.map((item) {
                  return Expanded(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 5),
                      child: InkWell(
                        onTap: () => context.go('/login?role=${item.role}'),
                        borderRadius: BorderRadius.circular(16),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 6),
                          decoration: BoxDecoration(
                            color: Colors.white,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: item.color, width: 1.5),
                          ),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              CircleAvatar(
                                radius: 22,
                                backgroundColor: item.color.withValues(alpha: 0.1),
                                child: Icon(item.icon, color: item.color, size: 22),
                              ),
                              const SizedBox(height: 12),
                              Text(
                                item.label,
                                textAlign: TextAlign.center,
                                style: const TextStyle(
                                  fontSize: 13,
                                  height: 1.25,
                                  fontWeight: FontWeight.w800,
                                  color: Color(0xFF0B1437),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
              const SizedBox(height: 22),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Text('New client? ', style: TextStyle(fontSize: 12, color: Color(0xFF64748B))),
                  GestureDetector(
                    onTap: () => context.push('/signup'),
                    child: const Text(
                      'Sign up here →',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: Color(0xFF0CD693)),
                    ),
                  ),
                ],
              ),
              const Spacer(),
              const Text(
                'v1.0.0 · Powered by Eazzio Technologies Pvt Ltd',
                style: TextStyle(fontSize: 11, color: Color(0xFF94A3B8)),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
