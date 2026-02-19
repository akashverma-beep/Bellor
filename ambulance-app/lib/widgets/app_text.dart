import 'package:ambulance_app/localization/language_scope.dart';
import 'package:flutter/material.dart';

class AppText extends StatelessWidget {
  static const double _hindiLineHeight = 1.26;
  static const double _defaultLineHeight = 1.22;
  static const double _hindiFontSizeBoost = 1.0;
  static const String _hindiPrimaryFont = 'Hind';
  static const List<String> _hindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];
  static final RegExp _devanagariPattern = RegExp(r'[\u0900-\u097F]');
  static const Locale _hindiLocale = Locale('hi', 'IN');
  static const TextHeightBehavior _hindiTextHeight = TextHeightBehavior(
    applyHeightToFirstAscent: true,
    applyHeightToLastDescent: true,
    leadingDistribution: TextLeadingDistribution.proportional,
  );
  static const TextHeightBehavior _defaultTextHeight = TextHeightBehavior(
    applyHeightToFirstAscent: true,
    applyHeightToLastDescent: true,
    leadingDistribution: TextLeadingDistribution.even,
  );

  static Color? _solidTextColor(Color? color) {
    if (color == null || color.a >= 0.999) {
      return color;
    }
    return color.withValues(alpha: 1.0);
  }

  const AppText(
    this.data, {
    super.key,
    this.style,
    this.strutStyle,
    this.textAlign,
    this.textDirection,
    this.locale,
    this.softWrap,
    this.overflow,
    this.textScaler,
    this.maxLines,
    this.semanticsLabel,
    this.textWidthBasis,
    this.textHeightBehavior,
    this.selectionColor,
  });

  final String data;
  final TextStyle? style;
  final StrutStyle? strutStyle;
  final TextAlign? textAlign;
  final TextDirection? textDirection;
  final Locale? locale;
  final bool? softWrap;
  final TextOverflow? overflow;
  final TextScaler? textScaler;
  final int? maxLines;
  final String? semanticsLabel;
  final TextWidthBasis? textWidthBasis;
  final TextHeightBehavior? textHeightBehavior;
  final Color? selectionColor;

  @override
  Widget build(BuildContext context) {
    final translatedData = context.tr(data);
    final translatedSemantics = semanticsLabel == null
        ? null
        : context.tr(semanticsLabel!);
    final hasDevanagari = _devanagariPattern.hasMatch(translatedData);
    // Apply Hindi typography only for Devanagari text to keep embedded
    // English words visually stable when app locale is Hindi.
    final useHindiTypography = hasDevanagari;
    final targetLineHeight = useHindiTypography
        ? _hindiLineHeight
        : _defaultLineHeight;
    final inheritedStyle = DefaultTextStyle.of(context).style;
    final effectiveStyle = inheritedStyle.merge(style);
    final effectiveLineHeight = effectiveStyle.height;
    final hindiFontFamilyOverride = useHindiTypography
        ? effectiveStyle.fontFamily
        : null;
    final hindiFallbackOverride = useHindiTypography
        ? effectiveStyle.fontFamilyFallback
        : null;

    final normalizedLetterSpacing = useHindiTypography
        ? 0.0
        : effectiveStyle.letterSpacing;
    final normalizedColor = useHindiTypography
        ? _solidTextColor(effectiveStyle.color)
        : effectiveStyle.color;
    final normalizedFontSize = effectiveStyle.fontSize == null
        ? null
        : effectiveStyle.fontSize! *
              (useHindiTypography ? _hindiFontSizeBoost : 1.0);

    final normalizedHeight = useHindiTypography
        ? ((effectiveLineHeight == null ||
                  effectiveLineHeight < targetLineHeight)
              ? targetLineHeight
              : effectiveLineHeight)
        : (effectiveLineHeight ?? targetLineHeight);

    final resolvedStyle = effectiveStyle.copyWith(
      fontFamily: useHindiTypography
          ? (hindiFontFamilyOverride ?? _hindiPrimaryFont)
          : effectiveStyle.fontFamily,
      fontFamilyFallback: useHindiTypography
          ? (hindiFallbackOverride ?? _hindiFontFallbacks)
          : effectiveStyle.fontFamilyFallback,
      color: normalizedColor,
      fontSize: normalizedFontSize,
      fontWeight: effectiveStyle.fontWeight,
      height: normalizedHeight,
      letterSpacing: normalizedLetterSpacing,
      leadingDistribution:
          effectiveStyle.leadingDistribution ??
          (useHindiTypography
              ? TextLeadingDistribution.proportional
              : TextLeadingDistribution.even),
    );

    final resolvedStrut =
        strutStyle ??
        (useHindiTypography
            ? StrutStyle(
                fontFamily: resolvedStyle.fontFamily ?? _hindiPrimaryFont,
                fontFamilyFallback:
                    resolvedStyle.fontFamilyFallback ?? _hindiFontFallbacks,
                fontSize: resolvedStyle.fontSize,
                height: resolvedStyle.height,
                forceStrutHeight: false,
                leading: 0.0,
              )
            : StrutStyle.fromTextStyle(
                resolvedStyle,
                height: resolvedStyle.height,
                forceStrutHeight: false,
                leading: 0.0,
              ));

    return Text(
      translatedData,
      style: resolvedStyle,
      strutStyle: resolvedStrut,
      textAlign: textAlign,
      textDirection: textDirection,
      locale: locale ?? (useHindiTypography ? _hindiLocale : null),
      softWrap: softWrap,
      overflow: overflow,
      textScaler: textScaler,
      maxLines: maxLines,
      semanticsLabel: translatedSemantics,
      textWidthBasis: textWidthBasis,
      textHeightBehavior:
          textHeightBehavior ??
          (useHindiTypography ? _hindiTextHeight : _defaultTextHeight),
      selectionColor: selectionColor,
    );
  }
}
