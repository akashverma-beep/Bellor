import 'dart:convert';
import 'package:ambulance_app/services/auth_api.dart';
import 'package:http/http.dart' as http;
import '../config/api_constants.dart';

class AmbulanceApi {
  static Future<List<Map<String, dynamic>>> getAmbulances({
    bool onlyAvailable = true,
    String? emergencyLevel,
  }) async {
    final normalizedEmergencyLevel = emergencyLevel?.trim().toUpperCase();
    final queryParameters = <String, String>{};

    if (onlyAvailable) queryParameters["onlyAvailable"] = "true";
    if (normalizedEmergencyLevel != null &&
        normalizedEmergencyLevel.isNotEmpty) {
      queryParameters["emergencyLevel"] = normalizedEmergencyLevel;
    }

    final uri = Uri.parse(ApiConstants.ambulances).replace(
      queryParameters: queryParameters.isEmpty ? null : queryParameters,
    );
    final headers = await AuthApi.authHeaders();

    final res = await http.get(uri, headers: headers);
    final data = jsonDecode(res.body);

    if (res.statusCode >= 200 && res.statusCode < 300) {
      return List<Map<String, dynamic>>.from(data['data'] ?? []);
    }

    throw Exception(data["message"] ?? "Failed to fetch ambulances");
  }
}
