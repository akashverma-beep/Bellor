import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Home screen smoke test', (WidgetTester tester) async {
    final controller = LanguageController.withLocale(const Locale('en'));

    await tester.pumpWidget(BellorApp(languageController: controller));

    expect(find.text('BELLOR'), findsOneWidget);
  });
}
