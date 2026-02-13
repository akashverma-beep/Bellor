import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_constants.dart';

class RelativeApi {
  static Future<Map<String, dynamic>> getDashboard(String token) async {
    final uri = Uri.parse(ApiConstants.relativeDashboard);

    try {
      final res = await http.get(
        uri,
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
      );

      final data = jsonDecode(res.body);

      if (res.statusCode >= 200 &&
          res.statusCode < 300 &&
          data["success"] == true) {
        return Map<String, dynamic>.from(data["data"] ?? {});
      } else {
        throw Exception(
          data["message"] ?? "Failed to fetch relative dashboard",
        );
      }
    } catch (e) {
      rethrow;
    }
  }
}
