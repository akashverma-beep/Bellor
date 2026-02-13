import 'package:ambulance_app/localization/app_localizer.dart';
import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/l10n/app_localizations.dart';
import 'package:flutter/widgets.dart';

class LanguageScope extends InheritedNotifier<LanguageController> {
  const LanguageScope({
    super.key,
    required LanguageController controller,
    required super.child,
  }) : super(notifier: controller);

  static LanguageController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<LanguageScope>();
    assert(scope != null, 'LanguageScope is missing in the widget tree.');
    return scope!.notifier!;
  }
}

extension LanguageContextX on BuildContext {
  LanguageController get language => LanguageScope.of(this);

  bool get isHindi => language.isHindi;

  String tr(String value) {
    final l10n = AppLocalizations.of(this);
    if (l10n == null) {
      return value;
    }
    return AppLocalizer.translate(value, isHindi: isHindi, l10n: l10n);
  }
}
