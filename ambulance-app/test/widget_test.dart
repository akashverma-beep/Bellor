import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/main.dart';
import 'package:ambulance_app/theme/theme_controller.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  testWidgets('Home screen smoke test', (WidgetTester tester) async {
    final controller = LanguageController.withLocale(const Locale('en'));
    SharedPreferences.setMockInitialValues(<String, Object>{});
    final themeController = await ThemeController.load();

    await tester.pumpWidget(
      BellorApp(
        languageController: controller,
        themeController: themeController,
      ),
    );
    await tester.pump(const Duration(seconds: 2));

    expect(find.text('BELLOR'), findsOneWidget);
  });
}
