import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/screens/splash_screen.dart';
import 'package:ambulance_app/theme/theme_controller.dart';
import 'package:ambulance_app/theme/theme_scope.dart';
import 'package:ambulance_app/l10n/app_localizations.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:google_maps_flutter_android/google_maps_flutter_android.dart';
import 'package:google_maps_flutter_platform_interface/google_maps_flutter_platform_interface.dart';

import 'package:flutter/services.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Enable edge-to-edge rendering globally so all screens can
  // draw behind system bars and manage insets themselves.
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    systemNavigationBarColor: Colors.transparent,
    systemNavigationBarDividerColor: Colors.transparent,
  ));

  if (!kIsWeb) {
    final maps = GoogleMapsFlutterPlatform.instance;
    if (maps is GoogleMapsFlutterAndroid) {
      // Hybrid composition reduces buffer pressure on many Android devices.
      maps.useAndroidViewSurface = true;
    }
  }
  final languageController = await LanguageController.load();
  final themeController = await ThemeController.load();
  runApp(
    BellorApp(
      languageController: languageController,
      themeController: themeController,
    ),
  );
}

class BellorApp extends StatelessWidget {
  BellorApp({
    super.key,
    required this.languageController,
    required this.themeController,
  });

  static const String _appPrimaryFont = 'Hind';
  static const List<String> _appFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  final LanguageController languageController;
  final ThemeController themeController;
  late final ThemeData _lightTheme = _buildTheme(Brightness.light);
  late final ThemeData _darkTheme = _buildTheme(Brightness.dark);

  Color? _solidTextColor(Color? color, {required bool isHindi}) {
    if (!isHindi || color == null || color.a >= 0.999) {
      return color;
    }
    return color.withValues(alpha: 1.0);
  }

  TextStyle? _normalizeTextStyle(
    TextStyle? style,
    double lineHeight, {
    required bool isHindi,
  }) {
    if (style == null) {
      return null;
    }

    final normalizedLetterSpacing = isHindi ? 0.0 : style.letterSpacing;
    final normalizedHeight = isHindi
        ? ((style.height == null || style.height! < lineHeight)
              ? lineHeight
              : style.height)
        : (style.height ?? lineHeight);
    final normalizedColor = _solidTextColor(style.color, isHindi: isHindi);

    return style.copyWith(
      fontFamily: isHindi ? _appPrimaryFont : style.fontFamily,
      fontFamilyFallback: isHindi
          ? _appFontFallbacks
          : style.fontFamilyFallback,
      color: normalizedColor,
      height: normalizedHeight,
      letterSpacing: normalizedLetterSpacing,
      leadingDistribution:
          style.leadingDistribution ??
          (isHindi
              ? TextLeadingDistribution.proportional
              : TextLeadingDistribution.even),
    );
  }

  TextTheme _applyLineHeight(
    TextTheme theme,
    double lineHeight, {
    required bool isHindi,
  }) {
    return theme.copyWith(
      displayLarge: _normalizeTextStyle(
        theme.displayLarge,
        lineHeight,
        isHindi: isHindi,
      ),
      displayMedium: _normalizeTextStyle(
        theme.displayMedium,
        lineHeight,
        isHindi: isHindi,
      ),
      displaySmall: _normalizeTextStyle(
        theme.displaySmall,
        lineHeight,
        isHindi: isHindi,
      ),
      headlineLarge: _normalizeTextStyle(
        theme.headlineLarge,
        lineHeight,
        isHindi: isHindi,
      ),
      headlineMedium: _normalizeTextStyle(
        theme.headlineMedium,
        lineHeight,
        isHindi: isHindi,
      ),
      headlineSmall: _normalizeTextStyle(
        theme.headlineSmall,
        lineHeight,
        isHindi: isHindi,
      ),
      titleLarge: _normalizeTextStyle(
        theme.titleLarge,
        lineHeight,
        isHindi: isHindi,
      ),
      titleMedium: _normalizeTextStyle(
        theme.titleMedium,
        lineHeight,
        isHindi: isHindi,
      ),
      titleSmall: _normalizeTextStyle(
        theme.titleSmall,
        lineHeight,
        isHindi: isHindi,
      ),
      bodyLarge: _normalizeTextStyle(
        theme.bodyLarge,
        lineHeight,
        isHindi: isHindi,
      ),
      bodyMedium: _normalizeTextStyle(
        theme.bodyMedium,
        lineHeight,
        isHindi: isHindi,
      ),
      bodySmall: _normalizeTextStyle(
        theme.bodySmall,
        lineHeight,
        isHindi: isHindi,
      ),
      labelLarge: _normalizeTextStyle(
        theme.labelLarge,
        lineHeight,
        isHindi: isHindi,
      ),
      labelMedium: _normalizeTextStyle(
        theme.labelMedium,
        lineHeight,
        isHindi: isHindi,
      ),
      labelSmall: _normalizeTextStyle(
        theme.labelSmall,
        lineHeight,
        isHindi: isHindi,
      ),
    );
  }

