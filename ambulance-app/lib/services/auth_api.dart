import 'dart:convert';
import 'package:http/http.dart' as http;

class AuthApi {
  static const String baseUrl = "http://192.168.68.138:5000";

  static Future<Map<String, dynamic>> login({
    required String identifier, // phone OR email
    required String password,
  }) async {
    final uri = Uri.parse("$baseUrl/api/auth/login");

    final res = await http.post(
      uri,
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({
        "identifier": identifier, // ✅ backend supports identifier (email/phone)
        "password": password,
      }),
    );

    Map<String, dynamic> data = {};
    try {
      data = jsonDecode(res.body);
    } catch (_) {
      // non-json response
    }

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return data; // {success, token, user}
    }

    return {
      "success": false,
      "message": data["message"] ?? "Login failed",
    };
  }
}
