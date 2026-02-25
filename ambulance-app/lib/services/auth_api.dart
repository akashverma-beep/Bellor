import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import '../config/api_constants.dart';

class AuthApi {
  /// Keys for SharedPreferences
  static const String _kToken = "token";
  static const String _kRole = "role";
  static const String _kUserId = "userId";
  static const String _kUserName = "userName";
  static const String _kUserPhone = "userPhone";

  /// ✅ Login (identifier can be phone or email)
  /// Backend expects: { identifier, password }
  static Future<Map<String, dynamic>> login({
    required String identifier,
    required String password,
  }) async {
    final uri = Uri.parse(ApiConstants.login);

    final res = await http.post(
      uri,
      headers: const {"Content-Type": "application/json"},
      body: jsonEncode({"identifier": identifier.trim(), "password": password}),
    );

    final data = _decodeJson(res.body);

    // ✅ Success
    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      final token = data["token"]?.toString() ?? "";
      if (token.isEmpty) {
        throw Exception("Token missing from server response");
      }

      final user = (data["user"] is Map)
          ? Map<String, dynamic>.from(data["user"] as Map)
          : <String, dynamic>{};

      await _saveAuth(token: token, user: user);
      return data;
    }

    // ❌ Failure
    throw Exception(data["message"]?.toString() ?? "Login failed");
  }

  /// ✅ Save auth fields
  static Future<void> _saveAuth({
    required String token,
    required Map<String, dynamic> user,
  }) async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.setString(_kToken, token);

    if (user["role"] != null) {
      await prefs.setString(_kRole, user["role"].toString());
    }
    if (user["id"] != null) {
      await prefs.setString(_kUserId, user["id"].toString());
    }
    if (user["name"] != null) {
      await prefs.setString(_kUserName, user["name"].toString());
    }
    if (user["phone"] != null) {
      await prefs.setString(_kUserPhone, user["phone"].toString());
    }
  }

  /// ✅ Get saved token
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    final t = prefs.getString(_kToken);
    if (t == null || t.trim().isEmpty) return null;
    return t;
  }

  /// ✅ Get saved role
  static Future<String?> getRole() async {
    final prefs = await SharedPreferences.getInstance();
    final r = prefs.getString(_kRole);
    if (r == null || r.trim().isEmpty) return null;
    return r;
  }

  /// ✅ Get saved user name
  static Future<String?> getUserName() async {
    final prefs = await SharedPreferences.getInstance();
    final name = prefs.getString(_kUserName);
    if (name == null || name.trim().isEmpty) return null;
    return name.trim();
  }

  /// ✅ Get saved user id
  static Future<String?> getUserId() async {
    final prefs = await SharedPreferences.getInstance();
    final userId = prefs.getString(_kUserId);
    if (userId == null || userId.trim().isEmpty) return null;
    return userId.trim();
  }

  /// ✅ Get saved user phone
  static Future<String?> getUserPhone() async {
    final prefs = await SharedPreferences.getInstance();
    final phone = prefs.getString(_kUserPhone);
    if (phone == null || phone.trim().isEmpty) return null;
    return phone.trim();
  }

  /// ✅ Logout (clear auth keys only)
  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kToken);
    await prefs.remove(_kRole);
    await prefs.remove(_kUserId);
    await prefs.remove(_kUserName);
    await prefs.remove(_kUserPhone);
  }

  /// ✅ Helper: build auth headers for other APIs
  static Future<Map<String, String>> authHeaders() async {
    final token = await getToken();
    if (token == null || token.isEmpty) {
      throw Exception("Auth token missing. Please login again.");
    }
    return {
      "Content-Type": "application/json",
      "Authorization": "Bearer $token",
    };
  }

  /// ✅ /auth/me to validate token
  static Future<Map<String, dynamic>> me() async {
    final uri = Uri.parse(
      ApiConstants.me,
    ); // make sure ApiConstants.me = /api/auth/me
    final headers = await authHeaders();

    final res = await http.get(uri, headers: headers);
    final data = _decodeJson(res.body);

    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      // optionally refresh saved user fields
      final user = (data["user"] is Map)
          ? Map<String, dynamic>.from(data["user"] as Map)
          : <String, dynamic>{};
      if (user.isNotEmpty) {
        final token = await getToken();
        if (token != null) await _saveAuth(token: token, user: user);
      }
      return data;
    }

    throw Exception(data["message"]?.toString() ?? "Unauthorized");
  }

  /// ✅ Safe JSON decode
  static Map<String, dynamic> _decodeJson(String body) {
    try {
      final decoded = jsonDecode(body);
      if (decoded is Map<String, dynamic>) return decoded;
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
      return <String, dynamic>{};
    } catch (_) {
      return <String, dynamic>{};
    }
  }
}
