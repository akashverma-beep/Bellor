import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'condition_selection_screen.dart';
import 'hospital_selection_screen.dart';

import 'package:ambulance_app/widgets/app_text.dart';

class EmergencyLevelScreen extends StatefulWidget {
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;

  const EmergencyLevelScreen({
    super.key,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
  });

  @override
  State<EmergencyLevelScreen> createState() => _EmergencyLevelScreenState();
}

class _EmergencyLevelScreenState extends State<EmergencyLevelScreen> {
  String? _selectedEmergencyType;
  bool _isHoveringRed = false;
  bool _isHoveringGreen = false;

  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _lightBg = Color(0xFFF5FAFF);
  static const Color _lightTextPrimary = Color(0xFF123B61);
  static const Color _lightTextSecondary = Color(0xFF4F6F8E);
  static const Color _lightBorder = Color(0xFFCFE0F2);

  static const List<String> _hindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  bool get _isDarkMode => Theme.of(context).brightness == Brightness.dark;
  bool get _isHindi => Localizations.localeOf(context).languageCode == 'hi';

  Color get _textPrimary => _isDarkMode ? Colors.white : _lightTextPrimary;
  Color get _textSecondary =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.74) : _lightTextSecondary;

  Color get _glassBorder => _isDarkMode
      ? Colors.white.withValues(alpha: 0.19)
      : _lightBorder.withValues(alpha: 0.95);

  List<Color> get _pageGradient => _isDarkMode
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFF7FBFF),
          const Color(0xFFEAF4FF),
          const Color(0xFFDCEEFF),
        ];

  String _emergencyDisplayLabel(String type) {
    if (type == 'RED') {
      return _isHindi ? '\u0917\u0902\u092d\u0940\u0930' : 'CRITICAL';
    }
    return _isHindi ? '\u0938\u093e\u092e\u093e\u0928\u094d\u092f' : 'NORMAL';
  }

  String _selectedEmergencyText(String type) {
    final label = _emergencyDisplayLabel(type);
    return _isHindi
        ? '$label \u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u091a\u0941\u0928\u093e \u0917\u092f\u093e'
        : '$label EMERGENCY SELECTED';
  }

  void _handleEmergencySelection(String type) {
    setState(() => _selectedEmergencyType = type);

    Future.delayed(const Duration(milliseconds: 220), () {
      _navigateToNextScreen(type);
    });
  }

  Future<void> _navigateToNextScreen(String type) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('emergency_type', type);

    // ignore: avoid_print
    print(
      'Emergency Data: {emergency_type: $type, ambulance_id: ${widget.selectedAmbulance['id']}, driver_id: ${widget.selectedDriver['id']}}',
    );

    if (!mounted) return;

    if (type == 'RED') {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ConditionSelectionScreen(
            emergencyType: 'RED',
            selectedAmbulance: widget.selectedAmbulance,
            selectedDriver: widget.selectedDriver,
            staffName: widget.staffName,
            staffRole: widget.staffRole,
          ),
        ),
      );
      return;
    }

    final Map<String, dynamic> dummyConditionForHeaderOnly = {
      'id': 'green_flow',
      'name': 'Green Flow',
      'icon': Icons.local_hospital,
      'color': _successGreen,
    };

    final selectedHospital = await Navigator.push<Map<String, dynamic>>(
      context,
      MaterialPageRoute(
        builder: (_) => HospitalSelectionScreen(
          emergencyType: 'GREEN',
          condition: dummyConditionForHeaderOnly,
          selectedAmbulance: widget.selectedAmbulance,
          selectedDriver: widget.selectedDriver,
          staffName: widget.staffName,
          staffRole: widget.staffRole,
          patientData: null,
        ),
      ),
    );

    if (!mounted) return;

    if (selectedHospital != null) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ConditionSelectionScreen(
            emergencyType: 'GREEN',
            selectedAmbulance: widget.selectedAmbulance,
            selectedDriver: widget.selectedDriver,
            staffName: widget.staffName,
            staffRole: widget.staffRole,
            selectedHospital: selectedHospital,
          ),
        ),
      );
    }
  }

  Widget _buildEmergencyCard({
    required String type,
    required Color color,
    required bool isSelected,
    required bool isHovering,
    required double size,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: MouseRegion(
        onEnter: (_) => setState(() {
          if (type == 'RED') {
            _isHoveringRed = true;
          } else {
            _isHoveringGreen = true;
          }
        }),
        onExit: (_) => setState(() {
          if (type == 'RED') {
            _isHoveringRed = false;
          } else {
            _isHoveringGreen = false;
          }
        }),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOutCubic,
          width: size,
          height: size,
          margin: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: RadialGradient(
              center: const Alignment(-0.22, -0.24),
              radius: 0.92,
              colors: isSelected
                  ? <Color>[
                      color.withValues(alpha: 0.96),
                      color.withValues(alpha: 0.76),
                      color.withValues(alpha: 0.42),
                    ]
                  : isHovering
                  ? <Color>[
                      color.withValues(alpha: 0.88),
                      color.withValues(alpha: 0.62),
                      color.withValues(alpha: 0.32),
                    ]
                  : <Color>[
                      color.withValues(alpha: 0.82),
                      color.withValues(alpha: 0.55),
                      color.withValues(alpha: 0.22),
                    ],
            ),
            border: Border.all(
              color: isSelected
                  ? Colors.white.withValues(alpha: 0.88)
                  : Colors.white.withValues(alpha: 0.36),
              width: isSelected ? 4 : 2,
            ),
            boxShadow: <BoxShadow>[
              BoxShadow(
                color: color.withValues(alpha: isSelected ? 0.56 : 0.34),
                blurRadius: isSelected ? 34 : 22,
                spreadRadius: isSelected ? 6 : 3,
                offset: const Offset(0, 11),
              ),
            ],
          ),
          child: Padding(
            padding: EdgeInsets.all(size * 0.1),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: <Widget>[
                  Icon(
                    type == 'RED' ? Icons.emergency : Icons.medical_services,
                    color: Colors.white,
                    size: size * 0.28,
                  ),
                  SizedBox(height: size * 0.06),
                  AppText(
                    _emergencyDisplayLabel(type),
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: _isHindi ? size * 0.12 : size * 0.14,
                      fontWeight: FontWeight.w800,
                      letterSpacing: _isHindi ? 0.0 : 1.5,
                      fontFamily: _isHindi ? 'Hind' : null,
                      fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                      height: _isHindi ? 1.34 : null,
                      leadingDistribution: _isHindi
                          ? TextLeadingDistribution.proportional
                          : null,
                    ),
                  ),
                  if (isSelected) ...<Widget>[
                    SizedBox(height: size * 0.045),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 12,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(color: Colors.white.withValues(alpha: 0.7)),
                      ),
                      child: AppText(
                        _isHindi ? '\u091a\u092f\u0928\u093f\u0924' : 'SELECTED',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.8,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTitle() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 18),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: _isDarkMode
              ? <Color>[
                  Colors.white.withValues(alpha: 0.08),
                  Colors.white.withValues(alpha: 0.03),
                ]
              : <Color>[
                  Colors.white.withValues(alpha: 0.97),
                  Colors.white.withValues(alpha: 0.86),
                ],
        ),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: _glassBorder, width: 1.2),
        boxShadow: <BoxShadow>[
          BoxShadow(
            color: (_isDarkMode ? Colors.black : const Color(0xFF88ADCF))
                .withValues(alpha: _isDarkMode ? 0.28 : 0.2),
            blurRadius: 16,
            offset: const Offset(0, 7),
          ),
        ],
      ),
      child: Column(
        children: <Widget>[
          FittedBox(
            fit: BoxFit.scaleDown,
            child: AppText(
              _isHindi
                  ? '\u0906\u092a\u093e\u0924 \u0938\u094d\u0924\u0930'
                  : 'Emergency Level',
              style: TextStyle(
                color: _textPrimary,
                fontSize: _isHindi ? 30 : 32,
                fontWeight: FontWeight.w800,
                letterSpacing: _isHindi ? 0.0 : 0.8,
                fontFamily: _isHindi ? 'Hind' : null,
                fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                height: _isHindi ? 1.34 : null,
                leadingDistribution: _isHindi
                    ? TextLeadingDistribution.proportional
                    : null,
              ),
            ),
          ),
          const SizedBox(height: 10),
          Container(
            width: 210,
            height: 3,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(3),
              gradient: LinearGradient(
                colors: <Color>[
                  _emergencyRed.withValues(alpha: 0.75),
                  _accentCyan.withValues(alpha: 0.7),
                  _successGreen.withValues(alpha: 0.7),
                ],
              ),
            ),
          ),
          const SizedBox(height: 11),
          FittedBox(
            fit: BoxFit.scaleDown,
            child: AppText(
              _isHindi
                  ? '\u0906\u092a\u093e\u0924\u0915\u093e\u0932 \u092a\u094d\u0930\u0915\u093e\u0930 \u091a\u0941\u0928\u0947\u0902'
                  : 'Select emergency type',
              strutStyle: _isHindi
                  ? const StrutStyle(
                      fontFamily: 'Hind',
                      fontFamilyFallback: _hindiFontFallbacks,
                      height: 1.38,
                      leading: 0.1,
                      forceStrutHeight: false,
                    )
                  : null,
              style: TextStyle(
                color: _textSecondary,
                fontSize: _isHindi ? 17 : 15.5,
                fontWeight: FontWeight.w600,
                fontFamily: _isHindi ? 'Hind' : null,
                fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                height: _isHindi ? 1.38 : null,
                letterSpacing: _isHindi ? 0.0 : 0.25,
                leadingDistribution: _isHindi
                    ? TextLeadingDistribution.proportional
                    : null,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSelectionStatus() {
    final bool isRed = _selectedEmergencyType == 'RED';

    return Container(
      margin: const EdgeInsets.only(top: 18),
      padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
      decoration: BoxDecoration(
        color: (isRed ? _emergencyRed : _successGreen).withValues(alpha: 
          _isDarkMode ? 0.12 : 0.1,
        ),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: (isRed ? _emergencyRed : _successGreen).withValues(alpha: 0.8),
          width: 1.2,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            Icons.check_circle,
            color: isRed ? _emergencyRed : _successGreen,
            size: 18,
          ),
          const SizedBox(width: 10),
          Flexible(
            child: AppText(
              _selectedEmergencyText(_selectedEmergencyType!),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: _isDarkMode ? Colors.white : _lightTextPrimary,
                fontSize: 12.5,
                fontWeight: FontWeight.w600,
                fontFamily: _isHindi ? 'Hind' : null,
                fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                height: _isHindi ? 1.34 : null,
                letterSpacing: _isHindi ? 0.0 : null,
                leadingDistribution: _isHindi
                    ? TextLeadingDistribution.proportional
                    : null,
              ),
            ),
          ),
          const SizedBox(width: 10),
          SizedBox(
            width: 17,
            height: 17,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: isRed ? _emergencyRed : _successGreen,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBackgroundDecorations() {
    return Stack(
      children: <Widget>[
        Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _pageGradient,
            ),
          ),
        ),
        Positioned(
          top: -120,
          left: -80,
          child: Container(
            width: 270,
            height: 270,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkMode ? _accentCyan : _primaryBlue).withValues(alpha: 
                _isDarkMode ? 0.1 : 0.12,
              ),
            ),
          ),
        ),
        Positioned(
          bottom: -130,
          right: -70,
          child: Container(
            width: 300,
            height: 300,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkMode ? _primaryBlue : _accentCyan).withValues(alpha: 
                _isDarkMode ? 0.08 : 0.11,
              ),
            ),
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final double screenWidth = MediaQuery.of(context).size.width;
    final bool useWideLayout = screenWidth >= 760;

    return Scaffold(
      backgroundColor: _isDarkMode ? _darkBg : _lightBg,
      body: Stack(
        children: <Widget>[
          _buildBackgroundDecorations(),
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                20, 16, 20,
                12 + MediaQuery.of(context).padding.bottom,
              ),
              child: Column(
                children: <Widget>[
                  _buildTitle(),
                  const SizedBox(height: 4),
                  Expanded(
                    child: LayoutBuilder(
                      builder: (context, constraints) {
                        // Subtract vertical margins (8*2 per card = 32 total for 2 cards)
                        final double mobileCardSize =
                            ((constraints.maxHeight - 32) / 2)
                                .clamp(120.0, 240.0)
                                .toDouble();
                        final double cardSize = useWideLayout
                            ? (screenWidth >= 980 ? 230 : 210)
                            : mobileCardSize;

                        return SizedBox(
                          width: double.infinity,
                          child: useWideLayout
                              ? Row(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: <Widget>[
                                    _buildEmergencyCard(
                                      type: 'RED',
                                      color: _emergencyRed,
                                      isSelected:
                                          _selectedEmergencyType == 'RED',
                                      isHovering: _isHoveringRed,
                                      size: cardSize,
                                      onTap: () =>
                                          _handleEmergencySelection('RED'),
                                    ),
                                    const SizedBox(width: 30),
                                    _buildEmergencyCard(
                                      type: 'GREEN',
                                      color: _successGreen,
                                      isSelected:
                                          _selectedEmergencyType == 'GREEN',
                                      isHovering: _isHoveringGreen,
                                      size: cardSize,
                                      onTap: () =>
                                          _handleEmergencySelection('GREEN'),
                                    ),
                                  ],
                                )
                              : Column(
                                  mainAxisAlignment:
                                      MainAxisAlignment.center,
                                  children: <Widget>[
                                    _buildEmergencyCard(
                                      type: 'RED',
                                      color: _emergencyRed,
                                      isSelected:
                                          _selectedEmergencyType == 'RED',
                                      isHovering: _isHoveringRed,
                                      size: cardSize,
                                      onTap: () =>
                                          _handleEmergencySelection('RED'),
                                    ),
                                    _buildEmergencyCard(
                                      type: 'GREEN',
                                      color: _successGreen,
                                      isSelected:
                                          _selectedEmergencyType == 'GREEN',
                                      isHovering: _isHoveringGreen,
                                      size: cardSize,
                                      onTap: () =>
                                          _handleEmergencySelection('GREEN'),
                                    ),
                                  ],
                                ),
                        );
                      },
                    ),
                  ),
                  if (_selectedEmergencyType != null) _buildSelectionStatus(),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

