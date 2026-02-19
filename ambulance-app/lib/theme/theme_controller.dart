import 'dart:async';

import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class ThemeController extends ChangeNotifier {
  ThemeController._(this._themeMode);

  static const String _prefKey = 'bellor_theme_mode';
  static const String _darkPrefValue = 'dark';
  static const String _lightPrefValue = 'light';

  ThemeMode _themeMode;

  ThemeMode get themeMode => _themeMode;
  bool get isDarkMode => _themeMode == ThemeMode.dark;

  static Future<ThemeController> load() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getString(_prefKey) ?? _lightPrefValue;

    final mode = saved == _darkPrefValue ? ThemeMode.dark : ThemeMode.light;
    return ThemeController._(mode);
  }

  Future<void> toggleTheme() async {
    await setThemeMode(isDarkMode ? ThemeMode.light : ThemeMode.dark);
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    if (_themeMode == mode) {
      return;
    }

    _themeMode = mode;
    notifyListeners();

    final value = mode == ThemeMode.light ? _lightPrefValue : _darkPrefValue;
    unawaited(Future<void>.delayed(Duration.zero, () => _persistTheme(value)));
  }

  Future<void> _persistTheme(String value) async {
    try {
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_prefKey, value);
    } catch (_) {
      // Ignore persistence failures to avoid blocking runtime theme changes.
    }
  }
}
