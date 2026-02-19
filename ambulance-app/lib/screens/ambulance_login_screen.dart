import 'dart:convert';
import 'package:ambulance_app/screens/patient_placeholder_screen.dart';
import 'package:ambulance_app/services/auth_api.dart';
import 'package:ambulance_app/services/session.dart';
import 'package:flutter/material.dart';

import 'ambulance_selection_screen.dar.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/localization/language_scope.dart';

class AmbulanceLoginScreenV2 extends StatefulWidget {
  const AmbulanceLoginScreenV2({super.key});

  @override
  State<AmbulanceLoginScreenV2> createState() => _AmbulanceLoginScreenV2State();
}

class _AmbulanceLoginScreenV2State extends State<AmbulanceLoginScreenV2>
    with TickerProviderStateMixin {
  // Animation Controllers
  late AnimationController _masterAnimationController;
  late AnimationController _pulseController;

  // Animations
  late Animation<double> _fadeInAnimation;
  late Animation<double> _scaleInAnimation;
  late Animation<double> _slideUpAnimation;
  late Animation<double> _logoBreathAnimation;
  late Animation<Color?> _ambulanceGlowAnimation;
  late Animation<double> _fieldRevealAnimation;

  // Controllers
  final TextEditingController _usernameController = TextEditingController();
  final TextEditingController _passwordController = TextEditingController();

  // State
  bool _isPasswordVisible = false;
  bool _isLoading = false;
  bool _isHovering = false;
  bool _showRequiredFieldErrors = false;

  // BELLOR Theme Colors
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _warningAmber = Color(0xFFFFAA33);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static const List<String> _hindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];
  static final Color _glassWhite = Colors.white.withOpacity(0.08);
  static final Color _glassBorder = Colors.white.withOpacity(0.19);

  bool get _isDarkMode => Theme.of(context).brightness == Brightness.dark;

  Color get _textSecondary =>
      _isDarkMode ? Colors.white.withOpacity(0.82) : const Color(0xFF5A7896);
  Color get _fieldFillColor =>
      _isDarkMode ? _glassWhite : const Color(0xFFFFFFFF).withOpacity(0.88);
  Color get _fieldBorderColor =>
      _isDarkMode ? _glassBorder : const Color(0xFFBFD6EC).withOpacity(0.92);
  List<Color> get _backgroundGradient => _isDarkMode
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFEAF5FF),
          const Color(0xFFD8EDFF),
          const Color(0xFFC7E3FF),
        ];

  @override
  void initState() {
    super.initState();

    // Master animation controller
    _masterAnimationController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    );

    // Pulse animation for emergency elements
    _pulseController = AnimationController(
      duration: const Duration(seconds: 2),
      vsync: this,
    )..repeat(reverse: true);

    // Define animations
    _fadeInAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _masterAnimationController,
        curve: Curves.easeOutCubic,
      ),
    );

    _scaleInAnimation = Tween<double>(begin: 0.9, end: 1.0).animate(
      CurvedAnimation(
        parent: _masterAnimationController,
        curve: Curves.easeOutBack,
      ),
    );

    _slideUpAnimation = Tween<double>(begin: 50, end: 0).animate(
      CurvedAnimation(
        parent: _masterAnimationController,
        curve: Curves.easeOut,
      ),
    );

    _logoBreathAnimation = Tween<double>(begin: 1, end: 1.05).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOutSine),
    );

    _ambulanceGlowAnimation =
        ColorTween(
          begin: _primaryBlue.withOpacity(0.7),
          end: _accentCyan.withOpacity(0.9),
        ).animate(
          CurvedAnimation(
            parent: _pulseController,
            curve: Curves.easeInOutSine,
          ),
        );

    _fieldRevealAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _masterAnimationController,
        curve: Curves.easeOutQuart,
      ),
    );

    // Start master animation
    _masterAnimationController.forward();
  }

  @override
  void dispose() {
    _masterAnimationController.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  void _handleLogin() async {
    if (_usernameController.text.isEmpty || _passwordController.text.isEmpty) {
      setState(() {
        _showRequiredFieldErrors = true;
      });
      _showSnackBar('Please enter both mobile no. and password', _warningAmber);
      return;
    }

    setState(() {
      _showRequiredFieldErrors = false;
      _isLoading = true;
    });

    try {
      // Call your backend API for authentication
      final authResult = await _authenticateWithBackend(
        _usernameController.text,
        _passwordController.text,
      );

      setState(() => _isLoading = false);

      if (authResult['success']) {
        final String name = authResult['name'];
        final String role = authResult['role'];

        if (role == "AMBULANCE_STAFF") {
          // 🚑 Ambulance staff flow
          _showSuccessAnimation(name, role);
        } else if (role == "RELATIVE") {
          // 👤 Patient flow (placeholder for now)
          Navigator.pushReplacement(
            context,
            MaterialPageRoute(
              builder: (_) => PatientPlaceholderScreen(name: name, role: role),
            ),
          );
        } else {
          // ❌ Other roles not allowed in mobile app
          _showSnackBar("Access not allowed for role: $role", _emergencyRed);
        }
      } else {
        _showSnackBar(
          authResult['message'] ?? "Invalid credentials",
          _emergencyRed,
        );
      }
    } catch (e) {
      setState(() => _isLoading = false);
      _showSnackBar('Connection error. Please try again.', _emergencyRed);
    }
  }

  Future<Map<String, dynamic>> _authenticateWithBackend(
    String username,
    String password,
  ) async {
    try {
      final data = await AuthApi.login(
        identifier: username, // phone OR email
        password: password,
      );

      if (data["success"] == true) {
        final token = data["token"];
        final user = data["user"] as Map<String, dynamic>;

        // Session me save karein
        await Session.save(
          token,
          jsonEncode(user), // poora user object
        );

        return {
          "success": true,
          "name": user["name"] ?? "User",
          "role": user["role"],
          "userData": user,
        };
      }

      return {
        "success": false,
        "message": data["message"] ?? "Invalid credentials",
      };
    } catch (e) {
      rethrow;
    }
  }

  void _showSuccessAnimation(String staffName, String staffRole) {
    showDialog(
      context: context,
      barrierDismissible: false,
      barrierColor: Colors.black.withValues(alpha: 0.72),
      builder: (context) {
        final useHindiTypography = context.isHindi;

        return Dialog(
          backgroundColor: Colors.transparent,
          elevation: 0,
          child: Container(
            width: 350,
            padding: const EdgeInsets.all(32),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFF00CC88),
                  Color(0xFF00AA6D),
                  Color(0xFF008855),
                ],
              ),
              borderRadius: BorderRadius.circular(24),
              boxShadow: [
                BoxShadow(
                  color: _successGreen.withOpacity(0.6),
                  blurRadius: 40,
                  spreadRadius: 10,
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: RadialGradient(
                      colors: [
                        Colors.white.withOpacity(0.9),
                        Colors.white.withOpacity(0.7),
                      ],
                    ),
                  ),
                  child: const Icon(
                    Icons.check_circle,
                    size: 60,
                    color: Color(0xFF00CC88),
                  ),
                ),
                const SizedBox(height: 24),
                AppText(
                  useHindiTypography ? 'प्रवेश स्वीकृत' : 'ACCESS GRANTED',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                    letterSpacing: useHindiTypography ? 0.0 : 1.2,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                AppText(
                  'Welcome, $staffName!',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.w500,
                    height: 1.5,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                AppText(
                  'BELLOR Emergency Response System',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: useHindiTypography ? 18 : 16,
                    fontWeight: useHindiTypography
                        ? FontWeight.w400
                        : FontWeight.w500,
                    height: useHindiTypography ? 1.38 : 1.5,
                    fontFamily: useHindiTypography
                        ? 'Noto Sans Devanagari'
                        : null,
                    fontFamilyFallback: useHindiTypography
                        ? const <String>[
                            'Noto Sans Devanagari',
                            ..._hindiFontFallbacks,
                          ]
                        : null,
                    letterSpacing: useHindiTypography ? 0.0 : null,
                    leadingDistribution: useHindiTypography
                        ? TextLeadingDistribution.proportional
                        : null,
                  ),
                  strutStyle: useHindiTypography
                      ? const StrutStyle(
                          fontFamily: 'Noto Sans Devanagari',
                          fontFamilyFallback: <String>[
                            'Hind',
                            'Kohinoor Devanagari',
                            'Lohit Devanagari',
                            'Nirmala UI',
                            'Mangal',
                            'sans-serif',
                          ],
                          height: 1.38,
                          leading: 0.18,
                          forceStrutHeight: false,
                        )
                      : null,
                  textHeightBehavior: useHindiTypography
                      ? const TextHeightBehavior(
                          applyHeightToFirstAscent: true,
                          applyHeightToLastDescent: true,
                          leadingDistribution:
                              TextLeadingDistribution.proportional,
                        )
                      : null,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 32),
                MouseRegion(
                  onEnter: (_) => setState(() => _isHovering = true),
                  onExit: (_) => setState(() => _isHovering = false),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    transform: Matrix4.translationValues(
                      0,
                      _isHovering ? -3 : 0,
                      0,
                    ),
                    child: Material(
                      color: Colors.transparent,
                      child: InkWell(
                        onTap: () {
                          Navigator.pop(context); // Close dialog
                          Navigator.pushReplacement(
                            context,
                            MaterialPageRoute(
                              builder: (context) => AmbulanceSelectionScreen(
                                staffName: staffName,
                                staffRole: staffRole,
                              ),
                            ),
                          );
                        },
                        borderRadius: BorderRadius.circular(16),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 32,
                            vertical: 16,
                          ),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: _isHovering
                                  ? const [Colors.white, Color(0xFFE8F5E9)]
                                  : [
                                      Colors.white.withOpacity(0.9),
                                      Colors.white.withOpacity(0.7),
                                    ],
                            ),
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              AppText(
                                'ENTER DASHBOARD',
                                style: TextStyle(
                                  color: Color(0xFF00CC88),
                                  fontSize: 14,
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              SizedBox(width: 6),
                              Icon(
                                Icons.arrow_forward,
                                color: Color(0xFF00CC88),
                                size: 20,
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
          ),
        );
      },
    );
  }

  void _showSnackBar(String message, Color _) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withOpacity(0.2),
              ),
              child: const Icon(
                Icons.error_outline,
                color: Colors.white,
                size: 20,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: AppText(
                message,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
        backgroundColor: _warningAmber,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        margin: const EdgeInsets.all(16),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        elevation: 10,
      ),
    );
  }

  Widget _buildAnimatedBackground() {
    return Stack(
      children: [
        Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _backgroundGradient,
            ),
          ),
        ),
        Positioned(
          top: -140,
          left: -80,
          child: Container(
            width: 300,
            height: 300,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkMode ? _accentCyan : _primaryBlue).withOpacity(
                _isDarkMode ? 0.12 : 0.14,
              ),
            ),
          ),
        ),
        Positioned(
          bottom: -130,
          right: -60,
          child: Container(
            width: 280,
            height: 280,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkMode ? _primaryBlue : _accentCyan).withOpacity(
                _isDarkMode ? 0.1 : 0.12,
              ),
            ),
          ),
        ),
        Positioned(
          top: 190,
          right: -40,
          child: Container(
            width: 160,
            height: 160,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color:
                  (_isDarkMode
                          ? const Color(0xFF3E92CC)
                          : const Color(0xFF7EB7E5))
                      .withOpacity(_isDarkMode ? 0.08 : 0.1),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildLogoSection() {
    return AnimatedBuilder(
      animation: _pulseController,
      builder: (context, child) {
        final scale = 1.0 + _pulseController.value * 0.05;
        final glowOpacity = 0.36 + _pulseController.value * 0.24;
        final outerGlowColor = _isDarkMode
            ? _accentCyan
            : const Color(0xFF5A9FD6);
        final ringGradient = _isDarkMode
            ? <Color>[_primaryBlue, _secondaryBlue, _accentCyan]
            : <Color>[
                const Color(0xFF1D65AF),
                const Color(0xFF3D8ECC),
                const Color(0xFF74B6E2),
              ];
        final coreSurface = _isDarkMode
            ? <Color>[Colors.white, Colors.white.withOpacity(0.9)]
            : <Color>[const Color(0xFFFFFFFF), const Color(0xFFF3FAFF)];

        return Transform.scale(
          scale: scale,
          child: Container(
            width: 160,
            height: 160,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  outerGlowColor.withOpacity(glowOpacity),
                  ringGradient.first.withOpacity(glowOpacity * 0.58),
                  Colors.transparent,
                ],
                stops: const [0.1, 0.3, 0.8],
              ),
            ),
            child: Center(
              child: Container(
                width: 150,
                height: 150,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: ringGradient,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: outerGlowColor.withOpacity(
                        _isDarkMode ? 0.58 : 0.45,
                      ),
                      blurRadius: 30,
                      spreadRadius: 6,
                    ),
                    BoxShadow(
                      color:
                          (_isDarkMode ? Colors.black : const Color(0xFF7FA6C8))
                              .withOpacity(0.26),
                      blurRadius: 15,
                      offset: const Offset(0, 8),
                    ),
                  ],
                ),
                child: Center(
                  child: Container(
                    width: 135,
                    height: 135,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _isDarkMode
                          ? Colors.white
                          : const Color(0xFFF7FCFF),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.white.withOpacity(
                            _isDarkMode ? 0.9 : 0.7,
                          ),
                          blurRadius: 25,
                          spreadRadius: 4,
                        ),
                      ],
                    ),
                    child: ClipOval(
                      child: Container(
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LinearGradient(
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                            colors: coreSurface,
                          ),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(14),
                          child: Center(
                            child: Image.asset(
                              'assets/images/logo.png',
                              fit: BoxFit.contain,
                              width: 110,
                              height: 110,
                            ),
                          ),
                        ),
                      ),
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

  Widget _buildTitleSection() {
    return Column(
      children: [
        ShaderMask(
          shaderCallback: (bounds) => LinearGradient(
            colors: _isDarkMode
                ? const <Color>[
                    Color(0xFF0066CC),
                    Color(0xFF0099FF),
                    Color(0xFF00D4FF),
                  ]
                : const <Color>[
                    Color(0xFF0E5FAF),
                    Color(0xFF2A85CB),
                    Color(0xFF58AEE1),
                  ],
          ).createShader(bounds),
          child: AppText(
            "BELLOR",
            style: TextStyle(
              fontSize: 50,
              fontWeight: FontWeight.w900,
              letterSpacing: 2.2,
              height: 1,
            ),
            textAlign: TextAlign.center,
          ),
        ),
      ],
    );
  }

  Widget _buildInputField({
    required String label,
    required IconData icon,
    required TextEditingController controller,
    bool isPassword = false,
    bool hasError = false,
  }) {
    final useHindiTypography = context.isHindi;
    final validationErrorColor = _isDarkMode
        ? const Color(0xFFFF8A8A)
        : const Color(0xFFD32F2F);
    final fieldLabelColor = _isDarkMode
        ? (hasError ? const Color(0xFFFFB3B3) : Colors.white)
        : (hasError ? const Color(0xFFC62828) : const Color(0xFF234D74));
    final fieldTextColor = _isDarkMode ? Colors.white : const Color(0xFF163F66);
    final fieldHintColor = _isDarkMode
        ? Colors.white.withOpacity(0.6)
        : const Color(0xFF6D8AA7);
    final iconColor = _isDarkMode
        ? (hasError ? const Color(0xFFFFB3B3) : Colors.white.withOpacity(0.82))
        : (hasError ? const Color(0xFFC62828) : const Color(0xFF4A7197));

    return AnimatedBuilder(
      animation: _fieldRevealAnimation,
      builder: (context, child) {
        return Opacity(
          opacity: _fieldRevealAnimation.value,
          child: Transform.translate(
            offset: Offset(0, (1 - _fieldRevealAnimation.value) * 20),
            child: child,
          ),
        );
      },
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.only(left: 8, bottom: 8),
            child: Row(
              children: [
                Icon(icon, color: fieldLabelColor, size: 18),
                const SizedBox(width: 8),
                AppText(
                  label,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: fieldLabelColor,
                  ),
                ),
              ],
            ),
          ),
          TextField(
            controller: controller,
            obscureText: isPassword && !_isPasswordVisible,
            onChanged: (_) {
              if (_showRequiredFieldErrors) {
                setState(() {});
              }
            },
            style: TextStyle(
              fontSize: 16,
              color: fieldTextColor,
              fontWeight: FontWeight.w500,
              fontFamily: useHindiTypography ? 'Hind' : null,
              fontFamilyFallback: useHindiTypography
                  ? _hindiFontFallbacks
                  : null,
              height: useHindiTypography ? 1.36 : null,
              letterSpacing: useHindiTypography ? 0.0 : null,
              leadingDistribution: useHindiTypography
                  ? TextLeadingDistribution.proportional
                  : null,
            ),
            cursorColor: _accentCyan,
            decoration: InputDecoration(
              hintText: context.tr("Enter your ${label.toLowerCase()}"),
              hintStyle: TextStyle(
                color: useHindiTypography ? fieldTextColor : fieldHintColor,
                fontSize: 14,
                fontFamily: useHindiTypography ? 'Hind' : null,
                fontFamilyFallback: useHindiTypography
                    ? _hindiFontFallbacks
                    : null,
                height: useHindiTypography ? 1.36 : null,
                letterSpacing: useHindiTypography ? 0.0 : null,
                leadingDistribution: useHindiTypography
                    ? TextLeadingDistribution.proportional
                    : null,
              ),
              filled: true,
              fillColor: _fieldFillColor,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide.none,
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide(
                  color: hasError ? validationErrorColor : _fieldBorderColor,
                  width: hasError ? 1.8 : 1.2,
                ),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide(
                  color: hasError
                      ? validationErrorColor
                      : (_isDarkMode ? const Color(0xFF00D4FF) : _primaryBlue),
                  width: hasError ? 2.2 : 2.1,
                ),
              ),
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 20,
                vertical: 16,
              ),
              prefixIcon: Padding(
                padding: const EdgeInsets.only(left: 16, right: 12),
                child: Icon(
                  isPassword ? Icons.lock_outline : Icons.person_outline,
                  color: iconColor,
                  size: 20,
                ),
              ),
              suffixIcon: isPassword
                  ? Padding(
                      padding: const EdgeInsets.only(right: 16),
                      child: IconButton(
                        icon: Icon(
                          _isPasswordVisible
                              ? Icons.visibility
                              : Icons.visibility_off,
                          color: iconColor,
                          size: 20,
                        ),
                        onPressed: () {
                          setState(() {
                            _isPasswordVisible = !_isPasswordVisible;
                          });
                        },
                      ),
                    )
                  : null,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLoginButton() {
    final buttonGradient = _isHovering
        ? <Color>[
            const Color(0xFF066BCE),
            const Color(0xFF1E96DE),
            const Color(0xFF31B8E8),
          ]
        : <Color>[const Color(0xFF0066CC), const Color(0xFF1A87D8)];

    return MouseRegion(
      onEnter: (_) => setState(() => _isHovering = true),
      onExit: (_) => setState(() => _isHovering = false),
      child: GestureDetector(
        onTap: _isLoading ? null : _handleLogin,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          height: 56,
          width: double.infinity,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _isLoading
                  ? [Colors.grey[600]!, Colors.grey[700]!]
                  : buttonGradient,
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              if (!_isLoading)
                BoxShadow(
                  color: (_isDarkMode ? _primaryBlue : const Color(0xFF2D8DD8))
                      .withOpacity(_isHovering ? 0.55 : 0.38),
                  blurRadius: _isHovering ? 22 : 12,
                  offset: Offset(0, _isHovering ? 9 : 5),
                ),
            ],
          ),
          child: Material(
            color: Colors.transparent,
            borderRadius: BorderRadius.circular(16),
            child: InkWell(
              onTap: _isLoading ? null : _handleLogin,
              borderRadius: BorderRadius.circular(16),
              child: Center(
                child: _isLoading
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Colors.white,
                          ),
                        ),
                      )
                    : Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 16),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Flexible(
                              child: AppText(
                                "LOGIN",
                                style: const TextStyle(
                                  fontSize: 16,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.white,
                                  letterSpacing: 0.5,
                                ),
                                textAlign: TextAlign.center,
                              ),
                            ),
                            const SizedBox(width: 8),
                            const Icon(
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
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final screenHeight = MediaQuery.of(context).size.height;
    final isCompactHeight = screenHeight < 760;
    final contentVerticalPadding = isCompactHeight ? 16.0 : 22.0;
    final logoToTitleSpacing = isCompactHeight ? 22.0 : 28.0;
    final titleToFormSpacing = isCompactHeight ? 28.0 : 34.0;
    final formTopPadding = isCompactHeight ? 18.0 : 20.0;
    final formBottomPadding = isCompactHeight ? 18.0 : 20.0;
    final formCardGradient = _isDarkMode
        ? <Color>[Colors.white.withOpacity(0.1), Colors.white.withOpacity(0.04)]
        : <Color>[
            Colors.white.withOpacity(0.96),
            Colors.white.withOpacity(0.86),
          ];
    final formCardBorder = _isDarkMode
        ? _glassBorder
        : const Color(0xFFBCD3EA).withOpacity(0.95);
    final formCardShadow = _isDarkMode
        ? Colors.black.withOpacity(0.35)
        : const Color(0xFF7EA5C8).withOpacity(0.28);

    return Scaffold(
      // Keyboard aane par layout ko "squeeze" hone se bachane ke liye
      resizeToAvoidBottomInset: true,
      body: Stack(
        children: [
          _buildAnimatedBackground(),

          // AnimatedBuilder ko sirf content par lagayein, pure background par nahi
          AnimatedBuilder(
            animation: _masterAnimationController,
            builder: (context, child) {
              return Opacity(
                opacity: _fadeInAnimation.value,
                child: Transform.translate(
                  offset: Offset(0, _slideUpAnimation.value),
                  child: child,
                ),
              );
            },
            child: SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  // Bouncing scroll smooth feel deta hai
                  physics: const BouncingScrollPhysics(),
                  padding: EdgeInsets.symmetric(
                    horizontal: 28,
                    vertical: contentVerticalPadding,
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _buildLogoSection(),
                      SizedBox(height: logoToTitleSpacing),
                      _buildTitleSection(),
                      SizedBox(height: titleToFormSpacing),

                      // Inputs ko ek ConstrainedBox me rakhein taaki tablet/web pe zyada wide na ho
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 400),
                        child: Container(
                          padding: EdgeInsets.fromLTRB(
                            20,
                            formTopPadding,
                            20,
                            formBottomPadding,
                          ),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                              colors: formCardGradient,
                            ),
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(
                              color: formCardBorder,
                              width: 1.2,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: formCardShadow,
                                blurRadius: 18,
                                offset: const Offset(0, 8),
                              ),
                            ],
                          ),
                          child: Column(
                            children: [
                              _buildInputField(
                                label: "EMAIL OR PHONE",
                                icon: Icons.person,
                                controller: _usernameController,
                                hasError:
                                    _showRequiredFieldErrors &&
                                    _usernameController.text.trim().isEmpty,
                              ),
                              const SizedBox(height: 24),
                              _buildInputField(
                                label: "PASSWORD",
                                icon: Icons.lock,
                                controller: _passwordController,
                                isPassword: true,
                                hasError:
                                    _showRequiredFieldErrors &&
                                    _passwordController.text.trim().isEmpty,
                              ),
                              const SizedBox(height: 34),
                              _buildLoginButton(),
                            ],
                          ),
                        ),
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
