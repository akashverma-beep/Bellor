import 'dart:math';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/screens/ambulance_selection_screen.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/utils/role_formatter.dart';

class TripCompletionScreen extends StatefulWidget {
  final String emergencyType;
  final Map<String, dynamic> condition;
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;
  final String patientName;
  final String relativeMobile;
  final int tripDuration;
  final Map<String, dynamic>? selectedHospital;

  const TripCompletionScreen({
    super.key,
    required this.emergencyType,
    required this.condition,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
    required this.patientName,
    required this.relativeMobile,
    required this.tripDuration,
    this.selectedHospital,
  });

  @override
  State<TripCompletionScreen> createState() => _TripCompletionScreenState();
}

class _TripCompletionScreenState extends State<TripCompletionScreen>
    with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnimation;
  late Animation<double> _fadeAnimation;
  late Animation<double> _slideAnimation;

  // Theme Colors
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _warningAmber = Color(0xFFFF3366);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static const Color _lightBg = Color(0xFFF5FAFF);
  static const Color _lightCardBg = Color(0xFFFFFFFF);
  static const Color _lightTextPrimary = Color(0xFF123B61);
  static const Color _lightTextSecondary = Color(0xFF4F6F8E);
  static const Color _lightBorder = Color(0xFFCFE0F2);
  bool get _isDarkMode => Theme.of(context).brightness == Brightness.dark;
  Color get _textPrimary => _isDarkMode ? Colors.white : _lightTextPrimary;
  Color get _textSecondary =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.74) : _lightTextSecondary;
  Color get _glassBorder => _isDarkMode
      ? Colors.white.withValues(alpha: 0.19)
      : _lightBorder.withValues(alpha: 0.95);
  Color get _sectionCardColor =>
      _isDarkMode ? _cardBg.withValues(alpha: 0.56) : _lightCardBg.withValues(alpha: 0.92);
  Color get _inputFill =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.05) : const Color(0xFFF7FBFF);
  Color get _softShadow => _isDarkMode
      ? Colors.black.withValues(alpha: 0.22)
      : const Color(0xFF8BAED0).withValues(alpha: 0.2);
  List<Color> get _pageGradient => _isDarkMode
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFF7FBFF),
          const Color(0xFFEAF4FF),
          const Color(0xFFDCEEFF),
        ];

  @override
  void initState() {
    super.initState();

    _controller = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    );

    _scaleAnimation = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween<double>(
          begin: 0.5,
          end: 1.1,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: 50,
      ),
      TweenSequenceItem(
        tween: Tween<double>(
          begin: 1.1,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.easeIn)),
        weight: 50,
      ),
    ]).animate(_controller);

    _fadeAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.3, 1.0, curve: Curves.easeIn),
      ),
    );

    _slideAnimation = Tween<double>(begin: 50, end: 0).animate(
      CurvedAnimation(
        parent: _controller,
        curve: const Interval(0.5, 1.0, curve: Curves.easeOut),
      ),
    );

    // Start animation
    Future.delayed(const Duration(milliseconds: 500), () {
      _controller.forward();
    });

    // Clear trip data from shared preferences
    _clearTripData();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _clearTripData() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('selected_condition');
    await prefs.remove('condition_name');
    await prefs.remove('patient_name');
    await prefs.remove('relative_mobile');
    await prefs.remove('selected_hospital_id');
    await prefs.remove('selected_hospital_name');
  }

  void _startNewCase() {
    // Send user directly to ambulance selection to start a fresh case
    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(
        builder: (_) => AmbulanceSelectionScreen(
          staffName: widget.staffName,
          staffRole: widget.staffRole,
        ),
      ),
      (route) => route.isFirst,
    );
  }

  String _formatDuration(int seconds) {
    final hours = seconds ~/ 3600;
    final minutes = (seconds % 3600) ~/ 60;
    final remainingSeconds = seconds % 60;

    if (hours > 0) {
      return '${hours}h ${minutes}m';
    } else if (minutes > 0) {
      return '${minutes}m ${remainingSeconds}s';
    } else {
      return '${remainingSeconds}s';
    }
  }

  Widget _buildHeader() {
    final isHindi = context.isHindi;
    final completeText = isHindi
        ? '\u092f\u093e\u0924\u094d\u0930\u093e \u092a\u0942\u0930\u094d\u0923'
        : 'Trip Complete';
    final rawVehicleNumber =
        widget.selectedAmbulance['vehicle_number']?.toString().trim() ?? '';
    final vehicleNumber = rawVehicleNumber.isEmpty
        ? 'AMB-001'
        : rawVehicleNumber;

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(0, _slideAnimation.value),
          child: Opacity(
            opacity: _fadeAnimation.value,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 17),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: _isDarkMode
                      ? <Color>[
                          _darkBg.withValues(alpha: 0.8),
                          _cardBg.withValues(alpha: 0.9),
                        ]
                      : <Color>[
                          Colors.white.withValues(alpha: 0.95),
                          const Color(0xFFE9F4FF),
                        ],
                ),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _glassBorder, width: 1),
                boxShadow: [
                  BoxShadow(
                    color: _softShadow,
                    blurRadius: 22,
                    spreadRadius: 1,
                    offset: const Offset(0, 10),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 52,
                    height: 52,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: LinearGradient(
                        colors: <Color>[
                          _primaryBlue,
                          _secondaryBlue.withValues(alpha: 0.9),
                        ],
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: _primaryBlue.withValues(alpha: 
                            _isDarkMode ? 0.35 : 0.24,
                          ),
                          blurRadius: 16,
                          spreadRadius: 1,
                        ),
                      ],
                    ),
                    child: const Icon(
                      Icons.local_hospital_rounded,
                      color: Colors.white,
                      size: 24,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (isHindi)
                          AppText(
                            context.tr(widget.staffRole),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textHeightBehavior: const TextHeightBehavior(
                              applyHeightToFirstAscent: true,
                              applyHeightToLastDescent: true,
                              leadingDistribution:
                                  TextLeadingDistribution.proportional,
                            ),
                            strutStyle: const StrutStyle(
                              fontFamily: 'Mukta',
                              fontFamilyFallback: <String>[
                                'NotoSansDevanagari',
                                'Hind',
                              ],
                              height: 1.06,
                              leading: 0.0,
                              forceStrutHeight: true,
                            ),
                            style: TextStyle(
                              color: _isDarkMode
                                  ? const Color(0xFFD8E4F1)
                                  : _lightTextSecondary,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                              letterSpacing: 0.0,
                              height: 1.06,
                              fontFamily: 'Mukta',
                              fontFamilyFallback: const <String>[
                                'NotoSansDevanagari',
                                'Hind',
                              ],
                              leadingDistribution:
                                  TextLeadingDistribution.proportional,
                            ),
                          )
                        else
                          SizedBox(
                            width: double.infinity,
                            child: FittedBox(
                              fit: BoxFit.scaleDown,
                              alignment: Alignment.centerLeft,
                              child: AppText(
                                formatRole(widget.staffRole),
                                style: TextStyle(
                                  color: _textSecondary,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                  letterSpacing: 1.0,
                                  height: 1.0,
                                  leadingDistribution:
                                      TextLeadingDistribution.even,
                                ),
                              ),
                            ),
                          ),
                        const SizedBox(height: 5),
                        SizedBox(
                          width: double.infinity,
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: AppText(
                              widget.staffName,
                              style: TextStyle(
                                color: _textPrimary,
                                fontSize: 20,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 4),
                        SizedBox(
                          width: double.infinity,
                          child: FittedBox(
                            fit: BoxFit.scaleDown,
                            alignment: Alignment.centerLeft,
                            child: AppText(
                              vehicleNumber,
                              maxLines: 1,
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 12,
                                height: 1.12,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _successGreen.withValues(alpha: 
                        _isDarkMode ? 0.2 : 0.12,
                      ),
                      borderRadius: BorderRadius.circular(11),
                      border: Border.all(
                        color: _successGreen.withValues(alpha: 
                          _isDarkMode ? 0.35 : 0.24,
                        ),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.check_circle_rounded,
                          color: _successGreen,
                          size: 14,
                        ),
                        const SizedBox(width: 6),
                        AppText(
                          completeText,
                          maxLines: 1,
                          style: TextStyle(
                            color: _isDarkMode ? Colors.white : _successGreen,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildSuccessAnimation() {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final scaleValue = _scaleAnimation.value;

        return Stack(
          alignment: Alignment.center,
          children: [
            // Outer Glow
            Transform.scale(
              scale: scaleValue * 1.5,
              child: Container(
                width: 150,
                height: 150,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      _successGreen.withValues(alpha: 0.3),
                      _successGreen.withValues(alpha: _isDarkMode ? 0.1 : 0.08),
                      Colors.transparent,
                    ],
                    stops: const [0.1, 0.5, 1.0],
                  ),
                ),
              ),
            ),

            // Main Circle
            Transform.scale(
              scale: scaleValue,
              child: Container(
                width: 140,
                height: 140,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: _isDarkMode
                        ? <Color>[
                            Colors.white.withValues(alpha: 0.95),
                            Colors.white.withValues(alpha: 0.85),
                          ]
                        : <Color>[Colors.white, const Color(0xFFF7FBFF)],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: _successGreen.withValues(alpha: 
                        _isDarkMode ? 0.4 : 0.25,
                      ),
                      blurRadius: 25,
                      spreadRadius: 5,
                    ),
                  ],
                ),
                child: Center(
                  child: Icon(
                    Icons.check,
                    color: _successGreen,
                    size: 70,
                    shadows: [
                      Shadow(
                        color: _successGreen.withValues(alpha: 0.3),
                        blurRadius: 10,
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        );
      },
    );
  }

  Widget _buildTripSummary() {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        final isHindi = context.isHindi;
        final summaryHeader = isHindi
            ? '\u092f\u093e\u0924\u094d\u0930\u093e \u0938\u093e\u0930\u093e\u0902\u0936'
            : 'Trip Summary';
        final emergencyLabel = isHindi
            ? (widget.emergencyType.toUpperCase() == 'RED'
                  ? 'गंभीर'
                  : 'सामान्य')
            : (widget.emergencyType.toUpperCase() == 'RED'
                  ? 'CRITICAL'
                  : 'NORMAL');

        return Transform.translate(
          offset: Offset(0, _slideAnimation.value),
          child: Opacity(
            opacity: _fadeAnimation.value,
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: _sectionCardColor,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _glassBorder, width: 1),
                boxShadow: [
                  BoxShadow(
                    color: _softShadow,
                    blurRadius: 16,
                    spreadRadius: 0.4,
                    offset: const Offset(0, 8),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                    decoration: BoxDecoration(
                      color: _inputFill,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: _glassBorder),
                    ),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: <Color>[
                                _primaryBlue,
                                _secondaryBlue.withValues(alpha: 0.9),
                              ],
                            ),
                          ),
                          child: const Icon(
                            Icons.summarize_rounded,
                            color: Colors.white,
                            size: 22,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: AppText(
                            summaryHeader,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textHeightBehavior: isHindi
                                ? const TextHeightBehavior(
                                    applyHeightToFirstAscent: true,
                                    applyHeightToLastDescent: true,
                                    leadingDistribution:
                                        TextLeadingDistribution.proportional,
                                  )
                                : null,
                            style: TextStyle(
                              color: _textPrimary,
                              fontSize: isHindi ? 21 : 20,
                              fontWeight: isHindi
                                  ? FontWeight.w600
                                  : FontWeight.w800,
                              letterSpacing: isHindi ? 0 : 0.8,
                              height: isHindi ? 1.06 : 1.0,
                              fontFamily: isHindi ? 'Mukta' : null,
                              fontFamilyFallback: isHindi
                                  ? const <String>['NotoSansDevanagari', 'Hind']
                                  : null,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 22),
                  _buildSummaryRow(
                    icon: Icons.person_outline,
                    label: isHindi ? '\u0930\u094b\u0917\u0940' : 'Patient',
                    value: widget.patientName,
                    color: _primaryBlue,
                  ),
                  const SizedBox(height: 16),
                  _buildSummaryRow(
                    icon: Icons.emergency_outlined,
                    label: isHindi
                        ? '\u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u092a\u094d\u0930\u0915\u093e\u0930'
                        : 'Emergency Type',
                    value: '$emergencyLabel - ${widget.condition['name']}',
                    color: widget.emergencyType == 'RED'
                        ? _emergencyRed
                        : _successGreen,
                  ),
                  const SizedBox(height: 16),
                  _buildSummaryRow(
                    icon: Icons.local_hospital_outlined,
                    label: isHindi
                        ? '\u0917\u0902\u0924\u0935\u094d\u092f'
                        : 'Destination',
                    value:
                        widget.selectedHospital?['name'] ??
                        'City General Hospital',
                    color: _accentCyan,
                  ),
                  const SizedBox(height: 16),
                  _buildSummaryRow(
                    icon: Icons.timer_outlined,
                    label: isHindi
                        ? '\u092f\u093e\u0924\u094d\u0930\u093e \u0938\u092e\u092f'
                        : 'Trip Duration',
                    value: _formatDuration(widget.tripDuration),
                    color: _warningAmber,
                  ),
                  const SizedBox(height: 16),
                  _buildSummaryRow(
                    icon: Icons.directions_car_outlined,
                    label: isHindi
                        ? '\u090f\u092e\u094d\u092c\u0941\u0932\u0947\u0902\u0938'
                        : 'Ambulance',
                    value:
                        widget.selectedAmbulance['vehicle_number'] ?? 'AMB-001',
                    color: _secondaryBlue,
                  ),
                  const SizedBox(height: 16),
                  _buildSummaryRow(
                    icon: Icons.person_pin_circle_outlined,
                    label: isHindi
                        ? '\u0921\u094d\u0930\u093e\u0907\u0935\u0930'
                        : 'Driver',
                    value: widget.selectedDriver['name'] ?? 'Driver Name',
                    color: _successGreen,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildSummaryRow({
    required IconData icon,
    required String label,
    required String value,
    required Color color,
  }) {
    final labelText = context.isHindi ? label : label.toUpperCase();
    return Container(
      margin: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Container(
            width: 42,
            height: 42,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [color.withValues(alpha: 0.9), color.withValues(alpha: 0.7)],
              ),
              boxShadow: [
                BoxShadow(
                  color: color.withValues(alpha: 0.3),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Icon(icon, color: Colors.white, size: 20),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppText(
                  labelText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: _textSecondary,
                    fontSize: context.isHindi ? 12 : 11,
                    fontWeight: context.isHindi
                        ? FontWeight.w700
                        : FontWeight.w600,
                    letterSpacing: context.isHindi ? 0 : 0.8,
                    height: context.isHindi ? 1.08 : 1.18,
                  ),
                ),
                const SizedBox(height: 4),
                AppText(
                  value,
                  style: TextStyle(
                    color: _textPrimary,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.3,
                  ),
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButton() {
    final ctaText = context.isHindi
        ? '\u0928\u092f\u093e \u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u0915\u0947\u0938 \u0936\u0941\u0930\u0942 \u0915\u0930\u0947\u0902'
        : 'START NEW EMERGENCY CASE';

    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(0, _slideAnimation.value),
          child: Opacity(
            opacity: _fadeAnimation.value,
            child: Container(
              height: 60,
              margin: const EdgeInsets.symmetric(horizontal: 8),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [_primaryBlue, _secondaryBlue, _accentCyan],
                ),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: _isDarkMode
                      ? Colors.white.withValues(alpha: 0.2)
                      : _lightBorder.withValues(alpha: 0.95),
                ),
                boxShadow: [
                  BoxShadow(
                    color: _primaryBlue.withValues(alpha: _isDarkMode ? 0.5 : 0.32),
                    blurRadius: 25,
                    spreadRadius: 3,
                    offset: const Offset(0, 8),
                  ),
                  BoxShadow(
                    color: _softShadow,
                    blurRadius: 15,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Material(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(16),
                child: InkWell(
                  onTap: _startNewCase,
                  borderRadius: BorderRadius.circular(16),
                  splashColor: Colors.white.withValues(alpha: 0.2),
                  highlightColor: Colors.white.withValues(alpha: 0.1),
                  child: Center(
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const SizedBox(width: 10),
                        Flexible(
                          child: AppText(
                            ctaText,
                            style: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                              letterSpacing: 0.5,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ),
                        SizedBox(width: 10),
                        Icon(
                          Icons.arrow_forward_rounded,
                          color: Colors.white,
                          size: 20,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _isDarkMode ? _darkBg : _lightBg,
      body: Stack(
        children: [
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: _pageGradient,
                ),
              ),
            ),
          ),
          Positioned(
            top: -120,
            left: -80,
            child: Container(
              width: 260,
              height: 260,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: (_isDarkMode ? _accentCyan : _primaryBlue).withValues(alpha: 
                  _isDarkMode ? 0.1 : 0.12,
                ),
              ),
            ),
          ),
          Positioned(
            bottom: -120,
            right: -60,
            child: Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: (_isDarkMode ? _primaryBlue : _accentCyan).withValues(alpha: 
                  _isDarkMode ? 0.08 : 0.1,
                ),
              ),
            ),
          ),
          Positioned.fill(
            child: AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                return CustomPaint(
                  painter: _SuccessParticlesPainter(
                    _controller.value,
                    _successGreen.withValues(alpha: _isDarkMode ? 1 : 0.8),
                  ),
                );
              },
            ),
          ),
          SafeArea(
            bottom: false,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 700),
                    padding: EdgeInsets.fromLTRB(
                      20, 20, 20,
                      20 + MediaQuery.of(context).padding.bottom,
                    ),
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: _buildHeader(),
                        ),
                        const SizedBox(height: 30),
                        _buildSuccessAnimation(),
                        const SizedBox(height: 15),
                        AnimatedBuilder(
                          animation: _controller,
                          builder: (context, child) {
                            final isHindi = context.isHindi;
                            final titleText = isHindi
                                ? '\u092e\u093f\u0936\u0928 \u092a\u0942\u0930\u094d\u0923 \u0939\u0941\u0906!'
                                : 'MISSION COMPLETED!';
                            final titlePaint = Paint()
                              ..shader =
                                  const LinearGradient(
                                    colors: <Color>[_successGreen, _accentCyan],
                                  ).createShader(
                                    const Rect.fromLTWH(0, 0, 360, 80),
                                  );

                            return Transform.translate(
                              offset: Offset(0, _slideAnimation.value),
                              child: Opacity(
                                opacity: _fadeAnimation.value,
                                child: AppText(
                                  titleText,
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    foreground: titlePaint,
                                    fontSize: 32,
                                    fontWeight: isHindi
                                        ? FontWeight.w600
                                        : FontWeight.w900,
                                    letterSpacing: isHindi ? 0 : 1.2,
                                    height: isHindi ? 1.02 : 1.0,
                                    fontFamily: isHindi ? 'Mukta' : null,
                                    fontFamilyFallback: isHindi
                                        ? const <String>[
                                            'NotoSansDevanagari',
                                            'Hind',
                                          ]
                                        : null,
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                        const SizedBox(height: 15),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: _buildTripSummary(),
                        ),
                        const SizedBox(height: 35),
                        Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 8),
                          child: _buildActionButton(),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// Particle animation painter
class _SuccessParticlesPainter extends CustomPainter {
  final double animationValue;
  final Color particleColor;

  _SuccessParticlesPainter(this.animationValue, this.particleColor);

  @override
  void paint(Canvas canvas, Size size) {
    final random = Random(42);
    final particleCount = 25;

    for (int i = 0; i < particleCount; i++) {
      final progress = (animationValue * 1.5 + i / particleCount) % 1.0;
      if (progress > 0.8) continue;

      final x = size.width * random.nextDouble();
      final y = size.height * random.nextDouble();
      final radius = 1.5 + 2.5 * random.nextDouble();
      final alpha = (1 - progress / 0.8) * 0.4;

      final particlePaint = Paint()
        ..color = particleColor.withValues(alpha: alpha)
        ..style = PaintingStyle.fill
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, radius * 0.5);

      canvas.drawCircle(Offset(x, y), radius, particlePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SuccessParticlesPainter oldDelegate) {
    return animationValue != oldDelegate.animationValue ||
        particleColor != oldDelegate.particleColor;
  }
}

