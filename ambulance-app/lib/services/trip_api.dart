import 'dart:convert';
import 'package:http/http.dart' as http;
import '../config/api_constants.dart';
import 'auth_api.dart';

class TripApi {
  static Future<Map<String, dynamic>> createTrip({
    required String emergencyLevel, // "RED" or "GREEN"
    required String ambulanceId,
    required String driverId,

    String? selectedHospitalId, // ✅ only UUID
    Map<String, dynamic>?
    selectedHospital, // ✅ {placeId,name,address,lat,lng,rating,userRatingCount,source}

    required Map<String, dynamic> patient,
    required String relativePhone,
    required double lat,
    required double lng,
  }) async {
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/trips");
    final headers = await AuthApi.authHeaders();
    headers["Content-Type"] = "application/json";
    final normalizedEmergencyLevel = emergencyLevel.trim().toUpperCase();

    final body = {
      "emergencyLevel": normalizedEmergencyLevel,
      "ambulanceId": ambulanceId,
      "driverId": driverId,

      if (selectedHospitalId != null) "selectedHospitalId": selectedHospitalId,
      if (selectedHospital != null) "selectedHospital": selectedHospital,

      "patient": patient,
      "relativePhone": relativePhone,
      "currentLocation": {"lat": lat, "lng": lng},
    };

    final res = await http.post(uri, headers: headers, body: jsonEncode(body));

    Map<String, dynamic> data = {};

    try {
      data = jsonDecode(res.body) as Map<String, dynamic>;
    } catch (_) {
      throw Exception(
        'Trip create failed: unexpected server response (${res.statusCode})',
      );
    }

    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      return data;
    }
    throw Exception(data["message"] ?? "Trip create failed");
  }

  static Future<Map<String, dynamic>> getTripById(String id) async {
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/trips/$id");
    final headers = await AuthApi.authHeaders();
    final res = await http.get(uri, headers: headers);

    final data = jsonDecode(res.body);
    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      return data;
    }
    throw Exception(data["message"] ?? "Trip fetch failed");
  }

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
      throw Exception(
        'Resolve hospital failed: unexpected server response (${res.statusCode})',
      );
    }

    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      final id = data["hospitalId"] ?? data["id"];
      if (id == null) {
        throw Exception("Resolve hospital failed: missing hospitalId");
      }
      return id.toString();
    }

    throw Exception(data["message"] ?? "Resolve hospital failed");
  }

  static Future<void> pushGps({
    required String tripId,
    required double lat,
    required double lng,
  }) async {
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/trips/$tripId/gps");
    final headers = await AuthApi.authHeaders();
    headers["Content-Type"] = "application/json";

    final res = await http.post(
      uri,
      headers: headers,
      body: jsonEncode({"lat": lat, "lng": lng}),
    );

    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception("GPS push failed: ${res.body}");
    }
  }

  static Future<Map<String, dynamic>> getSharePayload(String tripId) async {
    final uri = Uri.parse(
      "${ApiConstants.baseUrl}/api/trips/$tripId/share-payload",
    );
    final headers = await AuthApi.authHeaders();
    final res = await http.get(uri, headers: headers);

    final data = jsonDecode(res.body);
    if (res.statusCode >= 200 &&
        res.statusCode < 300 &&
        data["success"] == true) {
      return data as Map<String, dynamic>;
    }
    throw Exception(data["message"] ?? "Share payload failed");
  }
}
