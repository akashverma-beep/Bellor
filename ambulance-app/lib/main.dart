import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/screens/home_screen.dart';
import 'package:ambulance_app/l10n/app_localizations.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final languageController = await LanguageController.load();
  runApp(BellorApp(languageController: languageController));
}

class BellorApp extends StatelessWidget {
  const BellorApp({super.key, required this.languageController});

  static const String _hindiPrimaryFont = 'Noto Sans Devanagari';
  static const List<String> _hindiFallbackFonts = <String>[
    'Noto Sans Devanagari',
    'Hind',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  final LanguageController languageController;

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
      fontFamily: isHindi ? _hindiPrimaryFont : style.fontFamily,
      fontFamilyFallback: isHindi
          ? _hindiFallbackFonts
          : style.fontFamilyFallback,
      color: normalizedColor,
      height: normalizedHeight,
      letterSpacing: normalizedLetterSpacing,
      wordSpacing: isHindi ? 0.0 : style.wordSpacing,  // वर्ड स्पेसिंग भी 0
      leadingDistribution: TextLeadingDistribution.proportional,  // हमेशा proportional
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

  ThemeData _buildTheme({required bool isHindi}) {
<<<<<<< HEAD
    // Hind फॉन्ट का इस्तेमाल करें
    const hindiPrimaryFont = 'Hind';  // CHANGED TO HIND
    const englishPrimaryFont = 'Inter';

    // लाइन हाइट और बढ़ाएं
    final lineHeight = isHindi ? 1.6 : 1.2;  // INCREASED TO 1.6
=======
    const englishPrimaryFont = 'Roboto';
    final primaryFont = isHindi ? _hindiPrimaryFont : englishPrimaryFont;
        seedColor: const Color(0xFF0066CC),
        brightness: Brightness.dark,
      ),
      useMaterial3: true,
      fontFamily: primaryFont,
    );
<<<<<<< HEAD
    // फॉलबैक फॉन्ट्स अपडेट करें
    const hindiFallbackFonts = <String>[
      'Hind',  // Hind पहले
      'Nirmala UI',
      'Mangal',
      'Kohinoor Devanagari',
      'Lohit Devanagari',
      'Noto Sans Devanagari',
      'sans-serif',
    ];

=======
>>>>>>> 3b8c94bae5ea5c7a9ee5b7fcf5d7f535b4b3e2b5
    final localizedTextTheme = _applyLineHeight(
      base.textTheme.apply(
        fontFamily: primaryFont,
        fontFamilyFallback: primaryFontFallbacks,
      ),
    final stableTextStyle = TextStyle(
      height: lineHeight,
<<<<<<< HEAD
      letterSpacing: 0.0,  // हमेशा 0
      wordSpacing: 0.0,     // वर्ड स्पेसिंग भी 0
      leadingDistribution: TextLeadingDistribution.proportional,
=======
      leadingDistribution: isHindi
          ? TextLeadingDistribution.proportional
          : TextLeadingDistribution.even,
      letterSpacing: isHindi ? 0.0 : null,
>>>>>>> 3b8c94bae5ea5c7a9ee5b7fcf5d7f535b4b3e2b5
    );

    return base.copyWith(
      textTheme: localizedTextTheme,
      primaryTextTheme: localizedPrimaryTextTheme,
      inputDecorationTheme: base.inputDecorationTheme.copyWith(
        hintStyle: _normalizeTextStyle(
          base.inputDecorationTheme.hintStyle ??
              const TextStyle(color: Color(0xFFE3E8F0)),
          lineHeight,
          isHindi: isHindi,
        ),
        labelStyle: _normalizeTextStyle(
          base.inputDecorationTheme.labelStyle ?? const TextStyle(),
          lineHeight,
          isHindi: isHindi,
        ),
      ),
      textButtonTheme: TextButtonThemeData(
        style: TextButton.styleFrom(textStyle: stableTextStyle),
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(textStyle: stableTextStyle),
  }

  @override
  Widget build(BuildContext context) {
      controller: languageController,
      child: AnimatedBuilder(
        animation: languageController,
        builder: (context, _) {
          final isHindi = languageController.isHindi;
          return MaterialApp(
            title: 'BELLOR Emergency System',
            theme: _buildTheme(isHindi: isHindi),
            locale: languageController.locale,
            supportedLocales: AppLocalizations.supportedLocales,
            localizationsDelegates: const [
              AppLocalizations.delegate,
              GlobalMaterialLocalizations.delegate,
              GlobalWidgetsLocalizations.delegate,
              GlobalCupertinoLocalizations.delegate,
            ],
            debugShowCheckedModeBanner: false,
            home: const HomeScreen(),
          );
        },
      ),
    );
  }
}
