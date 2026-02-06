import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_constants.dart';
import 'auth_api.dart';

class TripApi {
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
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/trips");
    final headers = await AuthApi.authHeaders();
    headers["Content-Type"] = "application/json";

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

    Map<String, dynamic> data = {};
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      throw Exception('Trip create failed: unexpected server response (${res.statusCode})');
    }

    if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
      return data;
    }
    throw Exception(data["message"] ?? "Trip create failed");
  }

  /// ✅ When hospital is coming from Google/OSM list (place), backend must convert it into DB Hospital
  /// Expected backend: POST /api/places/resolve  -> { success:true, hospitalId:"uuid" }
  static Future<String> resolveHospitalIdFromPlace({
    required Map<String, dynamic> place,
  }) async {
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/places/resolve");
    final headers = await AuthApi.authHeaders();
    headers["Content-Type"] = "application/json";

    final body = {
      "placeId": place["placeId"],
      "name": place["name"],
      "address": place["address"],
      "lat": place["lat"],
      "lng": place["lng"],
      if (place["phone"] != null) "phone": place["phone"],
      if (place["rating"] != null) "rating": place["rating"],
      if (place["source"] != null) "source": place["source"],
    };

    final res = await http.post(uri, headers: headers, body: jsonEncode(body));

    Map<String, dynamic> data = {};
    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      throw Exception('Resolve hospital failed: unexpected server response (${res.statusCode})');
    }

    if (res.statusCode >= 200 && res.statusCode < 300 && data["success"] == true) {
      final id = data["hospitalId"] ?? data["id"];
      if (id == null) throw Exception("Resolve hospital failed: missing hospitalId");
      return id.toString();
    }

    throw Exception(data["message"] ?? "Resolve hospital failed");
  }
}
