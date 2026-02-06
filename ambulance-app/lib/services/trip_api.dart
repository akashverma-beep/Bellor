import 'dart:convert';
import 'package:http/http.dart' as http;

import '../config/api_constants.dart';
import 'auth_api.dart';

class TripApi {
  static Uri _uri(String path) => Uri.parse("${ApiConstants.baseUrl}$path");

  static Future<Map<String, String>> _headers() async {
    final h = await AuthApi.authHeaders();
    h["Content-Type"] = "application/json";
    return h;
  }

  /// ✅ Create trip (REGISTER)
  /// Backend: POST /api/trips
  static Future<Map<String, dynamic>> createTrip({
    required String emergencyLevel, // "RED" or "GREEN"
    required String ambulanceId,
    required String driverId,
    String? selectedHospitalId, // only for GREEN
    required Map<String, dynamic> patient,
    required String relativePhone,
    required double lat,
    required double lng,
  }) async {
    final uri = _uri("/api/trips");
    final headers = await _headers();

    final body = {
      "emergencyLevel": emergencyLevel,
      "ambulanceId": ambulanceId,
      "driverId": driverId,
      if (selectedHospitalId != null) "selectedHospitalId": selectedHospitalId,
      "patient": patient,
      "relativePhone": relativePhone,
      "currentLocation": {"lat": lat, "lng": lng},
    };

    final res = await http.post(uri, headers: headers, body: jsonEncode(body));
    final data = _decodeJson(res);

    if (_isOk(res) && data["success"] == true) return data;
    throw Exception(data["message"] ?? "Trip create failed");
  }

  /// ✅ Update trip status
  /// Backend: PATCH /api/trips/:id/status
  /// Allowed: PATIENT_ONBOARD, ON_WAY, REACHED_HOSPITAL, PATIENT_ADMITTED
  static Future<Map<String, dynamic>> updateTripStatus({
    required String tripId,
    required String status,
  }) async {
    final uri = _uri("/api/trips/$tripId/status");
    final headers = await _headers();

    final res = await http.patch(
      uri,
      headers: headers,
      body: jsonEncode({"status": status}),
    );

    final data = _decodeJson(res);
    if (_isOk(res) && data["success"] == true) return data;

    throw Exception(data["message"] ?? "Status update failed");
  }

  /// ✅ Push GPS
  /// Backend: POST /api/trips/:id/gps
  static Future<void> pushGps({
    required String tripId,
    required double lat,
    required double lng,
  }) async {
    final uri = _uri("/api/trips/$tripId/gps");
    final headers = await _headers();

    final res = await http.post(
      uri,
      headers: headers,
      body: jsonEncode({"lat": lat, "lng": lng}),
    );

    if (!_isOk(res)) {
      // try decode for message
      try {
        final data = _decodeJson(res);
        throw Exception(data["message"] ?? "GPS push failed");
      } catch (_) {
        throw Exception("GPS push failed (${res.statusCode}): ${res.body}");
      }
    }
  }

  /// ✅ Complete trip (Free ambulance & driver)
  /// Backend: POST /api/trips/:id/complete
  static Future<void> completeTrip({required String tripId}) async {
    final uri = _uri("/api/trips/$tripId/complete");
    final headers = await _headers();

    final res = await http.post(uri, headers: headers);
    final data = _decodeJson(res);

    if (_isOk(res) && data["success"] == true) return;
    throw Exception(data["message"] ?? "Complete trip failed");
  }

  // ----------------- helpers -----------------

  static bool _isOk(http.Response r) => r.statusCode >= 200 && r.statusCode < 300;

  static Map<String, dynamic> _decodeJson(http.Response r) {
    try {
      final decoded = jsonDecode(r.body);
      if (decoded is Map<String, dynamic>) return decoded;
      return {"success": false, "message": "Unexpected response"};
    } catch (_) {
      return {
        "success": false,
        "message": "Non-JSON response (${r.statusCode})",
        "raw": r.body,
      };
    }
  }
}
