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
  static Future<Map<String, dynamic>> login({
    required String identifier,
    required String password,
  }) async {
    final uri = Uri.parse(ApiConstants.login);

    try {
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
    } catch (e) {
      rethrow;
    }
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

  /// ✅ Get saved user ID
  static Future<String?> getUserId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kUserId);
  }

  /// ✅ Get saved user name
  static Future<String?> getUserName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kUserName);
  }

  /// ✅ Get saved user phone
  static Future<String?> getUserPhone() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_kUserPhone);
  }

  /// ✅ Get all saved user data
  static Future<Map<String, String?>> getUserData() async {
    final prefs = await SharedPreferences.getInstance();
    return {
      "token": prefs.getString(_kToken),
      "role": prefs.getString(_kRole),
      "userId": prefs.getString(_kUserId),
      "userName": prefs.getString(_kUserName),
      "userPhone": prefs.getString(_kUserPhone),
    };
  }

  /// ✅ Check if user is logged in
  static Future<bool> isLoggedIn() async {
    final token = await getToken();
    return token != null && token.isNotEmpty;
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

  /// ✅ Get current user profile from /auth/me endpoint
  static Future<Map<String, dynamic>> me() async {
    final token = await getToken();
    if (token == null) throw Exception("No token found");

    // Check if ApiConstants.me exists, otherwise construct manually
    String meEndpoint;
    if (ApiConstants.me.isNotEmpty) {
      meEndpoint = ApiConstants.me;
    } else {
      meEndpoint = "${ApiConstants.baseUrl}/auth/me";
    }

    final uri = Uri.parse(meEndpoint);

    try {
      final res = await http.get(
        uri,
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
      );

      final data = jsonDecode(res.body) as Map<String, dynamic>;

      if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
        // Return "data" field if exists, otherwise return full response
        if (data.containsKey("data")) {
          return Map<String, dynamic>.from(data["data"]);
        }
        return data;
      } else {
        final msg = data["message"]?.toString() ?? "Failed to fetch user data";
        throw Exception(msg);
      }
    } catch (e) {
      rethrow;
    }
  }

  /// ✅ Validate token and refresh user data if needed
  static Future<bool> validateToken() async {
    try {
      await me();
      return true;
    } catch (e) {
      return false;
    }
  }

  /// ✅ Update local user data
  static Future<void> updateLocalUserData(Map<String, dynamic> userData) async {
    final prefs = await SharedPreferences.getInstance();

    if (userData["role"] != null) await prefs.setString(_kRole, userData["role"].toString());
    if (userData["id"] != null) await prefs.setString(_kUserId, userData["id"].toString());
    if (userData["name"] != null) await prefs.setString(_kUserName, userData["name"].toString());
    if (userData["phone"] != null) await prefs.setString(_kUserPhone, userData["phone"].toString());
  }

  /// ✅ Clear specific auth data (optional)
  static Future<void> clearAuthData() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_kToken);
  }

  /// ✅ Check user role
  static Future<bool> isAdmin() async {
    final role = await getRole();
    return role == "admin" || role == "Admin";
  }

  /// ✅ Check if user has specific role
  static Future<bool> hasRole(String requiredRole) async {
    final role = await getRole();
    return role?.toLowerCase() == requiredRole.toLowerCase();
  }
}