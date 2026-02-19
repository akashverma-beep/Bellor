import 'package:ambulance_app/theme/theme_controller.dart';
import 'package:flutter/widgets.dart';

class ThemeScope extends InheritedNotifier<ThemeController> {
  const ThemeScope({
    super.key,
    required ThemeController controller,
    required super.child,
  }) : super(notifier: controller);

  static ThemeController of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<ThemeScope>();
    assert(scope != null, 'ThemeScope is missing in the widget tree.');
    return scope!.notifier!;
  }
}

extension ThemeContextX on BuildContext {
  ThemeController get appTheme => ThemeScope.of(this);
  bool get isDarkMode => appTheme.isDarkMode;
}
