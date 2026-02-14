import 'package:ambulance_app/localization/language_scope.dart';
import 'package:flutter/material.dart';

class AppText extends StatelessWidget {
  static const double _hindiLineHeight = 1.36;
  static const double _defaultLineHeight = 1.22;
  static final RegExp _devanagariPattern = RegExp(r'[\u0900-\u097F]');
  static const Locale _hindiLocale = Locale('hi', 'IN');
  static const TextHeightBehavior _stableTextHeight = TextHeightBehavior(
    applyHeightToFirstAscent: true,
    applyHeightToLastDescent: true,
    leadingDistribution: TextLeadingDistribution.proportional,
  );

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
    final useHindiTypography = context.isHindi || hasDevanagari;
    final targetLineHeight = useHindiTypography
        ? _hindiLineHeight
        : _defaultLineHeight;

    final normalizedLetterSpacing = useHindiTypography
        ? ((style?.letterSpacing ?? 0) > 0 ? 0.0 : style?.letterSpacing)
        : style?.letterSpacing;

    final resolvedStyle = (style ?? const TextStyle()).copyWith(
      height: style?.height ?? targetLineHeight,
      letterSpacing: normalizedLetterSpacing,
      leadingDistribution:
          style?.leadingDistribution ??
          (useHindiTypography
              ? TextLeadingDistribution.proportional
              : TextLeadingDistribution.even),
    );

    final resolvedStrut =
        strutStyle ??
        StrutStyle.fromTextStyle(
          resolvedStyle,
          height: resolvedStyle.height,
          forceStrutHeight: false,
          leading: useHindiTypography ? 0.15 : 0.0,
        );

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
      textHeightBehavior: textHeightBehavior ?? _stableTextHeight,
      selectionColor: selectionColor,
    );
  }
}
