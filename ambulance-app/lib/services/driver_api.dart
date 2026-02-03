import 'dart:convert';
import 'package:http/http.dart' as http;
import '../../config/api_constants.dart';

class DriverApi {
  static Future<List<Map<String, dynamic>>> getDrivers(String token) async {
    final uri = Uri.parse(ApiConstants.drivers);

    final res = await http.get(
      uri,
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer $token",
      },
    );

    final data = jsonDecode(res.body);

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return List<Map<String, dynamic>>.from(data['data'] ?? []);
    }

    throw Exception(data["message"] ?? "Failed to fetch drivers");
  }
}