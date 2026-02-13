import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

class LanguageController extends ChangeNotifier {
  LanguageController._(this._locale);

  LanguageController.withLocale(Locale locale) : _locale = locale;

  static const String _prefKey = 'bellor_language_code';

  Locale _locale;

  Locale get locale => _locale;
  bool get isHindi => _locale.languageCode == 'hi';

  static Future<LanguageController> load() async {
    final prefs = await SharedPreferences.getInstance();
    final savedCode = prefs.getString(_prefKey) ?? 'en';

    final locale = savedCode == 'hi' ? const Locale('hi') : const Locale('en');
    return LanguageController._(locale);
  }

  Future<void> toggleLanguage() async {
    await setLanguage(isHindi ? const Locale('en') : const Locale('hi'));
  }

  Future<void> setLanguage(Locale locale) async {
    if (_locale.languageCode == locale.languageCode) {
      return;
    }

    _locale = locale;
    notifyListeners();

    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefKey, locale.languageCode);
  }
}
