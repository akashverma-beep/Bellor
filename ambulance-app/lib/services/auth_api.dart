import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

/// ✅ Update this import path based on your project
/// If you have ApiConstants somewhere else, update it.
/// Example:
/// import '../config/api_constants.dart';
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
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "identifier": identifier.trim(),
        "password": password,
      }),
    );

    Map<String, dynamic> data;
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      throw Exception("Invalid server response");
    }

    // ✅ Success flow
    if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
      final token = data["token"]?.toString() ?? "";
      final user = (data["user"] is Map) ? Map<String, dynamic>.from(data["user"]) : {};

      if (token.isEmpty) {
        throw Exception("Token missing from server response");
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_kToken, token);

      // Optional user fields (safe)
      if (user["role"] != null) await prefs.setString(_kRole, user["role"].toString());
      if (user["id"] != null) await prefs.setString(_kUserId, user["id"].toString());
      if (user["name"] != null) await prefs.setString(_kUserName, user["name"].toString());
      if (user["phone"] != null) await prefs.setString(_kUserPhone, user["phone"].toString());

      return data;
    }

    // ❌ Failure flow
    final msg = data["message"]?.toString() ?? "Login failed";
    throw Exception(msg);
  }

  /// ✅ Get saved token
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    final t = prefs.getString(_kToken);
    if (t == null || t.isEmpty) return null;
    return t;
  }

  /// ✅ Get saved role
  static Future<String?> getRole() async {
    final prefs = await SharedPreferences.getInstance();
    final r = prefs.getString(_kRole);
    if (r == null || r.isEmpty) return null;
    return r;
  }

  /// ✅ Logout (clear all saved auth)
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
    if (token == null) {
      throw Exception("Auth token missing. Please login again.");
    }
    return {
      "Content-Type": "application/json",
      "Authorization": "Bearer $token",
    };
  }

  /// ✅ Optional: call /auth/me to validate token
  static Future<Map<String, dynamic>> me() async {
    final uri = Uri.parse(ApiConstants.me);
    final headers = await authHeaders();

    final res = await http.get(uri, headers: headers);

    final data = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
      return data;
    }

    throw Exception(data["message"]?.toString() ?? "Unauthorized");
  }
}
