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
      _showSnackBar('Please enter both mobile no. and password', _warningAmber);
      return;
    }

    setState(() => _isLoading = true);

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
                  useHindiTypography
                      ? '🚑 प्रवेश स्वीकृत'
                      : '🚑 ACCESS GRANTED',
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
                                  fontSize: 16,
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

  void _showSnackBar(String message, Color color) {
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
        backgroundColor: color,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
        margin: const EdgeInsets.all(16),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        elevation: 10,
      ),
    );
  }

  Widget _buildAnimatedBackground() {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)],
        ),
      ),
    );
  }

  Widget _buildLogoSection() {
    return AnimatedBuilder(
      animation: _pulseController,
      builder: (context, child) {
        double scale = 1.0 + _pulseController.value * 0.05;
        double glowOpacity = 0.4 + _pulseController.value * 0.2;

        return Transform.scale(
          scale: scale,
          child: Container(
            width: 160,
            height: 160,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  _accentCyan.withOpacity(glowOpacity),
                  _primaryBlue.withOpacity(glowOpacity * 0.6),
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
                    colors: [_primaryBlue, _secondaryBlue, _accentCyan],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: _accentCyan.withOpacity(0.6),
                      blurRadius: 30,
                      spreadRadius: 6,
                    ),
                    BoxShadow(
                      color: Colors.black.withOpacity(0.2),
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
                      color: Colors.white,
                      boxShadow: [
                        BoxShadow(
                          color: Colors.white.withOpacity(0.9),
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
                            colors: [
                              Colors.white,
                              Colors.white.withOpacity(0.9),
                            ],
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
          shaderCallback: (bounds) => const LinearGradient(
            colors: [Color(0xFF0066CC), Color(0xFF0099FF), Color(0xFF00D4FF)],
          ).createShader(bounds),
          child: const AppText(
            "BELLOR",
            style: TextStyle(
              fontSize: 48,
              fontWeight: FontWeight.w900,
              letterSpacing: 2,
              height: 1,
            ),
            textAlign: TextAlign.center,
          ),
        ),
        const SizedBox(height: 8),
      ],
    );
  }

  Widget _buildInputField({
    required String label,
    required IconData icon,
    required TextEditingController controller,
    bool isPassword = false,
  }) {
    final useHindiTypography = context.isHindi;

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
                Icon(icon, color: Colors.white, size: 18),
                const SizedBox(width: 8),
                AppText(
                  label,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: Colors.white,
                  ),
                ),
              ],
            ),
          ),
          TextField(
            controller: controller,
            obscureText: isPassword && !_isPasswordVisible,
            style: TextStyle(
              fontSize: 16,
              color: Colors.white,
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
                color: useHindiTypography
                    ? const Color(0xFFE3E8F0)
                    : Colors.white.withOpacity(0.6),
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
              fillColor: _glassWhite,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide.none,
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide(color: _glassBorder, width: 1),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: const BorderSide(
                  color: Color(0xFF00D4FF),
                  width: 2,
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
                  color: Colors.white.withOpacity(0.8),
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
                          color: Colors.white.withOpacity(0.8),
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
                  ? [Colors.grey[700]!, Colors.grey[800]!]
                  : _isHovering
                  ? [_primaryBlue, _secondaryBlue, _accentCyan]
                  : [_primaryBlue, _secondaryBlue],
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              if (!_isLoading)
                BoxShadow(
                  color: _primaryBlue.withOpacity(_isHovering ? 0.6 : 0.4),
                  blurRadius: _isHovering ? 20 : 10,
                  offset: Offset(0, _isHovering ? 8 : 4),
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
                  padding: const EdgeInsets.symmetric(
                    horizontal: 32,
                    vertical: 20,
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      _buildLogoSection(),
                      const SizedBox(height: 32),
                      _buildTitleSection(),
                      const SizedBox(height: 40),

                      // Inputs ko ek ConstrainedBox me rakhein taaki tablet/web pe zyada wide na ho
                      ConstrainedBox(
                        constraints: const BoxConstraints(maxWidth: 400),
                        child: Column(
                          children: [
                            _buildInputField(
                              label: "EMAIL OR PHONE",
                              icon: Icons.person,
                              controller: _usernameController,
                            ),
                            const SizedBox(height: 24),
                            _buildInputField(
                              label: "PASSWORD",
                              icon: Icons.lock,
                              controller: _passwordController,
                              isPassword: true,
                            ),
                            const SizedBox(height: 40),
                            _buildLoginButton(),
                          ],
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
