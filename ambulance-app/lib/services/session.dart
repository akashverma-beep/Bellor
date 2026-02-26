import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class Session {
  static const _tokenKey = "token";
  static const _userKey = "user_json";
  static const _secure = FlutterSecureStorage();

  static Future<void> save(String token, String userJson) async {
    await _secure.write(key: _tokenKey, value: token);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_userKey, userJson);
  }

  static Future<void> clear() async {
    await _secure.delete(key: _tokenKey);
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_userKey);
  }

  static Future<String?> token() async {
    return await _secure.read(key: _tokenKey);
  }
}
