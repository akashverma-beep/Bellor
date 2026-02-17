import 'dart:math';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/screens/ambulance_selection_screen.dar.dart';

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
  static const Color _warningAmber = Color(0xFFFFAA33);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static final Color _glassBorder = Colors.white.withOpacity(0.19);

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
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(0, _slideAnimation.value),
          child: Opacity(
            opacity: _fadeAnimation.value,
            child: Container(
              padding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 14,
              ), // Reduced padding
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [_darkBg.withOpacity(0.8), _cardBg.withOpacity(0.9)],
                ),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _glassBorder, width: 1.5),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.3),
                    blurRadius: 20,
                    offset: const Offset(0, 8),
                  ),
                  BoxShadow(
                    color: _successGreen.withOpacity(0.1),
                    blurRadius: 15,
                    spreadRadius: 2,
                  ),
                ],
              ),
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final bool isSmallScreen = constraints.maxWidth < 400;
                  final bool isHindi =
                      Localizations.localeOf(context).languageCode == 'hi';
                  final TextStyle tripBadgeLabelStyle = TextStyle(
                    color: Colors.white,
                    fontSize: isSmallScreen ? 10.5 : 11.5,
                    fontWeight: isHindi ? FontWeight.w600 : FontWeight.w900,
                    letterSpacing: isHindi ? 0.0 : 1.0,
                    height: isHindi ? 1.2 : 1.0,
                    leadingDistribution: isHindi
                        ? TextLeadingDistribution.proportional
                        : TextLeadingDistribution.even,
                    fontFamily: isHindi ? 'Hind' : null,
                    fontFamilyFallback: isHindi
                        ? const <String>[
                            'Hind',
                            'Noto Sans Devanagari',
                            'Kohinoor Devanagari',
                            'Mangal',
                            'sans-serif',
                          ]
                        : null,
                    shadows: isHindi
                        ? const <Shadow>[
                            Shadow(
                              color: Color(0x66FFFFFF),
                              blurRadius: 0.6,
                            ),
                          ]
                        : null,
                  );
                  Widget buildTripBadgeLabel(String text) {
                    final label = Text(
                      text,
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.fade,
                      textAlign: TextAlign.center,
                      locale: isHindi ? const Locale('hi', 'IN') : null,
                      strutStyle: isHindi
                          ? const StrutStyle(
                              fontFamily: 'Hind',
                              fontFamilyFallback: <String>[
                                'Hind',
                                'Noto Sans Devanagari',
                                'Kohinoor Devanagari',
                                'Mangal',
                                'sans-serif',
                              ],
                              height: 1.2,
                              leading: 0.0,
                              forceStrutHeight: false,
                            )
                          : null,
                      style: tripBadgeLabelStyle,
                    );
                    if (isHindi) {
                      return label;
                    }
                    return FittedBox(fit: BoxFit.scaleDown, child: label);
                  }
                  final String tripBadgeTitle = isHindi ? 'यात्रा' : 'TRIP';
                  final String tripBadgeStatus =
                      isHindi ? 'पूर्ण' : 'COMPLETED';

                  return IntrinsicHeight(
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        // Left Section - Logo/Icon with Text
                        Container(
                          constraints: BoxConstraints(
                            minWidth: isSmallScreen ? 60 : 70, // Reduced width
                            maxWidth: isSmallScreen ? 70 : 80,
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8, // Reduced
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            border: Border(
                              right: BorderSide(color: _glassBorder, width: 1),
                            ),
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.center,
                            children: [
                              // Ambulance Icon with Pulsing Animation
                              Container(
                                width: isSmallScreen ? 36 : 40,
                                height: isSmallScreen ? 36 : 40,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: [_primaryBlue, _secondaryBlue],
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: _primaryBlue.withOpacity(0.6),
                                      blurRadius: 15,
                                      spreadRadius: 2,
                                    ),
                                  ],
                                ),
                                child: Stack(
                                  children: [
                                    Center(
                                      child: Icon(
                                        Icons.local_hospital_rounded,
                                        color: Colors.white,
                                        size: isSmallScreen ? 18 : 20,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              const SizedBox(height: 6),

                              // AMBULANCE_STAFF Text with background
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 4,
                                  vertical: 3,
                                ),
                                decoration: BoxDecoration(
                                  color: _primaryBlue.withOpacity(0.15),
                                  borderRadius: BorderRadius.circular(6),
                                  border: Border.all(
                                    color: _primaryBlue.withOpacity(0.3),
                                    width: 0.5,
                                  ),
                                ),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    AppText(
                                      'AMBULANCE',
                                      style: TextStyle(
                                        color: Colors.white.withOpacity(0.95),
                                        fontSize: isSmallScreen ? 7 : 8,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: 0.5,
                                        height: 1.0,
                                      ),
                                      textAlign: TextAlign.center,
                                      maxLines: 1,
                                    ),
                                    AppText(
                                      'STAFF',
                                      style: TextStyle(
                                        color: Colors.white.withOpacity(0.95),
                                        fontSize: isSmallScreen ? 7 : 8,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: 0.5,
                                        height: 1.0,
                                      ),
                                      textAlign: TextAlign.center,
                                      maxLines: 1,
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),

                        const SizedBox(width: 12),

                        // Middle Section - Staff Info (Enhanced)
                        Expanded(
                          // Added Expanded here
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              // Name with improved styling
                              Container(
                                padding: const EdgeInsets.only(
                                  left: 4,
                                  right: 8,
                                  bottom: 4,
                                ),
                                decoration: BoxDecoration(
                                  border: Border(
                                    left: BorderSide(
                                      color: _primaryBlue,
                                      width: 2,
                                    ),
                                  ),
                                ),
                                child: Row(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Icon(
                                      Icons.person_pin_circle_rounded,
                                      color: _primaryBlue,
                                      size: 18,
                                    ),
                                    const SizedBox(width: 6),
                                    Expanded(
                                      // Added Expanded here
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          AppText(
                                            'DRIVER',
                                            style: TextStyle(
                                              color: Colors.white.withOpacity(
                                                0.6,
                                              ),
                                              fontSize: isSmallScreen ? 8 : 9,
                                              fontWeight: FontWeight.w700,
                                              letterSpacing: 1.0,
                                            ),
                                            maxLines: 1,
                                          ),
                                          const SizedBox(height: 2),
                                          FittedBox(
                                            fit: BoxFit.scaleDown,
                                            child: AppText(
                                              widget.staffName.toUpperCase(),
                                              style: TextStyle(
                                                color: Colors.white,
                                                fontSize: isSmallScreen
                                                    ? 18
                                                    : 22,
                                                fontWeight: FontWeight.w900,
                                                letterSpacing: 0.3,
                                                height: 1.0,
                                              ),
                                              maxLines: 1,
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),

                              // Experience/Details Row
                            ],
                          ),
                        ),

                        const SizedBox(width: 12),

                        // Right Section - Trip Completed Badge (Enhanced)
                        Container(
                          constraints: BoxConstraints(
                            minWidth: isSmallScreen ? 80 : 90, // Reduced width
                            maxWidth: isSmallScreen ? 90 : 100,
                          ),
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 10,
                          ),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                _successGreen.withOpacity(0.95),
                                Color(0xFF00C853).withOpacity(0.8),
                              ],
                            ),
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: Colors.white.withOpacity(0.3),
                              width: 1.5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: _successGreen.withOpacity(0.4),
                                blurRadius: 20,
                                offset: const Offset(0, 6),
                              ),
                            ],
                          ),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            crossAxisAlignment: CrossAxisAlignment.center,
                            children: [
                              // Animated Check Icon
                              Container(
                                width: isSmallScreen ? 26 : 28,
                                height: isSmallScreen ? 26 : 28,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: [
                                      Colors.white,
                                      Colors.white.withOpacity(0.9),
                                    ],
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: Colors.white.withOpacity(0.6),
                                      blurRadius: 12,
                                      spreadRadius: 2,
                                    ),
                                  ],
                                ),
                                child: Icon(
                                  Icons.check_circle_rounded,
                                  color: _successGreen,
                                  size: isSmallScreen ? 16 : 18,
                                ),
                              ),
                              const SizedBox(height: 6),

                              // TRIP COMPLETED with background
                              Container(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 6,
                                  vertical: 4,
                                ),
                                decoration: BoxDecoration(
                                  color: Colors.white.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(8),
                                  border: Border.all(
                                    color: Colors.white.withOpacity(0.2),
                                    width: 0.5,
                                  ),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.center,
                                  children: [
                                    buildTripBadgeLabel(tripBadgeTitle),
                                    buildTripBadgeLabel(tripBadgeStatus),
                                  ],
                                ),
                              ),

                              // Success Message
                              const SizedBox(height: 4),
                              FittedBox(
                                fit: BoxFit.scaleDown,
                                child: AppText(
                                  'Success!',
                                  style: TextStyle(
                                    color: Colors.white.withOpacity(0.9),
                                    fontSize: isSmallScreen ? 8 : 9,
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: 0.5,
                                  ),
                                  maxLines: 1,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                },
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
        double scaleValue;
        double progress = _controller.value;

        if (progress < 0.7) {
          scaleValue = 0.5 + (progress / 0.7) * 0.6;
        } else {
          scaleValue = 1.1 - ((progress - 0.7) / 0.3) * 0.1;
        }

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
                      _successGreen.withOpacity(0.3),
                      _successGreen.withOpacity(0.1),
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
                    colors: [
                      Colors.white.withOpacity(0.95),
                      Colors.white.withOpacity(0.85),
                    ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: _successGreen.withOpacity(0.4),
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
                        color: _successGreen.withOpacity(0.3),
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
        final isHindi = Localizations.localeOf(context).languageCode == 'hi';
        final summaryHeader = isHindi ? 'यात्रा सारांश' : 'TRIP SUMMARY';

        return Transform.translate(
          offset: Offset(0, _slideAnimation.value),
          child: Opacity(
            opacity: _fadeAnimation.value,
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: _cardBg.withOpacity(0.8),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _glassBorder, width: 1),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.2),
                    blurRadius: 15,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // ✅ UPDATED: Title with Highlight Effect
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 16,
                    ),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.centerLeft,
                        end: Alignment.centerRight,
                        colors: [
                          _primaryBlue.withOpacity(0.15),
                          _darkBg.withOpacity(0.2),
                          _primaryBlue.withOpacity(0.15),
                        ],
                      ),
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: _primaryBlue.withOpacity(0.4),
                        width: 1.5,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: _primaryBlue.withOpacity(0.2),
                          blurRadius: 12,
                          spreadRadius: 1,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.start,
                      children: [
                        // Icon with Glow
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: [_primaryBlue, _secondaryBlue],
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: _primaryBlue.withOpacity(0.5),
                                blurRadius: 10,
                                spreadRadius: 2,
                              ),
                            ],
                          ),
                          child: Icon(
                            Icons.summarize_rounded,
                            color: Colors.white,
                            size: 26,
                          ),
                        ),
                        const SizedBox(width: 16),

                        // Single-line summary title
                        Expanded(
                          child: AppText(
                            summaryHeader,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              color: _accentCyan,
                              fontSize: isHindi ? 30 : 25,
                              fontWeight:
                                  isHindi ? FontWeight.w700 : FontWeight.w900,
                              letterSpacing: isHindi ? 0 : 2.2,
                              height: isHindi ? 1.04 : 1.0,
                              shadows: [
                                Shadow(
                                  color: _accentCyan.withOpacity(0.65),
                                  blurRadius: 10,
                                  offset: const Offset(0, 2),
                                ),
                                Shadow(
                                  color: Colors.black.withOpacity(0.25),
                                  blurRadius: 4,
                                  offset: const Offset(0, 1),
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 28),

                  // Summary Items
                  _buildSummaryRow(
                    icon: Icons.person_outline,
                    label: 'Patient',
                    value: widget.patientName,
                    color: _primaryBlue,
                  ),
                  const SizedBox(height: 18),

                  _buildSummaryRow(
                    icon: Icons.emergency_outlined,
                    label: 'Emergency Type',
                    value:
                        '${widget.emergencyType} - ${widget.condition['name']}',
                    color: widget.emergencyType == 'RED'
                        ? _emergencyRed
                        : _successGreen,
                  ),
                  const SizedBox(height: 18),

                  _buildSummaryRow(
                    icon: Icons.local_hospital_outlined,
                    label: 'Destination',
                    value:
                        widget.selectedHospital?['name'] ??
                        'City General Hospital',
                    color: _accentCyan,
                  ),
                  const SizedBox(height: 18),

                  _buildSummaryRow(
                    icon: Icons.timer_outlined,
                    label: 'Trip Duration',
                    value: _formatDuration(widget.tripDuration),
                    color: _warningAmber,
                  ),
                  const SizedBox(height: 18),

                  _buildSummaryRow(
                    icon: Icons.directions_car_outlined,
                    label: 'Ambulance',
                    value:
                        widget.selectedAmbulance['vehicle_number'] ?? 'AMB-001',
                    color: _secondaryBlue,
                  ),
                  const SizedBox(height: 18),

                  _buildSummaryRow(
                    icon: Icons.person_pin_circle_outlined,
                    label: 'Driver',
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
                colors: [color.withOpacity(0.9), color.withOpacity(0.7)],
              ),
              boxShadow: [
                BoxShadow(
                  color: color.withOpacity(0.3),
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
                  label.toUpperCase(),
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.7),
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.8,
                  ),
                ),
                const SizedBox(height: 4),
                AppText(
                  value,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 17,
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
                boxShadow: [
                  BoxShadow(
                    color: _primaryBlue.withOpacity(0.5),
                    blurRadius: 25,
                    spreadRadius: 3,
                    offset: const Offset(0, 8),
                  ),
                  BoxShadow(
                    color: Colors.black.withOpacity(0.2),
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
                  splashColor: Colors.white.withOpacity(0.2),
                  highlightColor: Colors.white.withOpacity(0.1),
                  child: const Center(
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        SizedBox(width: 10),
                        Flexible(
                          child: AppText(
                            "START NEW EMERGENCY CASE",
                            style: TextStyle(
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
      body: Stack(
        children: [
          // Background Gradient
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [
                  _darkBg,
                  const Color(0xFF0D1B2A),
                  const Color(0xFF1B263B),
                ],
                stops: const [0.0, 0.5, 1.0],
              ),
            ),
          ),

          // Success Particles
          Positioned.fill(
            child: AnimatedBuilder(
              animation: _controller,
              builder: (context, child) {
                return CustomPaint(
                  painter: _SuccessParticlesPainter(_controller.value),
                );
              },
            ),
          ),

          // Main Content
          SafeArea(
            child: SingleChildScrollView(
              physics: const ClampingScrollPhysics(),
              child: Container(
                constraints: const BoxConstraints(minHeight: 700),
                padding: const EdgeInsets.all(20),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    // Header
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: _buildHeader(),
                    ),
                    const SizedBox(height: 30),

                    // Success Animation
                    _buildSuccessAnimation(),
                    const SizedBox(height: 15),

                    // Success Message
                    AnimatedBuilder(
                      animation: _controller,
                      builder: (context, child) {
                        final isHindi =
                            Localizations.localeOf(context).languageCode == 'hi';
                        final titleText =
                            isHindi ? 'मिशन पूर्ण हुआ!' : 'MISSION COMPLETED!';
                        final titlePaint = Paint()
                          ..shader = const LinearGradient(
                            colors: [_successGreen, _accentCyan],
                          ).createShader(const Rect.fromLTWH(0, 0, 360, 80));

                        return Transform.translate(
                          offset: Offset(0, _slideAnimation.value),
                          child: Opacity(
                            opacity: _fadeAnimation.value,
                            child: Column(
                              children: [
                                Text(
                                  titleText,
                                  textAlign: TextAlign.center,
                                  style: TextStyle(
                                    foreground: titlePaint,
                                    fontSize: 32,
                                    fontWeight: isHindi
                                        ? FontWeight.w700
                                        : FontWeight.w900,
                                    letterSpacing: isHindi ? 0 : 1.2,
                                    height: isHindi ? 1.1 : null,
                                    fontFamily: isHindi ? 'Hind' : null,
                                  ),
                                  strutStyle: isHindi
                                      ? const StrutStyle(
                                          fontFamily: 'Hind',
                                          fontSize: 32,
                                          height: 1.1,
                                          leading: 0.0,
                                          forceStrutHeight: true,
                                        )
                                      : null,
                                  textHeightBehavior: const TextHeightBehavior(
                                    applyHeightToFirstAscent: true,
                                    applyHeightToLastDescent: true,
                                    leadingDistribution:
                                        TextLeadingDistribution.proportional,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                    const SizedBox(height:15),

                    // Trip Summary
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: _buildTripSummary(),
                    ),
                    const SizedBox(height: 35),

                    // Action Button
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 8),
                      child: _buildActionButton(),
                    ),
                  ],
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

  _SuccessParticlesPainter(this.animationValue);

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
        ..color = Color(0xFF00CC88).withOpacity(alpha)
        ..style = PaintingStyle.fill
        ..maskFilter = MaskFilter.blur(BlurStyle.normal, radius * 0.5);

      canvas.drawCircle(Offset(x, y), radius, particlePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SuccessParticlesPainter oldDelegate) {
    return animationValue != oldDelegate.animationValue;
  }
}
