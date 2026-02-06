import 'dart:math';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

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
  static final Color _glassWhite = Colors.white.withOpacity(0.08);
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
        tween: Tween<double>(begin: 0.5, end: 1.1)
            .chain(CurveTween(curve: Curves.easeOut)),
        weight: 50,
      ),
      TweenSequenceItem(
        tween: Tween<double>(begin: 1.1, end: 1.0)
            .chain(CurveTween(curve: Curves.easeIn)),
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
    // Navigate back to ambulance selection or dashboard
    // For now, just pop to root
    Navigator.popUntil(context, (route) => route.isFirst);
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
              padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    _successGreen.withOpacity(0.2),
                    _accentCyan.withOpacity(0.1),
                  ],
                ),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _glassBorder, width: 1),
              ),
              child: Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: LinearGradient(
                        colors: [
                          _successGreen.withOpacity(0.8),
                          _secondaryBlue.withOpacity(0.6),
                        ],
                      ),
                    ),
                    child: const Icon(
                      Icons.person,
                      color: Colors.white,
                      size: 24,
                    ),
                  ),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          widget.staffRole.toUpperCase(),
                          style: const TextStyle(
                            color: Colors.white70,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            letterSpacing: 1,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.staffName,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _glassWhite,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _glassBorder, width: 1),
                    ),
                    child: const Text(
                      'TRIP COMPLETED',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1,
                      ),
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
        // Manual bounce effect calculation
        double scaleValue;
        double progress = _controller.value;

        if (progress < 0.7) {
          // First phase: 0.5 to 1.1
          scaleValue = 0.5 + (progress / 0.7) * 0.6;
        } else {
          // Second phase: 1.1 to 1.0
          scaleValue = 1.1 - ((progress - 0.7) / 0.3) * 0.1;
        }

        return Transform.scale(
          scale: scaleValue,
          child: Container(
            width: 150,
            height: 150,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  _successGreen.withOpacity(0.9),
                  _successGreen.withOpacity(0.7),
                  _successGreen.withOpacity(0.5),
                  Colors.transparent,
                ],
                stops: const [0.1, 0.3, 0.5, 1.0],
              ),
            ),
            child: Center(
              child: Container(
                width: 100,
                height: 100,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    colors: [
                      Colors.white.withOpacity(0.9),
                      Colors.white.withOpacity(0.7),
                    ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: _successGreen.withOpacity(0.5),
                      blurRadius: 20,
                      spreadRadius: 5,
                    ),
                  ],
                ),
                child: Icon(
                  Icons.check,
                  color: _successGreen,
                  size: 60,
                ),
              ),
            ),
          ),
        );
      },
    );
  }

  Widget _buildTripSummary() {
    return AnimatedBuilder(
      animation: _controller,
      builder: (context, child) {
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
              ),
              child: Column(
                children: [
                  // Title
                  const Text(
                    'Trip Summary',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 24),

                  // Patient info
                  _buildSummaryRow(
                    icon: Icons.person,
                    label: 'Patient',
                    value: widget.patientName,
                    color: _primaryBlue,
                  ),
                  const SizedBox(height: 16),

                  // Emergency type
                  _buildSummaryRow(
                    icon: Icons.emergency,
                    label: 'Emergency Type',
                    value: '${widget.emergencyType} - ${widget.condition['name']}',
                    color: widget.emergencyType == 'RED' ? _emergencyRed : _successGreen,
                  ),
                  const SizedBox(height: 16),

                  // Hospital
                  _buildSummaryRow(
                    icon: Icons.local_hospital,
                    label: 'Destination',
                    value: widget.selectedHospital?['name'] ?? 'City General Hospital',
                    color: _accentCyan,
                  ),
                  const SizedBox(height: 16),

                  // Trip duration
                  _buildSummaryRow(
                    icon: Icons.timer,
                    label: 'Trip Duration',
                    value: _formatDuration(widget.tripDuration),
                    color: _warningAmber,
                  ),
                  const SizedBox(height: 16),

                  // Ambulance
                  _buildSummaryRow(
                    icon: Icons.directions_car,
                    label: 'Ambulance',
                    value: widget.selectedAmbulance['vehicle_number'] ?? 'AMB-001',
                    color: _secondaryBlue,
                  ),
                  const SizedBox(height: 16),

                  // Driver
                  _buildSummaryRow(
                    icon: Icons.person_pin_circle,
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
    return Row(
      children: [
        Container(
          padding: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: LinearGradient(
              colors: [
                color.withOpacity(0.8),
                color.withOpacity(0.6),
              ],
            ),
          ),
          child: Icon(
            icon,
            color: Colors.white,
            size: 18,
          ),
        ),
        const SizedBox(width: 16),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.6),
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
          ),
        ),
      ],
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
            child: GestureDetector(
              onTap: _startNewCase,
              child: Container(
                height: 56,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      _primaryBlue,
                      _secondaryBlue,
                      _accentCyan,
                    ],
                  ),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: _primaryBlue.withOpacity(0.5),
                      blurRadius: 20,
                      spreadRadius: 3,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: const Center(
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      SizedBox(width: 12),
                      Flexible(
                        child: Text(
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
                      SizedBox(width: 12),
                      Icon(
                        Icons.arrow_forward,
                        color: Colors.white,
                        size: 20,
                      ),
                    ],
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
          // Background
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  _darkBg,
                  const Color(0xFF0D1B2A),
                  const Color(0xFF1B263B),
                ],
              ),
            ),
          ),

          // Success animation particles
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

          // Main content
          Center(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Container(
                  width: double.infinity,
                  constraints: const BoxConstraints(maxWidth: 600),
                  padding: const EdgeInsets.all(32),
                  decoration: BoxDecoration(
                    color: _cardBg.withOpacity(0.8),
                    borderRadius: BorderRadius.circular(32),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.3),
                        blurRadius: 40,
                        spreadRadius: 5,
                        offset: const Offset(0, 20),
                      ),
                    ],
                    border: Border.all(
                      color: _glassBorder,
                      width: 1,
                    ),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Header
                      _buildHeader(),
                      const SizedBox(height: 40),

                      // Success Animation
                      _buildSuccessAnimation(),
                      const SizedBox(height: 40),

                      // Success Message
                      AnimatedBuilder(
                        animation: _controller,
                        builder: (context, child) {
                          return Transform.translate(
                            offset: Offset(0, _slideAnimation.value),
                            child: Opacity(
                              opacity: _fadeAnimation.value,
                              child: Column(
                                children: [
                                  Text(
                                    'MISSION ACCOMPLISHED!',
                                    style: TextStyle(
                                      color: _successGreen,
                                      fontSize: 32,
                                      fontWeight: FontWeight.bold,
                                      letterSpacing: 1,
                                    ),
                                  ),
                                  const SizedBox(height: 16),
                                  Text(
                                    'Patient safely delivered to hospital\nEmergency response completed successfully',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 16,
                                      height: 1.5,
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                      const SizedBox(height: 40),

                      // Trip Summary
                      _buildTripSummary(),
                      const SizedBox(height: 40),

                      // Action Button
                      _buildActionButton(),
                      const SizedBox(height: 20),

                      // Footer note
                      AnimatedBuilder(
                        animation: _controller,
                        builder: (context, child) {
                          return Transform.translate(
                            offset: Offset(0, _slideAnimation.value),
                            child: Opacity(
                              opacity: _fadeAnimation.value,
                              child: Text(
                                'Ready for the next emergency response',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.6),
                                  fontSize: 12,
                                  fontStyle: FontStyle.italic,
                                ),
                              ),
                            ),
                          );
                        },
                      ),
                    ],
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

  _SuccessParticlesPainter(this.animationValue);

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = Color(0xFF00CC88).withOpacity(0.3)
      ..style = PaintingStyle.fill;

    final random = Random(42);
    final particleCount = 20;

    for (int i = 0; i < particleCount; i++) {
      final progress = (animationValue * 2 + i / particleCount) % 1.0;
      if (progress > 0.5) continue;

      final x = size.width * random.nextDouble();
      final y = size.height * random.nextDouble();
      final radius = 2 + 3 * random.nextDouble();
      final alpha = (1 - progress * 2) * 0.5;

      final particlePaint = Paint()
        ..color = Color(0xFF00CC88).withOpacity(alpha)
        ..style = PaintingStyle.fill;

      canvas.drawCircle(Offset(x, y), radius, particlePaint);
    }
  }

  @override
  bool shouldRepaint(covariant _SuccessParticlesPainter oldDelegate) {
    return animationValue != oldDelegate.animationValue;
  }
}