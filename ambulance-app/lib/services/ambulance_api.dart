import 'dart:convert';
import 'package:http/http.dart' as http;

class AmbulanceApi {
  static const String baseUrl = "http://192.168.68.138:5000";

  static Future<List<Map<String, dynamic>>> getAmbulances() async {
    final uri = Uri.parse("$baseUrl/api/ambulances");

    try {
      final res = await http.get(
        uri,
        headers: {"Content-Type": "application/json"},
      );

      if (res.statusCode >= 200 && res.statusCode < 300) {
        final data = jsonDecode(res.body);
        return List<Map<String, dynamic>>.from(data['data'] ?? []);
      } else {
        throw Exception('Failed to fetch ambulances: ${res.statusCode}');
      }
    } catch (e) {
      throw Exception('Error fetching ambulances: $e');
    }
  }
}
