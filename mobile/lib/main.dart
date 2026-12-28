import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'api/api_client.dart';
import 'screens/login_selector_screen.dart';
import 'screens/login_screen.dart';
import 'screens/signup_screen.dart';
import 'screens/forgot_password_screen.dart';
import 'screens/client_overview_screen.dart';
import 'screens/services_screen.dart';
import 'screens/appointments_screen.dart';
import 'screens/book_screen.dart';
import 'screens/vouchers_screen.dart';
import 'screens/certificates_screen.dart';
import 'screens/participants_screen.dart';
import 'screens/staff_dashboard_screen.dart';
import 'screens/admin_dashboard_screen.dart';
import 'screens/profile_screen.dart';

String _homeForRole(String? role) {
  if (role == 'ADMIN') return '/admin';
  if (role == 'STAFF') return '/staff';
  if (role == 'USER') return '/overview';
  return '/selector';
}

final _router = GoRouter(
  initialLocation: '/selector',
  redirect: (context, state) {
    final loc = state.matchedLocation;
    final authPages = {'/selector', '/login', '/signup', '/forgot-password'};
    final authed = ApiClient.isAuthenticated;
    final role = ApiClient.currentRole;

    if (!authed) {
      return authPages.contains(loc) ? null : '/selector';
    }
    if (authPages.contains(loc)) {
      return _homeForRole(role);
    }
    if (loc.startsWith('/admin') && role != 'ADMIN') {
      return _homeForRole(role);
    }
    if (loc.startsWith('/staff') && role != 'STAFF') {
      return _homeForRole(role);
    }
    const clientPrefixes = ['/overview', '/services', '/book', '/appointments', '/vouchers', '/certificates', '/profile', '/participants'];
    if (clientPrefixes.any(loc.startsWith) && role != 'USER') {
      return _homeForRole(role);
    }
    return null;
  },
  routes: [
    GoRoute(path: '/selector', builder: (context, state) => const LoginSelectorScreen()),
    GoRoute(
      path: '/login',
      builder: (context, state) => LoginScreen(expectedRole: state.uri.queryParameters['role'] ?? 'USER'),
    ),
    GoRoute(path: '/signup', builder: (context, state) => const SignupScreen()),
    GoRoute(path: '/forgot-password', builder: (context, state) => const ForgotPasswordScreen()),
    GoRoute(path: '/staff', builder: (context, state) => const StaffDashboardScreen()),
    GoRoute(path: '/admin', builder: (context, state) => const AdminDashboardScreen()),
    GoRoute(
      path: '/participants/:leadId',
      builder: (context, state) => ParticipantsScreen(leadId: state.pathParameters['leadId'] ?? ''),
    ),
    ShellRoute(
      builder: (context, state, child) => _HomeShell(child: child),
      routes: [
        GoRoute(path: '/overview', builder: (context, state) => const ClientOverviewScreen()),
        GoRoute(path: '/services', builder: (context, state) => const ServicesScreen()),
        GoRoute(
          path: '/book',
          builder: (context, state) => BookScreen(initialService: state.uri.queryParameters['service']),
        ),
        GoRoute(path: '/appointments', builder: (context, state) => const AppointmentsScreen()),
        GoRoute(path: '/vouchers', builder: (context, state) => const VouchersScreen()),
        GoRoute(path: '/certificates', builder: (context, state) => const CertificatesScreen()),
        GoRoute(path: '/profile', builder: (context, state) => const ProfileScreen()),
      ],
    ),
  ],
);

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await ApiClient.restoreSession();
  ApiClient.onSessionExpired = () {
    _router.go('/selector');
  };
  runApp(const ProviderScope(child: EazzioTrainingApp()));
}

class EazzioTrainingApp extends StatelessWidget {
  const EazzioTrainingApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Eazzio Training',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: const Color(0xFF0B1437),
        scaffoldBackgroundColor: const Color(0xFFF8FAFC),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B1437),
          foregroundColor: Colors.white,
          elevation: 0,
          centerTitle: false,
          titleTextStyle: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: Colors.white),
        ),
        inputDecorationTheme: InputDecorationTheme(
          filled: true,
          fillColor: Colors.white,
          contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFFCBD5E0)),
          ),
          enabledBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFFCBD5E0)),
          ),
          focusedBorder: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: const BorderSide(color: Color(0xFF0CD693), width: 1.8),
          ),
        ),
        cardTheme: CardThemeData(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: const BorderSide(color: Color(0xFFE2E8F0)),
          ),
        ),
        filledButtonTheme: FilledButtonThemeData(
          style: FilledButton.styleFrom(
            backgroundColor: const Color(0xFF0CD693),
            foregroundColor: const Color(0xFF0B1437),
            textStyle: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14),
            padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
      ),
      routerConfig: _router,
    );
  }
}

class _HomeShell extends StatelessWidget {
  const _HomeShell({required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.toString();
    final index = location.startsWith('/services')
        ? 1
        : location.startsWith('/book')
            ? 2
            : location.startsWith('/appointments')
                ? 3
                : (location.startsWith('/certificates') || location.startsWith('/profile'))
                    ? 4
                    : 0;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: const Color(0xFF0B1437),
        foregroundColor: Colors.white,
        title: const Text('Eazzio Training'),
        actions: [
          IconButton(
            tooltip: 'Logout',
            icon: const Icon(Icons.logout),
            onPressed: () async {
              await ApiClient.logout();
              if (context.mounted) context.go('/login');
            },
          ),
        ],
      ),
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) {
          if (i == 0) context.go('/overview');
          if (i == 1) context.go('/services');
          if (i == 2) context.go('/book');
          if (i == 3) context.go('/appointments');
          if (i == 4) context.go('/profile');
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.grid_view_rounded), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.work_outline), label: 'Services'),
          NavigationDestination(icon: Icon(Icons.add_box_outlined), label: 'Book'),
          NavigationDestination(icon: Icon(Icons.event_note_outlined), label: 'Appts'),
          NavigationDestination(icon: Icon(Icons.person_outline), label: 'Profile'),
        ],
      ),
    );
  }
}
