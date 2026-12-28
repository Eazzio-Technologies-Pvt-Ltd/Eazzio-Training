import 'dart:convert';
import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class ApiClient {
  ApiClient._();

  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://100.124.111.44:5000/api/v1/training',
  );

  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );
  static const _kAccess = 'et_access_token';
  static const _kRefresh = 'et_refresh_token';
  static const _kUser = 'et_user';

  static String? accessToken;
  static String? refreshToken;
  static Map<String, dynamic>? currentUser;
  static Future<String?>? _refreshFuture;
  static VoidCallback? onSessionExpired;

  static String? get currentRole => currentUser?['role']?.toString();
  static bool get isAuthenticated => accessToken != null && accessToken!.isNotEmpty && currentUser != null;

  static Future<void> restoreSession() async {
    try {
      accessToken = await _storage.read(key: _kAccess);
      refreshToken = await _storage.read(key: _kRefresh);
      final rawUser = await _storage.read(key: _kUser);
      if (rawUser != null && rawUser.isNotEmpty) {
        currentUser = jsonDecode(rawUser) as Map<String, dynamic>;
      } else {
        accessToken = null;
        refreshToken = null;
        currentUser = null;
      }
    } catch (_) {
      try {
        await clearLocalSession();
      } catch (_) {
        accessToken = null;
        refreshToken = null;
        currentUser = null;
      }
    }
  }

  static Future<void> saveSession({
    required String token,
    String? refresh,
    required Map<String, dynamic> user,
  }) async {
    accessToken = token;
    if (refresh != null && refresh.isNotEmpty) refreshToken = refresh;
    currentUser = user;
    await _storage.write(key: _kAccess, value: token);
    if (refreshToken != null) await _storage.write(key: _kRefresh, value: refreshToken);
    await _storage.write(key: _kUser, value: jsonEncode(user));
  }

  static Future<void> clearLocalSession() async {
    accessToken = null;
    refreshToken = null;
    currentUser = null;
    await _storage.delete(key: _kAccess);
    await _storage.delete(key: _kRefresh);
    await _storage.delete(key: _kUser);
  }

  /// Single-flight token refresh so concurrent 401s share one request.
  static Future<String?> _performRefresh() {
    _refreshFuture ??= () async {
      final rt = refreshToken;
      if (rt == null || rt.isEmpty) return null;
      try {
        final r = await Dio(BaseOptions(
          baseUrl: baseUrl,
          connectTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 10),
        )).post('/auth/refresh', data: {'refreshToken': rt});
        final data = r.data as Map<String, dynamic>;
        final newToken = data['token'] as String?;
        final newRefresh = data['refreshToken'] as String?;
        final user = (data['user'] ?? currentUser) as Map<String, dynamic>?;
        if (r.statusCode == 200 && newToken != null && user != null) {
          await saveSession(token: newToken, refresh: newRefresh, user: user);
          return newToken;
        }
      } on DioException catch (e) {
        // Keep the user logged in if refresh failed only because the network is down
        if (e.response?.statusCode != 401 && e.response?.statusCode != 403) {
          return null;
        }
      } catch (_) {
        return null;
      }
      await clearLocalSession();
      onSessionExpired?.call();
      return null;
    }().whenComplete(() {
      _refreshFuture = null;
    });
    return _refreshFuture!;
  }

  static final Dio dio = Dio(
    BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: {'Content-Type': 'application/json'},
    ),
  )..interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          if (accessToken != null && accessToken!.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $accessToken';
          }
          handler.next(options);
        },
        onError: (err, handler) async {
          final isAuthEndpoint = err.requestOptions.path.contains('/auth/login') ||
              err.requestOptions.path.contains('/admin/login') ||
              err.requestOptions.path.contains('/auth/refresh') ||
              err.requestOptions.path.contains('/auth/signup');
          if (err.response?.statusCode == 401 && !isAuthEndpoint) {
            final fresh = await _performRefresh();
            if (fresh != null) {
              try {
                final opts = err.requestOptions;
                opts.headers['Authorization'] = 'Bearer $fresh';
                final retry = await dio.fetch(opts);
                return handler.resolve(retry);
              } catch (_) {}
            }
          }
          handler.next(err);
        },
      ),
    );

  static String extractError(Object err, {String fallback = 'Request failed. Please try again.'}) {
    if (err is DioException) {
      final data = err.response?.data;
      if (data is Map && data['message'] is String && (data['message'] as String).isNotEmpty) {
        return data['message'] as String;
      }
      if (err.type == DioExceptionType.connectionTimeout ||
          err.type == DioExceptionType.receiveTimeout) {
        return 'Connection timed out. Check your Tailscale/internet connection.';
      }
      if (err.type == DioExceptionType.connectionError) {
        return 'Cannot reach server. Make sure Tailscale is ON.';
      }
    }
    return fallback;
  }

  static Future<void> logout() async {
    try {
      if (refreshToken != null && refreshToken!.isNotEmpty) {
        await dio.post('/auth/logout', data: {'refreshToken': refreshToken});
      }
    } catch (_) {}
    await clearLocalSession();
  }
}
