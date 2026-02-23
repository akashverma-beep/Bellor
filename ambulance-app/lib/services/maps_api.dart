// lib/services/maps_api.dart
import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_constants.dart';
import 'auth_api.dart';

class MapsApi {
  static Future<Map<String, dynamic>> getRoute({
    required double originLat,
    required double originLng,
    required double destLat,
    required double destLng,
  }) async {
    final uri = Uri.parse(
      "${ApiConstants.baseUrl}/api/maps/route"
      "?origin=$originLat,$originLng"
      "&destination=$destLat,$destLng"
      "&mode=driving",
    );

    final headers = await AuthApi.authHeaders();
    final res = await http.get(uri, headers: headers);

    final data = jsonDecode(res.body);
    if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
      return data;
    }
    throw Exception(data["message"] ?? "Route fetch failed");
  }
}