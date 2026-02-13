class ApiConstants {
  ApiConstants._(); 

  static const String baseUrl = "http://192.168.68.117:5000";
  // static const String baseUrl = "http://10.249.18.72:5000";

  // Example endpoints
  static const String login = "$baseUrl/api/auth/login";
  static const String register = "$baseUrl/api/auth/register";
  static const String me = "$baseUrl/api/auth/me";
  static const String ambulances = "$baseUrl/api/ambulances";
  static const String drivers = "$baseUrl/api/drivers";
  static const String relativeDashboard = "$baseUrl/api/relative/dashboard";
}
