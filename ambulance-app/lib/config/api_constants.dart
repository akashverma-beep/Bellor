class ApiConstants {
  ApiConstants._();

  /// Base API URL is provided at build time:
  /// flutter run --dart-define=API_BASE_URL=https://api.example.com
  /// Defaults to emulator-friendly localhost.
  static const String baseUrl = String.fromEnvironment(
    "API_BASE_URL",
    // Use LAN IP so physical devices can reach the backend on your network.
    defaultValue: "http://192.168.68.124:5000",
  );

  // Example endpoints
  static const String login = "$baseUrl/api/auth/login";
  static const String register = "$baseUrl/api/auth/register";
  static const String me = "$baseUrl/api/auth/me";
  static const String ambulances = "$baseUrl/api/ambulances";
  static const String drivers = "$baseUrl/api/drivers";
  static const String relativeDashboard = "$baseUrl/api/relative/dashboard";
}