  ThemeData _buildTheme(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    const lineHeight = 1.2;

    final base = ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF0066CC),
        brightness: brightness,
      ),
      useMaterial3: true,
      fontFamily: _appPrimaryFont,
    );

    final localizedTextTheme = _applyLineHeight(
      base.textTheme.apply(
        fontFamily: _appPrimaryFont,
        fontFamilyFallback: _appFontFallbacks,
      ),
      lineHeight,
      isHindi: false,
    );
    final localizedPrimaryTextTheme = _applyLineHeight(
      base.primaryTextTheme.apply(
        fontFamily: _appPrimaryFont,
        fontFamilyFallback: _appFontFallbacks,
      ),
      lineHeight,
      isHindi: false,
    );

    final stableTextStyle = TextStyle(
      height: lineHeight,
      leadingDistribution: TextLeadingDistribution.even,
    );

    return base.copyWith(
      textTheme: localizedTextTheme,
      primaryTextTheme: localizedPrimaryTextTheme,
      scaffoldBackgroundColor: isDark
          ? const Color(0xFF0A192F)
          : const Color(0xFFF2F7FF),
      cardColor: isDark ? const Color(0xFF112240) : Colors.white,
      inputDecorationTheme: base.inputDecorationTheme.copyWith(
        hintStyle: _normalizeTextStyle(
          base.inputDecorationTheme.hintStyle ??
              TextStyle(
                color: isDark
                    ? const Color(0xFFE3E8F0)
                    : const Color(0xFF5F7690),
              ),
          lineHeight,
          isHindi: false,
        ),
        labelStyle: _normalizeTextStyle(
          base.inputDecorationTheme.labelStyle ??
              TextStyle(
                color: isDark
                    ? const Color(0xFFE3E8F0)
                    : const Color(0xFF34495E),
              ),
          lineHeight,
          isHindi: false,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(textStyle: stableTextStyle),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(textStyle: stableTextStyle),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(textStyle: stableTextStyle),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ThemeScope(
      controller: themeController,
      child: LanguageScope(
        controller: languageController,
        child: AnimatedBuilder(
          animation: Listenable.merge([languageController, themeController]),
          builder: (context, _) {
            return MaterialApp(
              title: 'Bellor Emergency System',
              theme: _lightTheme,
              darkTheme: _darkTheme,
              themeMode: themeController.themeMode,
              themeAnimationDuration: const Duration(milliseconds: 220),
              themeAnimationCurve: Curves.easeOutCubic,
              locale: languageController.locale,
              supportedLocales: AppLocalizations.supportedLocales,
              localizationsDelegates: const [
                AppLocalizations.delegate,
                GlobalMaterialLocalizations.delegate,
                GlobalWidgetsLocalizations.delegate,
                GlobalCupertinoLocalizations.delegate,
              ],
              debugShowCheckedModeBanner: false,
              builder: (context, child) {
                // Clamp the system text scale factor so the app
                // stays usable across all font-size / display-size
                // settings (Small 0.85x … Very High 1.5x+).
                // We allow a narrow range (0.85 – 1.12) to keep
                // layouts stable while still slightly respecting
                // the user's accessibility preference.
                final mediaQuery = MediaQuery.of(context);
                final clampedScaler = mediaQuery.textScaler.clamp(
                  minScaleFactor: 0.85,
                  maxScaleFactor: 1.12,
                );
                return MediaQuery(
                  data: mediaQuery.copyWith(textScaler: clampedScaler),
                  child: child!,
                );
              },
              home: const SplashScreen(),
            );
          },
        ),
      ),
    );
  }
}
