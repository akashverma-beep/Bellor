import 'dart:async';
import 'package:flutter/material.dart';
import '../services/ambulance_api.dart';
import '../services/driver_api.dart';

import 'emergency_level_screen.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/localization/language_scope.dart';

class AmbulanceSelectionScreen extends StatefulWidget {
  final String staffName;
  final String staffRole;

  const AmbulanceSelectionScreen({
    super.key,
    required this.staffName,
    required this.staffRole,
  });

  @override
  State<AmbulanceSelectionScreen> createState() =>
      _AmbulanceSelectionScreenState();
}

class _AmbulanceSelectionScreenState extends State<AmbulanceSelectionScreen>
    with TickerProviderStateMixin {
  // Animation Controllers
  late AnimationController _fadeController;
  late AnimationController _slideController;
  late AnimationController _textGlowController;

  // Animations
  late Animation<double> _fadeInAnimation;
  late Animation<Offset> _slideUpAnimation;
  late Animation<double> _textGlowAnimation;

  // Selected values
  Map<String, dynamic>? _selectedAmbulance;
  Map<String, dynamic>? _selectedDriver;

  // Search controllers
  final TextEditingController _ambulanceSearchController =
      TextEditingController();
  final TextEditingController _driverSearchController = TextEditingController();
  final FocusNode _ambulanceSearchFocus = FocusNode();
  final FocusNode _driverSearchFocus = FocusNode();
  // Debounce timers
  Timer? _ambulanceSearchDebounce;
  Timer? _driverSearchDebounce;
  static const Duration _searchDebounceDuration = Duration(milliseconds: 300);

  // Dropdown states
  bool _isAmbulanceDropdownOpen = false;
  bool _isDriverDropdownOpen = false;

  // Full + Filtered lists
  List<Map<String, dynamic>> _allAmbulances = [];
  List<Map<String, dynamic>> _filteredAmbulances = [];
  List<Map<String, dynamic>> _allDrivers = [];
  List<Map<String, dynamic>> _filteredDrivers = [];

  bool _isHovering = false;
  bool _showSelectionErrors = false;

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
  static const List<String> _hindiFontFallbacks = <String>[
    'Noto Sans Devanagari',
    'Hind',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  bool get _isDarkMode => Theme.of(context).brightness == Brightness.dark;
  Color get _textPrimary => _isDarkMode ? Colors.white : _lightTextPrimary;
  Color get _textSecondary =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.72) : _lightTextSecondary;
  Color get _glassWhite => _isDarkMode
      ? Colors.white.withValues(alpha: 0.08)
      : Colors.white.withValues(alpha: 0.9);
  Color get _glassBorder => _isDarkMode
      ? Colors.white.withValues(alpha: 0.19)
      : _lightBorder.withValues(alpha: 0.95);
  Color get _dropdownPanelColor =>
      _isDarkMode ? _cardBg.withValues(alpha: 0.95) : _lightCardBg.withValues(alpha: 0.97);
  Color get _mutedHint => _isDarkMode
      ? Colors.white.withValues(alpha: 0.6)
      : _lightTextSecondary.withValues(alpha: 0.9);
  Color get _iconTone =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.82) : const Color(0xFF3E678E);
  Color get _validationErrorColor =>
      _isDarkMode ? const Color(0xFFFF8A8A) : const Color(0xFFD32F2F);
  Color get _cardShadowColor => _isDarkMode
      ? Colors.black.withValues(alpha: 0.2)
      : const Color(0xFF7EA5C8).withValues(alpha: 0.2);
  List<Color> get _backgroundGradient => _isDarkMode
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFF7FBFF),
          const Color(0xFFEAF4FF),
          const Color(0xFFDCEEFF),
        ];

  @override
  void initState() {
    super.initState();

    // Animation controllers
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _slideController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _textGlowController = AnimationController(
      duration: const Duration(milliseconds: 2000),
      vsync: this,
    )..repeat(reverse: true);

    // Define animations
    _fadeInAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOutCubic),
    );

    _slideUpAnimation =
        Tween<Offset>(begin: const Offset(0, 0.1), end: Offset.zero).animate(
          CurvedAnimation(parent: _slideController, curve: Curves.easeOutBack),
        );

    _textGlowAnimation = Tween<double>(begin: 0.8, end: 1.2).animate(
      CurvedAnimation(parent: _textGlowController, curve: Curves.easeInOutSine),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Fetch data from API
    _loadAmbulancesAndDrivers();

    _ambulanceSearchFocus.addListener(() {
      if (!_ambulanceSearchFocus.hasFocus) {
        if (_ambulanceSearchController.text.isEmpty) {
          // Close dropdown when search loses focus and is empty
          if (_isAmbulanceDropdownOpen) {
            _toggleAmbulanceDropdown();
          }
        }
      }
    });

    _driverSearchFocus.addListener(() {
      if (!_driverSearchFocus.hasFocus) {
        if (_driverSearchController.text.isEmpty) {
          // Close dropdown when search loses focus and is empty
          if (_isDriverDropdownOpen) {
            _toggleDriverDropdown();
          }
        }
      }
    });
  }

  Future<void> _loadAmbulancesAndDrivers() async {
    try {
      final ambulances = await AmbulanceApi.getAmbulances(onlyAvailable: true);
      final drivers = await DriverApi.getDrivers(onlyAvailable: true);

      setState(() {
        _allAmbulances = List<Map<String, dynamic>>.from(ambulances);
        _filteredAmbulances = List<Map<String, dynamic>>.from(ambulances);
        _allDrivers = List<Map<String, dynamic>>.from(drivers);
        _filteredDrivers = List<Map<String, dynamic>>.from(drivers);
      });
    } catch (e) {
      _showSnackBar('Failed to load data: $e', _warningAmber);
    }
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _textGlowController.dispose();
    _ambulanceSearchController.dispose();
    _driverSearchController.dispose();
    _ambulanceSearchFocus.dispose();
    _driverSearchFocus.dispose();
    _ambulanceSearchDebounce?.cancel();
    _driverSearchDebounce?.cancel();
    super.dispose();
  }

  // Clear search text with proper focus handling
  void _clearAmbulanceSearch() {
    _ambulanceSearchController.clear();
    _filterAmbulances('');
    // Keep focus on search field after clearing
    if (_isAmbulanceDropdownOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _ambulanceSearchFocus.requestFocus();
        }
      });
    }
  }

  void _clearDriverSearch() {
    _driverSearchController.clear();
    _filterDrivers('');
    // Keep focus on search field after clearing
    if (_isDriverDropdownOpen) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _driverSearchFocus.requestFocus();
        }
      });
    }
  }

  void _handleContinue() {
    if (_selectedAmbulance == null || _selectedDriver == null) {
      setState(() {
        _showSelectionErrors = true;
      });
      _showSnackBar(context.tr('select ambulance & driver'), _warningAmber);
      return;
    }

    // Navigate to Emergency Level Screen
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => EmergencyLevelScreen(
          selectedAmbulance: _selectedAmbulance!,
          selectedDriver: _selectedDriver!,
          staffName: widget.staffName,
          staffRole: widget.staffRole,
        ),
      ),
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
                color: Colors.white.withValues(alpha: 0.2),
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

  void _filterAmbulances(String query) {
    final q = query.toLowerCase().trim();
    setState(() {
      if (q.isEmpty) {
        _filteredAmbulances = List<Map<String, dynamic>>.from(_allAmbulances);
      } else {
        _filteredAmbulances = _allAmbulances.where((a) {
          final number = (a['number'] ?? '').toString().toLowerCase();
          final type = (a['type'] ?? '').toString().toLowerCase();
          final reg = (a['registration'] ?? '').toString().toLowerCase();
          return number.contains(q) || type.contains(q) || reg.contains(q);
        }).toList();
      }
    });
  }

  void _filterDrivers(String query) {
    final q = query.toLowerCase().trim();
    setState(() {
      if (q.isEmpty) {
        _filteredDrivers = List<Map<String, dynamic>>.from(_allDrivers);
      } else {
        _filteredDrivers = _allDrivers.where((d) {
          final name = (d['name'] ?? '').toString().toLowerCase();
          final phone = (d['phone'] ?? '').toString().toLowerCase();
          final license = (d['license'] ?? '').toString().toLowerCase();
          return name.contains(q) || phone.contains(q) || license.contains(q);
        }).toList();
      }
    });
  }

  IconData _iconFromName(dynamic iconValue) {
    if (iconValue is IconData) return iconValue;
    final String name = (iconValue ?? '').toString();
    const Map<String, IconData> iconMap = {
      'local_hospital': Icons.local_hospital,
      'ambulance': Icons.local_hospital,
      'directions_car': Icons.directions_car,
      'local_shipping': Icons.local_shipping,
      'medical_services': Icons.medical_services,
    };
    return iconMap[name] ?? Icons.local_hospital;
  }

  // Debounced handlers with improved performance
  void _onAmbulanceSearchChanged(String query) {
    // Cancel previous timer
    _ambulanceSearchDebounce?.cancel();

    // If query is empty, filter immediately
    if (query.isEmpty) {
      _filterAmbulances(query);
      return;
    }

    // Use a timer for debouncing with a delay
    _ambulanceSearchDebounce = Timer(_searchDebounceDuration, () {
      if (mounted) {
        _filterAmbulances(query);
      }
    });
  }

  void _onDriverSearchChanged(String query) {
    // Cancel previous timer
    _driverSearchDebounce?.cancel();

    // If query is empty, filter immediately
    if (query.isEmpty) {
      _filterDrivers(query);
      return;
    }

    // Use a timer for debouncing with a delay
    _driverSearchDebounce = Timer(_searchDebounceDuration, () {
      if (mounted) {
        _filterDrivers(query);
      }
    });
  }

  // Toggle methods for dropdowns
  void _toggleAmbulanceDropdown() {
    setState(() {
      _isAmbulanceDropdownOpen = !_isAmbulanceDropdownOpen;
      if (_isAmbulanceDropdownOpen) {
        _isDriverDropdownOpen = false;

        // Don't automatically open keyboard
        // Let user tap on search field if they want to search
      } else {
        _ambulanceSearchFocus.unfocus();
        _ambulanceSearchController.clear();
        _filterAmbulances('');
      }
    });
  }

  void _toggleDriverDropdown() {
    setState(() {
      _isDriverDropdownOpen = !_isDriverDropdownOpen;
      if (_isDriverDropdownOpen) {
        _isAmbulanceDropdownOpen = false;

        // Don't automatically open keyboard
        // Let user tap on search field if they want to search
      } else {
        _driverSearchFocus.unfocus();
        _driverSearchController.clear();
        _filterDrivers('');
      }
    });
  }

  // Handle search field tap with smooth keyboard opening
  void _handleAmbulanceSearchTap() {
    // Request focus after a small delay to avoid hang
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _isAmbulanceDropdownOpen) {
        _ambulanceSearchFocus.requestFocus();
      }
    });
  }

  void _handleDriverSearchTap() {
    // Request focus after a small delay to avoid hang
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && _isDriverDropdownOpen) {
        _driverSearchFocus.requestFocus();
      }
    });
  }

  Widget _buildHeader() {
    final useHindiTypography = context.isHindi;

    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 20),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _isDarkMode
                  ? <Color>[
                      _primaryBlue.withValues(alpha: 0.25),
                      _accentCyan.withValues(alpha: 0.15),
                      _darkBg.withValues(alpha: 0.1),
                    ]
                  : <Color>[
                      Colors.white.withValues(alpha: 0.96),
                      const Color(0xFFE9F5FF),
                      const Color(0xFFD8ECFF),
                    ],
              stops: const [0.0, 0.5, 1.0],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 2.0),
            boxShadow: [
              BoxShadow(
                color: (_isDarkMode ? _primaryBlue : const Color(0xFF6EA8D6))
                    .withValues(alpha: _isDarkMode ? 0.3 : 0.26),
                blurRadius: 20,
                offset: const Offset(0, 8),
                spreadRadius: 2,
              ),
              BoxShadow(
                color: (_isDarkMode ? Colors.black : const Color(0xFF90B6D8))
                    .withValues(alpha: _isDarkMode ? 0.2 : 0.16),
                blurRadius: _isDarkMode ? 30 : 24,
                offset: Offset(0, _isDarkMode ? 15 : 10),
              ),
            ],
          ),
          child: Row(
            children: [
              // Animated Ambulance Icon
              AnimatedContainer(
                duration: const Duration(milliseconds: 500),
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: _isDarkMode
                        ? <Color>[
                            _primaryBlue.withValues(alpha: 0.95),
                            _secondaryBlue.withValues(alpha: 0.85),
                            _accentCyan.withValues(alpha: 0.7),
                          ]
                        : const <Color>[
                            Color(0xFF1D65AF),
                            Color(0xFF3D8ECC),
                            Color(0xFF74B6E2),
                          ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color:
                          (_isDarkMode ? _primaryBlue : const Color(0xFF4A91CA))
                              .withValues(alpha: _isDarkMode ? 0.5 : 0.38),
                      blurRadius: 15,
                      offset: const Offset(0, 4),
                      spreadRadius: 2,
                    ),
                    BoxShadow(
                      color:
                          (_isDarkMode ? Colors.black : const Color(0xFF6D97BC))
                              .withValues(alpha: 0.18),
                      blurRadius: 10,
                      offset: const Offset(0, 2),
                    ),
                  ],
                  border: Border.all(
                    color: _isDarkMode
                        ? Colors.white.withValues(alpha: 0.3)
                        : Colors.white.withValues(alpha: 0.76),
                    width: 1.5,
                  ),
                ),
                child: const Icon(
                  Icons.local_hospital_rounded,
                  color: Colors.white,
                  size: 26,
                ),
              ),
              const SizedBox(width: 18),

              // Staff Info with Enhanced Design
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    // Top Badge
                    Align(
                      alignment: Alignment.centerLeft,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: _isDarkMode
                                ? <Color>[
                                    _primaryBlue.withValues(alpha: 0.3),
                                    _accentCyan.withValues(alpha: 0.2),
                                  ]
                                : <Color>[
                                    const Color(0xFF2D6FB3).withValues(alpha: 0.16),
                                    const Color(0xFF86C8ED).withValues(alpha: 0.22),
                                  ],
                          ),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: _isDarkMode
                                ? _accentCyan.withValues(alpha: 0.42)
                                : const Color(0xFF8DB8DB).withValues(alpha: 0.9),
                            width: 1,
                          ),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.verified_rounded,
                              color: _accentCyan,
                              size: 14,
                            ),
                            const SizedBox(width: 6),
                            AppText(
                              'AMBULANCE STAFF',
                              textHeightBehavior: useHindiTypography
                                  ? const TextHeightBehavior(
                                      applyHeightToFirstAscent: true,
                                      applyHeightToLastDescent: true,
                                      leadingDistribution:
                                          TextLeadingDistribution.proportional,
                                    )
                                  : null,
                              strutStyle: useHindiTypography
                                  ? const StrutStyle(
                                      fontFamily: 'Mukta',
                                      fontFamilyFallback: <String>[
                                        'NotoSansDevanagari',
                                        'Hind',
                                      ],
                                      height: 1.06,
                                      leading: 0.0,
                                      forceStrutHeight: true,
                                    )
                                  : null,
                              style: TextStyle(
                                color: _isDarkMode
                                    ? const Color(0xFFD8E4F1)
                                    : _lightTextPrimary,
                                fontSize: useHindiTypography ? 14 : 9,
                                fontWeight: FontWeight.w900,
                                letterSpacing: useHindiTypography ? 0.0 : 1.5,
                                height: useHindiTypography ? 1.06 : 1.0,
                                fontFamily: useHindiTypography ? 'Mukta' : null,
                                fontFamilyFallback: useHindiTypography
                                    ? const <String>[
                                        'NotoSansDevanagari',
                                        'Hind',
                                      ]
                                    : null,
                                leadingDistribution: useHindiTypography
                                    ? TextLeadingDistribution.proportional
                                    : TextLeadingDistribution.even,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 10),

                    // Staff Name with Glow Effect
                    AnimatedBuilder(
                      animation: _textGlowController,
                      builder: (context, child) {
                        return AppText(
                          widget.staffName.toUpperCase(),
                          style: TextStyle(
                            color: _isDarkMode
                                ? Colors.white
                                : _lightTextPrimary,
                            fontSize: 24,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                            height: 1.1,
                            shadows: _isDarkMode
                                ? [
                                    Shadow(
                                      color: _accentCyan.withValues(alpha: 
                                        0.5 * _textGlowAnimation.value,
                                      ),
                                      blurRadius: 15,
                                      offset: const Offset(0, 0),
                                    ),
                                    Shadow(
                                      color: _primaryBlue.withValues(alpha: 
                                        0.3 * _textGlowAnimation.value,
                                      ),
                                      blurRadius: 10,
                                    ),
                                  ]
                                : [
                                    Shadow(
                                      color: _primaryBlue.withValues(alpha: 
                                        0.22 * _textGlowAnimation.value,
                                      ),
                                      blurRadius: 8,
                                    ),
                                  ],
                          ),
                        );
                      },
                    ),

                    // Role Info (if available)
                    // if (widget.staffRole.isNotEmpty)
                    //   Padding(
                    //     padding: const EdgeInsets.only(top: 6),
                    //     child: Row(
                    //       children: [
                    //         Container(
                    //           width: 6,
                    //           height: 6,
                    //           decoration: BoxDecoration(
                    //             shape: BoxShape.circle,
                    //             color: _successGreen,
                    //             boxShadow: [
                    //               BoxShadow(
                    //                 color: _successGreen.withValues(alpha: 0.6),
                    //                 blurRadius: 4,
                    //               ),
                    //             ],
                    //           ),
                    //         ),
                    //         const SizedBox(width: 8),
                    //         AppText(
                    //           widget.staffRole,
                    //           style: TextStyle(
                    //             color: Colors.white.withValues(alpha: 0.8),
                    //             fontSize: 13,
                    //             fontWeight: FontWeight.w600,
                    //             fontStyle: FontStyle.italic,
                    //           ),
                    //         ),
                    //       ],
                    //     ),
                    //   ),
                  ],
                ),
              ),

              // Emergency Icon with Pulsing Animation
              AnimatedBuilder(
                animation: _textGlowController,
                builder: (context, child) {
                  return Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: RadialGradient(
                        colors: [
                          _emergencyRed.withValues(alpha: 
                            0.8 * _textGlowAnimation.value,
                          ),
                          _emergencyRed.withValues(alpha: 
                            0.3 * _textGlowAnimation.value,
                          ),
                          _emergencyRed.withValues(alpha: 
                            0.1 * _textGlowAnimation.value,
                          ),
                        ],
                        stops: const [0.0, 0.6, 1.0],
                      ),
                      border: Border.all(
                        color: _emergencyRed.withValues(alpha: 
                          0.5 * _textGlowAnimation.value,
                        ),
                        width: 2,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: _emergencyRed.withValues(alpha: 
                            0.4 * _textGlowAnimation.value,
                          ),
                          blurRadius: 15,
                          spreadRadius: 2,
                        ),
                      ],
                    ),
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        // Outer Pulse Ring
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: Colors.white.withValues(alpha: 
                                0.2 * _textGlowAnimation.value,
                              ),
                              width: 1.5,
                            ),
                          ),
                        ),
                        // Emergency Icon
                        const Icon(
                          Icons.emergency_rounded,
                          color: Colors.white,
                          size: 22,
                        ),
                      ],
                    ),
                  );
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionTitle() {
    final useHindiTypography = context.isHindi;
    final sectionTitle = useHindiTypography
        ? '\u090f\u092e\u094d\u092c\u0941\u0932\u0947\u0902\u0938 \u090f\u0935\u0902 \u091a\u093e\u0932\u0915 \u091a\u0941\u0928\u0947\u0902'
        : 'Select Ambulance & Driver';

    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            AnimatedBuilder(
              animation: _textGlowController,
              builder: (context, child) {
                return Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 16,
                  ),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: _isDarkMode
                          ? <Color>[
                              _primaryBlue.withValues(alpha: 
                                0.15 * _textGlowAnimation.value,
                              ),
                              _accentCyan.withValues(alpha: 
                                0.08 * _textGlowAnimation.value,
                              ),
                            ]
                          : <Color>[
                              const Color(
                                0xFF2D6FB3,
                              ).withValues(alpha: 0.14 * _textGlowAnimation.value),
                              const Color(
                                0xFF86C8ED,
                              ).withValues(alpha: 0.15 * _textGlowAnimation.value),
                            ],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: _isDarkMode
                          ? _accentCyan.withValues(alpha: 
                              0.3 * _textGlowAnimation.value,
                            )
                          : const Color(0xFF8DB8DB).withValues(alpha: 
                              (0.88 * _textGlowAnimation.value)
                                  .clamp(0.0, 1.0)
                                  .toDouble(),
                            ),
                      width: 1.5,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color:
                            (_isDarkMode
                                    ? _accentCyan
                                    : const Color(0xFF6EA8D6))
                                .withValues(alpha: 0.2 * _textGlowAnimation.value),
                        blurRadius: _isDarkMode ? 15 : 12,
                        spreadRadius: 2,
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LinearGradient(
                            colors: _isDarkMode
                                ? <Color>[
                                    _primaryBlue.withValues(alpha: 0.9),
                                    _secondaryBlue.withValues(alpha: 0.7),
                                  ]
                                : const <Color>[
                                    Color(0xFF2D6FB3),
                                    Color(0xFF5CA7E0),
                                  ],
                          ),
                          boxShadow: [
                            BoxShadow(
                              color:
                                  (_isDarkMode
                                          ? _primaryBlue
                                          : const Color(0xFF5A9FD6))
                                      .withValues(alpha: 
                                        0.4 * _textGlowAnimation.value,
                                      ),
                              blurRadius: 10,
                            ),
                          ],
                        ),
                        child: const Icon(
                          Icons.arrow_drop_down_circle_rounded,
                          color: Colors.white,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: FittedBox(
                          fit: BoxFit.scaleDown,
                          alignment: Alignment.centerLeft,
                          child: AppText(
                            sectionTitle,
                            maxLines: 1,
                            softWrap: false,
                            overflow: TextOverflow.visible,
                            style: TextStyle(
                              color: _textPrimary,
                              fontSize: useHindiTypography ? 20 : 22,
                              fontWeight: useHindiTypography
                                  ? FontWeight.w700
                                  : FontWeight.w900,
                              letterSpacing: useHindiTypography ? 0.0 : 0.3,
                              height: useHindiTypography ? 1.34 : 1.2,
                              fontFamily: useHindiTypography
                                  ? 'Noto Sans Devanagari'
                                  : null,
                              fontFamilyFallback: useHindiTypography
                                  ? _hindiFontFallbacks
                                  : null,
                              leadingDistribution: useHindiTypography
                                  ? TextLeadingDistribution.proportional
                                  : null,
                              shadows: useHindiTypography || !_isDarkMode
                                  ? null
                                  : [
                                      Shadow(
                                        color: _accentCyan.withValues(alpha: 
                                          0.5 * _textGlowAnimation.value,
                                        ),
                                        blurRadius: 10,
                                      ),
                                    ],
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                );
              },
            ),
            const SizedBox(height: 8),
            Container(
              height: 3,
              decoration: BoxDecoration(
                gradient: LinearGradient(colors: [_primaryBlue, _accentCyan]),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAmbulanceDropdown() {
    final useHindiTypography = context.isHindi;
    final showAmbulanceError =
        _showSelectionErrors && _selectedAmbulance == null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        // Label with Icon
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 10),
          child: Row(
            children: [
              Icon(
                Icons.directions_car_filled_rounded,
                color: showAmbulanceError
                    ? _validationErrorColor
                    : _primaryBlue,
                size: 18,
              ),
              const SizedBox(width: 8),
              AppText(
                useHindiTypography
                    ? '\u090f\u092e\u094d\u092c\u0941\u0932\u0947\u0902\u0938 \u0935\u093e\u0939\u0928'
                    : 'Ambulance Vehicle',
                style: TextStyle(
                  color: showAmbulanceError
                      ? _validationErrorColor
                      : _textPrimary,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  fontFamily: useHindiTypography
                      ? 'Noto Sans Devanagari'
                      : null,
                  fontFamilyFallback: useHindiTypography
                      ? _hindiFontFallbacks
                      : null,
                  letterSpacing: useHindiTypography ? 0.0 : null,
                  height: useHindiTypography ? 1.34 : null,
                  leadingDistribution: useHindiTypography
                      ? TextLeadingDistribution.proportional
                      : null,
                ),
              ),
            ],
          ),
        ),

        // Main container
        GestureDetector(
          onTap: _toggleAmbulanceDropdown,
          child: Container(
            decoration: BoxDecoration(
              color: _glassWhite,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: showAmbulanceError
                    ? _validationErrorColor
                    : _glassBorder,
                width: showAmbulanceError ? 2.0 : 1.5,
              ),
              boxShadow: [
                BoxShadow(
                  color: showAmbulanceError
                      ? _validationErrorColor.withValues(alpha: 0.18)
                      : _cardShadowColor,
                  blurRadius: showAmbulanceError ? 14 : 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Column(
              children: [
                // Header with selected value
                Container(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (_selectedAmbulance != null)
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 4,
                                        ),
                                        decoration: BoxDecoration(
                                          color: _primaryBlue.withValues(alpha: 0.2),
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                          border: Border.all(
                                            color: _primaryBlue.withValues(alpha: 
                                              0.3,
                                            ),
                                          ),
                                        ),
                                        child: AppText(
                                          'SELECTED',
                                          style: TextStyle(
                                            color: _primaryBlue,
                                            fontSize: 10,
                                            fontWeight: FontWeight.w900,
                                            letterSpacing: 0.5,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  AppText(
                                    _selectedAmbulance!['vehicle_number'] ??
                                        _selectedAmbulance!['number'] ??
                                        'Unknown',
                                    style: TextStyle(
                                      color: _textPrimary,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.2,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Row(
                                    children: [
                                      Icon(
                                        Icons.category_rounded,
                                        color: _textSecondary,
                                        size: 14,
                                      ),
                                      const SizedBox(width: 6),
                                      AppText(
                                        _selectedAmbulance!['type'] ?? '',
                                        style: TextStyle(
                                          color: _textSecondary,
                                          fontSize: 14,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              )
                            else
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  AppText(
                                    'Select an ambulance',
                                    style: TextStyle(
                                      color: _mutedHint,
                                      fontSize: 16,
                                      fontWeight: FontWeight.w500,
                                      fontFamily: useHindiTypography
                                          ? 'Noto Sans Devanagari'
                                          : null,
                                      fontFamilyFallback: useHindiTypography
                                          ? _hindiFontFallbacks
                                          : null,
                                      letterSpacing: useHindiTypography
                                          ? 0.0
                                          : null,
                                      height: useHindiTypography ? 1.34 : null,
                                      leadingDistribution: useHindiTypography
                                          ? TextLeadingDistribution.proportional
                                          : null,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  AppText(
                                    'Tap to choose from available vehicles',
                                    style: TextStyle(
                                      color: _textSecondary.withValues(alpha: 0.78),
                                      fontSize: 12,
                                      fontFamily: useHindiTypography
                                          ? 'Noto Sans Devanagari'
                                          : null,
                                      fontFamilyFallback: useHindiTypography
                                          ? _hindiFontFallbacks
                                          : null,
                                      letterSpacing: useHindiTypography
                                          ? 0.0
                                          : null,
                                      height: useHindiTypography ? 1.34 : null,
                                      leadingDistribution: useHindiTypography
                                          ? TextLeadingDistribution.proportional
                                          : null,
                                    ),
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LinearGradient(
                            colors: [
                              _primaryBlue.withValues(alpha: 0.3),
                              _secondaryBlue.withValues(alpha: 0.2),
                            ],
                          ),
                        ),
                        child: IconButton(
                          icon: Icon(
                            _isAmbulanceDropdownOpen
                                ? Icons.keyboard_arrow_up_rounded
                                : Icons.keyboard_arrow_down_rounded,
                            color: _isDarkMode
                                ? Colors.white
                                : _lightTextPrimary,
                            size: 24,
                          ),
                          onPressed: _toggleAmbulanceDropdown,
                        ),
                      ),
                    ],
                  ),
                ),

                // Dropdown content
                if (_isAmbulanceDropdownOpen)
                  Container(
                    decoration: BoxDecoration(
                      color: _dropdownPanelColor,
                      borderRadius: const BorderRadius.only(
                        bottomLeft: Radius.circular(14),
                        bottomRight: Radius.circular(14),
                      ),
                      border: Border.all(color: _glassBorder, width: 1.5),
                    ),
                    child: SizedBox(
                      height: MediaQuery.of(context).size.height * 0.35,
                      child: Column(
                        children: [
                          // Search bar with clear button - FIXED: Removed AbsorbPointer
                          Padding(
                            padding: const EdgeInsets.all(12),
                            child: GestureDetector(
                              // Only handle tap to focus, not interfere with clear button
                              onTap: _handleAmbulanceSearchTap,
                              child: TextField(
                                controller: _ambulanceSearchController,
                                focusNode: _ambulanceSearchFocus,
                                onChanged: _onAmbulanceSearchChanged,
                                style: TextStyle(
                                  color: _textPrimary,
                                  fontSize: 14,
                                  fontWeight: useHindiTypography
                                      ? FontWeight.w500
                                      : null,
                                  fontFamily: useHindiTypography
                                      ? 'Hind'
                                      : null,
                                  fontFamilyFallback: useHindiTypography
                                      ? _hindiFontFallbacks
                                      : null,
                                  letterSpacing: useHindiTypography
                                      ? 0.0
                                      : null,
                                  height: useHindiTypography ? 1.38 : null,
                                  leadingDistribution: useHindiTypography
                                      ? TextLeadingDistribution.proportional
                                      : null,
                                ),
                                strutStyle: useHindiTypography
                                    ? const StrutStyle(
                                        fontFamily: 'Hind',
                                        fontFamilyFallback: _hindiFontFallbacks,
                                        height: 1.38,
                                        leading: 0.12,
                                        forceStrutHeight: false,
                                      )
                                    : null,
                                decoration: InputDecoration(
                                  hintText: context.tr(
                                    'Search ambulance by number, type...',
                                  ),
                                  hintStyle: TextStyle(
                                    color: _textSecondary.withValues(alpha: 0.9),
                                    fontSize: 14,
                                    fontWeight: useHindiTypography
                                        ? FontWeight.w500
                                        : null,
                                    fontFamily: useHindiTypography
                                        ? 'Hind'
                                        : null,
                                    fontFamilyFallback: useHindiTypography
                                        ? _hindiFontFallbacks
                                        : null,
                                    letterSpacing: useHindiTypography
                                        ? 0.0
                                        : null,
                                    height: useHindiTypography ? 1.38 : null,
                                    leadingDistribution: useHindiTypography
                                        ? TextLeadingDistribution.proportional
                                        : null,
                                  ),
                                  prefixIcon: Icon(
                                    Icons.search_rounded,
                                    color: _iconTone,
                                    size: 20,
                                  ),
                                  suffixIcon:
                                      _ambulanceSearchController.text.isNotEmpty
                                      ? IconButton(
                                          icon: Icon(
                                            Icons.clear_rounded,
                                            color: _iconTone,
                                            size: 20,
                                          ),
                                          onPressed: _clearAmbulanceSearch,
                                        )
                                      : null,
                                  filled: true,
                                  fillColor: _isDarkMode
                                      ? _glassWhite
                                      : const Color(0xFFF7FBFF),
                                  border: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide.none,
                                  ),
                                  enabledBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide(color: _glassBorder),
                                  ),
                                  focusedBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide(
                                      color: _isDarkMode
                                          ? _accentCyan
                                          : _primaryBlue,
                                      width: 1.6,
                                    ),
                                  ),
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 16,
                                    vertical: 12,
                                  ),
                                ),
                              ),
                            ),
                          ),

                          // Ambulance list
                          Expanded(
                            child: _filteredAmbulances.isEmpty
                                ? Center(
                                    child: Padding(
                                      padding: const EdgeInsets.all(20),
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.local_hospital_outlined,
                                            color: _textSecondary.withValues(alpha: 
                                              0.65,
                                            ),
                                            size: 40,
                                          ),
                                          const SizedBox(height: 12),
                                          AppText(
                                            'No ambulances available',
                                            style: TextStyle(
                                              color: _textSecondary,
                                              fontSize: 14,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  )
                                : ListView.builder(
                                    physics: const BouncingScrollPhysics(),
                                    padding: const EdgeInsets.only(bottom: 12),
                                    itemCount: _filteredAmbulances.length,
                                    itemBuilder: (context, index) {
                                      final ambulance =
                                          _filteredAmbulances[index];
                                      bool isSelected =
                                          _selectedAmbulance?['id'] ==
                                          ambulance['id'];

                                      return Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 6,
                                        ),
                                        child: InkWell(
                                          onTap: () {
                                            setState(() {
                                              _selectedAmbulance = ambulance;
                                              _isAmbulanceDropdownOpen = false;
                                              _ambulanceSearchController
                                                  .clear();
                                              _filterAmbulances('');
                                              // Close keyboard when item is selected
                                              _ambulanceSearchFocus.unfocus();
                                            });
                                          },
                                          borderRadius: BorderRadius.circular(
                                            10,
                                          ),
                                          child: Container(
                                            padding: const EdgeInsets.all(12),
                                            decoration: BoxDecoration(
                                              color: isSelected
                                                  ? (_isDarkMode
                                                        ? _primaryBlue
                                                              .withValues(alpha: 0.25)
                                                        : const Color(
                                                            0xFFDDEEFF,
                                                          ))
                                                  : _glassWhite,
                                              borderRadius:
                                                  BorderRadius.circular(10),
                                              border: Border.all(
                                                color: isSelected
                                                    ? _accentCyan
                                                    : _glassBorder,
                                                width: isSelected ? 1.5 : 1,
                                              ),
                                              boxShadow: isSelected
                                                  ? [
                                                      BoxShadow(
                                                        color: _accentCyan
                                                            .withValues(alpha: 0.2),
                                                        blurRadius: 8,
                                                      ),
                                                    ]
                                                  : null,
                                            ),
                                            child: Row(
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.all(
                                                    10,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    shape: BoxShape.circle,
                                                    gradient: LinearGradient(
                                                      colors: isSelected
                                                          ? [
                                                              _primaryBlue,
                                                              _secondaryBlue,
                                                            ]
                                                          : [
                                                              (_isDarkMode
                                                                      ? Colors
                                                                            .white
                                                                      : const Color(
                                                                          0xFFB8D5ED,
                                                                        ))
                                                                  .withValues(alpha: 
                                                                    0.22,
                                                                  ),
                                                              (_isDarkMode
                                                                      ? Colors
                                                                            .white
                                                                      : const Color(
                                                                          0xFFE4F1FB,
                                                                        ))
                                                                  .withValues(alpha: 
                                                                    0.4,
                                                                  ),
                                                            ],
                                                    ),
                                                  ),
                                                  child: Icon(
                                                    _iconFromName(
                                                      ambulance['icon_name'] ??
                                                          ambulance['icon'],
                                                    ),
                                                    color: isSelected
                                                        ? Colors.white
                                                        : _iconTone,
                                                    size: 20,
                                                  ),
                                                ),
                                                const SizedBox(width: 12),
                                                Expanded(
                                                  child: Column(
                                                    crossAxisAlignment:
                                                        CrossAxisAlignment
                                                            .start,
                                                    mainAxisSize:
                                                        MainAxisSize.min,
                                                    children: [
                                                      AppText(
                                                        ambulance['vehicle_number'] ??
                                                            ambulance['number'] ??
                                                            '',
                                                        style: TextStyle(
                                                          color: isSelected
                                                              ? (_isDarkMode
                                                                    ? Colors
                                                                          .white
                                                                    : _lightTextPrimary)
                                                              : _textPrimary,
                                                          fontSize: 15,
                                                          fontWeight:
                                                              FontWeight.bold,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 4),
                                                      AppText(
                                                        ambulance['type'],
                                                        style: TextStyle(
                                                          color: isSelected
                                                              ? (_isDarkMode
                                                                    ? Colors
                                                                          .white
                                                                          .withValues(alpha: 
                                                                            0.82,
                                                                          )
                                                                    : _lightTextSecondary)
                                                              : _textSecondary,
                                                          fontSize: 12,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 6),
                                                      Container(
                                                        padding:
                                                            const EdgeInsets.symmetric(
                                                              horizontal: 6,
                                                              vertical: 3,
                                                            ),
                                                        decoration: BoxDecoration(
                                                          color:
                                                              ambulance['status'] ==
                                                                  'Available'
                                                              ? _successGreen
                                                                    .withValues(alpha: 
                                                                      0.2,
                                                                    )
                                                              : _warningAmber
                                                                    .withValues(alpha: 
                                                                      0.2,
                                                                    ),
                                                          borderRadius:
                                                              BorderRadius.circular(
                                                                4,
                                                              ),
                                                          border: Border.all(
                                                            color:
                                                                ambulance['status'] ==
                                                                    'Available'
                                                                ? _successGreen
                                                                      .withValues(alpha: 
                                                                        0.3,
                                                                      )
                                                                : _warningAmber
                                                                      .withValues(alpha: 
                                                                        0.3,
                                                                      ),
                                                          ),
                                                        ),
                                                        child: Row(
                                                          mainAxisSize:
                                                              MainAxisSize.min,
                                                          children: [
                                                            Container(
                                                              width: 6,
                                                              height: 6,
                                                              decoration: BoxDecoration(
                                                                shape: BoxShape
                                                                    .circle,
                                                                color:
                                                                    ambulance['status'] ==
                                                                        'Available'
                                                                    ? _successGreen
                                                                    : _warningAmber,
                                                              ),
                                                            ),
                                                            const SizedBox(
                                                              width: 4,
                                                            ),
                                                            AppText(
                                                              ambulance['status'] ??
                                                                  'Unknown',
                                                              style: TextStyle(
                                                                color:
                                                                    ambulance['status'] ==
                                                                        'Available'
                                                                    ? _successGreen
                                                                    : _warningAmber,
                                                                fontSize: 10,
                                                                fontWeight:
                                                                    FontWeight
                                                                        .bold,
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                                if (isSelected)
                                                  Container(
                                                    padding:
                                                        const EdgeInsets.all(6),
                                                    decoration: BoxDecoration(
                                                      shape: BoxShape.circle,
                                                      gradient: LinearGradient(
                                                        colors: [
                                                          _accentCyan,
                                                          _secondaryBlue,
                                                        ],
                                                      ),
                                                    ),
                                                    child: const Icon(
                                                      Icons.check_rounded,
                                                      color: Colors.white,
                                                      size: 14,
                                                    ),
                                                  ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDriverDropdown() {
    final useHindiTypography = context.isHindi;
    final showDriverError = _showSelectionErrors && _selectedDriver == null;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        // Label with Icon
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 10),
          child: Row(
            children: [
              Icon(
                Icons.person_outline_rounded,
                color: showDriverError ? _validationErrorColor : _primaryBlue,
                size: 18,
              ),
              const SizedBox(width: 8),
              AppText(
                'Driver',
                style: TextStyle(
                  color: showDriverError ? _validationErrorColor : _textPrimary,
                  fontSize: 15,
                  fontWeight: FontWeight.w700,
                  fontFamily: useHindiTypography
                      ? 'Noto Sans Devanagari'
                      : null,
                  fontFamilyFallback: useHindiTypography
                      ? _hindiFontFallbacks
                      : null,
                  letterSpacing: useHindiTypography ? 0.0 : null,
                  height: useHindiTypography ? 1.34 : null,
                  leadingDistribution: useHindiTypography
                      ? TextLeadingDistribution.proportional
                      : null,
                ),
              ),
            ],
          ),
        ),

        // Main container
        GestureDetector(
          onTap: _toggleDriverDropdown,
          child: Container(
            decoration: BoxDecoration(
              color: _glassWhite,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: showDriverError ? _validationErrorColor : _glassBorder,
                width: showDriverError ? 2.0 : 1.5,
              ),
              boxShadow: [
                BoxShadow(
                  color: showDriverError
                      ? _validationErrorColor.withValues(alpha: 0.18)
                      : _cardShadowColor,
                  blurRadius: showDriverError ? 14 : 10,
                  offset: const Offset(0, 3),
                ),
              ],
            ),
            child: Column(
              children: [
                // Header with selected value
                Container(
                  padding: const EdgeInsets.all(16),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (_selectedDriver != null)
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Row(
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 8,
                                          vertical: 4,
                                        ),
                                        decoration: BoxDecoration(
                                          color: _primaryBlue.withValues(alpha: 0.2),
                                          borderRadius: BorderRadius.circular(
                                            6,
                                          ),
                                          border: Border.all(
                                            color: _primaryBlue.withValues(alpha: 
                                              0.3,
                                            ),
                                          ),
                                        ),
                                        child: AppText(
                                          context.isHindi
                                              ? '\u0928\u093f\u092f\u0941\u0915\u094d\u0924'
                                              : 'ASSIGNED',
                                          style: TextStyle(
                                            color: _primaryBlue,
                                            fontSize: 10,
                                            fontWeight: FontWeight.w900,
                                            letterSpacing: 0.5,
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 8),
                                  AppText(
                                    _selectedDriver!['name'],
                                    style: TextStyle(
                                      color: _textPrimary,
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.2,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Row(
                                    children: [
                                      Icon(
                                        Icons.phone_rounded,
                                        color: _textSecondary,
                                        size: 14,
                                      ),
                                      const SizedBox(width: 6),
                                      AppText(
                                        _selectedDriver!['phone'],
                                        style: TextStyle(
                                          color: _textSecondary,
                                          fontSize: 14,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    ],
                                  ),
                                ],
                              )
                            else
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  AppText(
                                    'Select a driver',
                                    style: TextStyle(
                                      color: _mutedHint,
                                      fontSize: 16,
                                      fontWeight: FontWeight.w500,
                                      fontFamily: useHindiTypography
                                          ? 'Noto Sans Devanagari'
                                          : null,
                                      fontFamilyFallback: useHindiTypography
                                          ? _hindiFontFallbacks
                                          : null,
                                      letterSpacing: useHindiTypography
                                          ? 0.0
                                          : null,
                                      height: useHindiTypography ? 1.34 : null,
                                      leadingDistribution: useHindiTypography
                                          ? TextLeadingDistribution.proportional
                                          : null,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  AppText(
                                    'Tap to choose from available drivers',
                                    style: TextStyle(
                                      color: _textSecondary.withValues(alpha: 0.78),
                                      fontSize: 12,
                                      fontFamily: useHindiTypography
                                          ? 'Noto Sans Devanagari'
                                          : null,
                                      fontFamilyFallback: useHindiTypography
                                          ? _hindiFontFallbacks
                                          : null,
                                      letterSpacing: useHindiTypography
                                          ? 0.0
                                          : null,
                                      height: useHindiTypography ? 1.34 : null,
                                      leadingDistribution: useHindiTypography
                                          ? TextLeadingDistribution.proportional
                                          : null,
                                    ),
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: LinearGradient(
                            colors: [
                              _primaryBlue.withValues(alpha: 0.3),
                              _secondaryBlue.withValues(alpha: 0.2),
                            ],
                          ),
                        ),
                        child: IconButton(
                          icon: Icon(
                            _isDriverDropdownOpen
                                ? Icons.keyboard_arrow_up_rounded
                                : Icons.keyboard_arrow_down_rounded,
                            color: _isDarkMode
                                ? Colors.white
                                : _lightTextPrimary,
                            size: 24,
                          ),
                          onPressed: _toggleDriverDropdown,
                        ),
                      ),
                    ],
                  ),
                ),

                // Dropdown content
                if (_isDriverDropdownOpen)
                  Container(
                    decoration: BoxDecoration(
                      color: _dropdownPanelColor,
                      borderRadius: const BorderRadius.only(
                        bottomLeft: Radius.circular(14),
                        bottomRight: Radius.circular(14),
                      ),
                      border: Border.all(color: _glassBorder, width: 1.5),
                    ),
                    child: SizedBox(
                      height: MediaQuery.of(context).size.height * 0.35,
                      child: Column(
                        children: [
                          // Search bar with clear button - FIXED: Removed AbsorbPointer
                          Padding(
                            padding: const EdgeInsets.all(12),
                            child: GestureDetector(
                              // Only handle tap to focus, not interfere with clear button
                              onTap: _handleDriverSearchTap,
                              child: TextField(
                                controller: _driverSearchController,
                                focusNode: _driverSearchFocus,
                                onChanged: _onDriverSearchChanged,
                                style: TextStyle(
                                  color: _textPrimary,
                                  fontSize: 14,
                                  fontWeight: useHindiTypography
                                      ? FontWeight.w500
                                      : null,
                                  fontFamily: useHindiTypography
                                      ? 'Hind'
                                      : null,
                                  fontFamilyFallback: useHindiTypography
                                      ? _hindiFontFallbacks
                                      : null,
                                  letterSpacing: useHindiTypography
                                      ? 0.0
                                      : null,
                                  height: useHindiTypography ? 1.38 : null,
                                  leadingDistribution: useHindiTypography
                                      ? TextLeadingDistribution.proportional
                                      : null,
                                ),
                                strutStyle: useHindiTypography
                                    ? const StrutStyle(
                                        fontFamily: 'Hind',
                                        fontFamilyFallback: _hindiFontFallbacks,
                                        height: 1.38,
                                        leading: 0.12,
                                        forceStrutHeight: false,
                                      )
                                    : null,
                                decoration: InputDecoration(
                                  hintText: context.tr(
                                    'Search driver by name, phone...',
                                  ),
                                  hintStyle: TextStyle(
                                    color: _textSecondary.withValues(alpha: 0.9),
                                    fontSize: 14,
                                    fontWeight: useHindiTypography
                                        ? FontWeight.w500
                                        : null,
                                    fontFamily: useHindiTypography
                                        ? 'Hind'
                                        : null,
                                    fontFamilyFallback: useHindiTypography
                                        ? _hindiFontFallbacks
                                        : null,
                                    letterSpacing: useHindiTypography
                                        ? 0.0
                                        : null,
                                    height: useHindiTypography ? 1.38 : null,
                                    leadingDistribution: useHindiTypography
                                        ? TextLeadingDistribution.proportional
                                        : null,
                                  ),
                                  prefixIcon: Icon(
                                    Icons.search_rounded,
                                    color: _iconTone,
                                    size: 20,
                                  ),
                                  suffixIcon:
                                      _driverSearchController.text.isNotEmpty
                                      ? IconButton(
                                          icon: Icon(
                                            Icons.clear_rounded,
                                            color: _iconTone,
                                            size: 20,
                                          ),
                                          onPressed: _clearDriverSearch,
                                        )
                                      : null,
                                  filled: true,
                                  fillColor: _isDarkMode
                                      ? _glassWhite
                                      : const Color(0xFFF7FBFF),
                                  border: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide.none,
                                  ),
                                  enabledBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide(color: _glassBorder),
                                  ),
                                  focusedBorder: OutlineInputBorder(
                                    borderRadius: BorderRadius.circular(10),
                                    borderSide: BorderSide(
                                      color: _isDarkMode
                                          ? _accentCyan
                                          : _primaryBlue,
                                      width: 1.6,
                                    ),
                                  ),
                                  contentPadding: const EdgeInsets.symmetric(
                                    horizontal: 16,
                                    vertical: 12,
                                  ),
                                ),
                              ),
                            ),
                          ),

                          // Driver list
                          Expanded(
                            child: _filteredDrivers.isEmpty
                                ? Center(
                                    child: Padding(
                                      padding: const EdgeInsets.all(20),
                                      child: Column(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.person_off_outlined,
                                            color: _textSecondary.withValues(alpha: 
                                              0.65,
                                            ),
                                            size: 40,
                                          ),
                                          const SizedBox(height: 12),
                                          AppText(
                                            'No drivers available',
                                            style: TextStyle(
                                              color: _textSecondary,
                                              fontSize: 14,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  )
                                : ListView.builder(
                                    physics: const BouncingScrollPhysics(),
                                    padding: const EdgeInsets.only(bottom: 12),
                                    itemCount: _filteredDrivers.length,
                                    itemBuilder: (context, index) {
                                      final driver = _filteredDrivers[index];
                                      bool isSelected =
                                          _selectedDriver?['id'] ==
                                          driver['id'];

                                      return Padding(
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 12,
                                          vertical: 6,
                                        ),
                                        child: InkWell(
                                          onTap: () {
                                            setState(() {
                                              _selectedDriver = driver;
                                              _isDriverDropdownOpen = false;
                                              _driverSearchController.clear();
                                              _filterDrivers('');
                                              // Close keyboard when item is selected
                                              _driverSearchFocus.unfocus();
                                            });
                                          },
                                          borderRadius: BorderRadius.circular(
                                            10,
                                          ),
                                          child: Container(
                                            padding: const EdgeInsets.all(12),
                                            decoration: BoxDecoration(
                                              color: isSelected
                                                  ? (_isDarkMode
                                                        ? _primaryBlue
                                                              .withValues(alpha: 0.25)
                                                        : const Color(
                                                            0xFFDDEEFF,
                                                          ))
                                                  : _glassWhite,
                                              borderRadius:
                                                  BorderRadius.circular(10),
                                              border: Border.all(
                                                color: isSelected
                                                    ? _accentCyan
                                                    : _glassBorder,
                                                width: isSelected ? 1.5 : 1,
                                              ),
                                              boxShadow: isSelected
                                                  ? [
                                                      BoxShadow(
                                                        color: _accentCyan
                                                            .withValues(alpha: 0.2),
                                                        blurRadius: 8,
                                                      ),
                                                    ]
                                                  : null,
                                            ),
                                            child: Row(
                                              children: [
                                                Container(
                                                  padding: const EdgeInsets.all(
                                                    10,
                                                  ),
                                                  decoration: BoxDecoration(
                                                    shape: BoxShape.circle,
                                                    gradient: LinearGradient(
                                                      colors: isSelected
                                                          ? [
                                                              _primaryBlue,
                                                              _secondaryBlue,
                                                            ]
                                                          : [
                                                              (_isDarkMode
                                                                      ? Colors
                                                                            .white
                                                                      : const Color(
                                                                          0xFFB8D5ED,
                                                                        ))
                                                                  .withValues(alpha: 
                                                                    0.22,
                                                                  ),
                                                              (_isDarkMode
                                                                      ? Colors
                                                                            .white
                                                                      : const Color(
                                                                          0xFFE4F1FB,
                                                                        ))
                                                                  .withValues(alpha: 
                                                                    0.4,
                                                                  ),
                                                            ],
                                                    ),
                                                  ),
                                                  child: Icon(
                                                    Icons.person_rounded,
                                                    color: isSelected
                                                        ? Colors.white
                                                        : _iconTone,
                                                    size: 20,
                                                  ),
                                                ),
                                                const SizedBox(width: 12),
                                                Expanded(
                                                  child: Column(
                                                    crossAxisAlignment:
                                                        CrossAxisAlignment
                                                            .start,
                                                    mainAxisSize:
                                                        MainAxisSize.min,
                                                    children: [
                                                      AppText(
                                                        driver['name'],
                                                        style: TextStyle(
                                                          color: isSelected
                                                              ? (_isDarkMode
                                                                    ? Colors
                                                                          .white
                                                                    : _lightTextPrimary)
                                                              : _textPrimary,
                                                          fontSize: 15,
                                                          fontWeight:
                                                              FontWeight.bold,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 4),
                                                      AppText(
                                                        driver['phone'],
                                                        style: TextStyle(
                                                          color: isSelected
                                                              ? (_isDarkMode
                                                                    ? Colors
                                                                          .white
                                                                          .withValues(alpha: 
                                                                            0.82,
                                                                          )
                                                                    : _lightTextSecondary)
                                                              : _textSecondary,
                                                          fontSize: 12,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 6),
                                                      Container(
                                                        padding:
                                                            const EdgeInsets.symmetric(
                                                              horizontal: 6,
                                                              vertical: 3,
                                                            ),
                                                        decoration: BoxDecoration(
                                                          color:
                                                              driver['status'] ==
                                                                  'Available'
                                                              ? _successGreen
                                                                    .withValues(alpha: 
                                                                      0.2,
                                                                    )
                                                              : _warningAmber
                                                                    .withValues(alpha: 
                                                                      0.2,
                                                                    ),
                                                          borderRadius:
                                                              BorderRadius.circular(
                                                                4,
                                                              ),
                                                          border: Border.all(
                                                            color:
                                                                driver['status'] ==
                                                                    'Available'
                                                                ? _successGreen
                                                                      .withValues(alpha: 
                                                                        0.3,
                                                                      )
                                                                : _warningAmber
                                                                      .withValues(alpha: 
                                                                        0.3,
                                                                      ),
                                                          ),
                                                        ),
                                                        child: Row(
                                                          mainAxisSize:
                                                              MainAxisSize.min,
                                                          children: [
                                                            Container(
                                                              width: 6,
                                                              height: 6,
                                                              decoration: BoxDecoration(
                                                                shape: BoxShape
                                                                    .circle,
                                                                color:
                                                                    driver['status'] ==
                                                                        'Available'
                                                                    ? _successGreen
                                                                    : _warningAmber,
                                                              ),
                                                            ),
                                                            const SizedBox(
                                                              width: 4,
                                                            ),
                                                            AppText(
                                                              driver['status'],
                                                              style: TextStyle(
                                                                color:
                                                                    driver['status'] ==
                                                                        'Available'
                                                                    ? _successGreen
                                                                    : _warningAmber,
                                                                fontSize: 10,
                                                                fontWeight:
                                                                    FontWeight
                                                                        .bold,
                                                              ),
                                                            ),
                                                          ],
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                                if (isSelected)
                                                  Container(
                                                    padding:
                                                        const EdgeInsets.all(6),
                                                    decoration: BoxDecoration(
                                                      shape: BoxShape.circle,
                                                      gradient: LinearGradient(
                                                        colors: [
                                                          _accentCyan,
                                                          _secondaryBlue,
                                                        ],
                                                      ),
                                                    ),
                                                    child: const Icon(
                                                      Icons.check_rounded,
                                                      color: Colors.white,
                                                      size: 14,
                                                    ),
                                                  ),
                                              ],
                                            ),
                                          ),
                                        ),
                                      );
                                    },
                                  ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildContinueButton() {
    bool isEnabled = _selectedAmbulance != null && _selectedDriver != null;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
      decoration: BoxDecoration(
        color: _isDarkMode
            ? _darkBg.withValues(alpha: 0.95)
            : Colors.white.withValues(alpha: 0.96),
        borderRadius: const BorderRadius.only(
          topLeft: Radius.circular(20),
          topRight: Radius.circular(20),
        ),
        border: Border.all(color: _glassBorder, width: 1),
        boxShadow: [
          BoxShadow(
            color: (_isDarkMode ? Colors.black : const Color(0xFF7FA6C8))
                .withValues(alpha: _isDarkMode ? 0.3 : 0.22),
            blurRadius: _isDarkMode ? 20 : 16,
            offset: const Offset(0, -5),
          ),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Status indicator
          if (isEnabled)
            Container(
              margin: const EdgeInsets.only(bottom: 16),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: _successGreen.withValues(alpha: 0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _successGreen.withValues(alpha: 0.3)),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 8,
                    height: 8,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _successGreen,
                      boxShadow: [
                        BoxShadow(
                          color: _successGreen.withValues(alpha: 0.6),
                          blurRadius: 8,
                          spreadRadius: 2,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  AppText(
                    'Ready to proceed - All selections complete',
                    style: TextStyle(
                      color: _isDarkMode
                          ? _successGreen
                          : const Color(0xFF0D8F64),
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      letterSpacing: 0.3,
                    ),
                  ),
                ],
              ),
            ),

          // Continue Button
          MouseRegion(
            onEnter: (_) => setState(() {
              _isHovering = true;
            }),
            onExit: (_) => setState(() {
              _isHovering = false;
            }),
            child: GestureDetector(
              onTap: _handleContinue,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                height: 56,
                width: double.infinity,
                decoration: BoxDecoration(
                  gradient: isEnabled
                      ? LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: _isHovering
                              ? [_primaryBlue, _secondaryBlue, _accentCyan]
                              : [_primaryBlue, _secondaryBlue],
                        )
                      : LinearGradient(
                          colors: _isDarkMode
                              ? [Colors.grey[700]!, Colors.grey[800]!]
                              : [
                                  const Color(0xFFB1C8DB),
                                  const Color(0xFF97B3CB),
                                ],
                        ),
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: isEnabled
                      ? [
                          BoxShadow(
                            color:
                                (_isDarkMode
                                        ? _primaryBlue
                                        : const Color(0xFF418ACB))
                                    .withValues(alpha: _isHovering ? 0.6 : 0.3),
                            blurRadius: _isHovering ? 25 : 15,
                            offset: Offset(0, _isHovering ? 8 : 4),
                            spreadRadius: _isHovering ? 2 : 0,
                          ),
                        ]
                      : null,
                ),
                child: Material(
                  color: Colors.transparent,
                  borderRadius: BorderRadius.circular(16),
                  child: InkWell(
                    onTap: _handleContinue,
                    borderRadius: BorderRadius.circular(16),
                    highlightColor: _accentCyan.withValues(alpha: 0.2),
                    splashColor: _accentCyan.withValues(alpha: 0.3),
                    child: Center(
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Flexible(
                            child: AnimatedDefaultTextStyle(
                              duration: const Duration(milliseconds: 200),
                              style: TextStyle(
                                fontSize: _isHovering ? 16.5 : 16,
                                fontWeight: FontWeight.w900,
                                color: Colors.white,
                                letterSpacing: _isHovering ? 1.0 : 0.8,
                              ),
                              child: const AppText(
                                "PROCEED TO EMERGENCY LEVEL",
                                textAlign: TextAlign.center,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: _isDarkMode
                                  ? Colors.white.withValues(alpha: 
                                      _isHovering ? 0.3 : 0.2,
                                    )
                                  : Colors.white.withValues(alpha: 
                                      _isHovering ? 0.9 : 0.78,
                                    ),
                              boxShadow: _isHovering
                                  ? [
                                      BoxShadow(
                                        color:
                                            (_isDarkMode
                                                    ? Colors.white
                                                    : const Color(0xFF8FB7DA))
                                                .withValues(alpha: 0.4),
                                        blurRadius: 8,
                                      ),
                                    ]
                                  : null,
                            ),
                            child: Icon(
                              Icons.arrow_forward_rounded,
                              color: _isDarkMode ? Colors.white : _primaryBlue,
                              size: _isHovering ? 20 : 18,
                            ),
                          ),
                        ],
                      ),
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

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _isDarkMode ? _darkBg : _lightBg,
      resizeToAvoidBottomInset: false,
      body: Stack(
        children: [
          Container(
            width: double.infinity,
            height: double.infinity,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: _backgroundGradient,
              ),
            ),
          ),
          Positioned(
            top: -130,
            left: -80,
            child: Container(
              width: 280,
              height: 280,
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
                  _isDarkMode ? 0.09 : 0.11,
                ),
              ),
            ),
          ),
          Positioned(
            top: 260,
            right: -40,
            child: Container(
              width: 180,
              height: 180,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: (_isDarkMode ? _emergencyRed : const Color(0xFF8FB9E3))
                    .withValues(alpha: _isDarkMode ? 0.06 : 0.1),
              ),
            ),
          ),

          // Main Content
          Positioned.fill(
            child: SafeArea(
              child: Padding(
                padding: const EdgeInsets.only(bottom: 120),
                child: Column(
                  children: [
                    // Fixed Header Section (No Scroll)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 20,
                        vertical: 16,
                      ),
                      child: Column(
                        children: [
                          _buildHeader(),
                          const SizedBox(height: 28),
                          _buildSectionTitle(),
                          const SizedBox(height: 28),
                        ],
                      ),
                    ),

                    // Scrollable Selection Section
                    Expanded(
                      child: SingleChildScrollView(
                        physics: const BouncingScrollPhysics(),
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        child: Column(
                          children: [
                            _buildAmbulanceDropdown(),
                            const SizedBox(height: 24),
                            _buildDriverDropdown(),
                            const SizedBox(height: 50),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          // Fixed Footer
          Positioned(
            left: 0,
            right: 0,
            bottom: 0,
            child: _buildContinueButton(),
          ),
        ],
      ),
    );
  }
}

