import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:ambulance_app/services/trip_api.dart';
import 'active_trip_screen.dart';
import 'hospital_selection_screen.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/utils/role_formatter.dart';

class ConditionSelectionScreen extends StatefulWidget {
  final String emergencyType;
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;
  final Map<String, dynamic>? selectedHospital;

  const ConditionSelectionScreen({
    super.key,
    required this.emergencyType,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
    this.selectedHospital,
  });

  @override
  State<ConditionSelectionScreen> createState() =>
      _ConditionSelectionScreenState();
}

class _ConditionSelectionScreenState extends State<ConditionSelectionScreen>
    with TickerProviderStateMixin {
  late AnimationController _fadeController;
  late AnimationController _slideController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _pulseAnimation;
  late AnimationController _pulseController;

  // ✅ NEW: Flags for GREEN flow
  bool _showPatientForm = false;
  Map<String, dynamic>? _greenSelectedHospital;

  // Patient Details Form Fields
  final TextEditingController _patientNameController = TextEditingController();
  final TextEditingController _relativePhoneController =
      TextEditingController();
  final TextEditingController _patientPhoneController = TextEditingController();
  final TextEditingController _ageController = TextEditingController();
  final TextEditingController _symptomsController = TextEditingController();

  String? _selectedCondition;
  String? _selectedGender;
  bool _isContinueVisible = false;
  bool _isLoading = false;
  bool _showOptionalFields = false;
  bool _showValidationErrors = false;
  bool _isUuid(String s) {
    final r = RegExp(
      r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$',
    );
    return r.hasMatch(s.trim());
  }

  // For searchable dropdown
  final TextEditingController _searchController = TextEditingController();
  List<Map<String, dynamic>> _filteredConditions = [];

  // RED Emergency Conditions
  final List<Map<String, dynamic>> _redConditions = [
    {
      'id': 'heart_attack',
      'name': 'Heart Attack',
      'icon': Icons.heart_broken_rounded,
      'color': Color(0xFFFF3366),
    },
    {
      'id': 'serious_accident',
      'name': 'Serious Accident',
      'icon': Icons.car_crash,
      'color': Color(0xFFFF6600),
    },
    {
      'id': 'stroke',
      'name': 'Stroke',
      'icon': Icons.accessible_forward,
      'color': Color(0xFF9933FF),
    },
    {
      'id': 'severe_breathing',
      'name': 'Severe Breathing Difficulty',
      'icon': Icons.air,
      'color': Color(0xFF33CCFF),
    },
  ];

  // GREEN Emergency Conditions
  final List<Map<String, dynamic>> _greenConditions = [
    {
      'id': 'normal_transfer',
      'name': 'Normal Transfer',
      'icon': Icons.transfer_within_a_station,
      'color': Color(0xFF00CC88),
    },
    {
      'id': 'post_surgery',
      'name': 'Post Surgery Transfer',
      'icon': Icons.medical_services,
      'color': Color(0xFF0099CC),
    },
    {
      'id': 'pregnancy_related',
      'name': 'Pregnancy Related',
      'icon': Icons.pregnant_woman,
      'color': Color(0xFFCC66FF),
    },
  ];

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
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  bool get _isDarkMode => Theme.of(context).brightness == Brightness.dark;
  Color get _textPrimary => _isDarkMode ? Colors.white : _lightTextPrimary;
  Color get _textSecondary =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.74) : _lightTextSecondary;
  Color get _glassWhite => _isDarkMode
      ? Colors.white.withValues(alpha: 0.08)
      : Colors.white.withValues(alpha: 0.9);
  Color get _glassBorder => _isDarkMode
      ? Colors.white.withValues(alpha: 0.19)
      : _lightBorder.withValues(alpha: 0.95);
  Color get _sectionCardColor =>
      _isDarkMode ? _cardBg.withValues(alpha: 0.56) : _lightCardBg.withValues(alpha: 0.92);
  Color get _inputFill =>
      _isDarkMode ? Colors.white.withValues(alpha: 0.05) : const Color(0xFFF7FBFF);
  Color get _inputTextColor => _isDarkMode ? Colors.white : _lightTextPrimary;
  Color get _inputHintColor => _isDarkMode
      ? const Color(0xFFE3E8F0)
      : _lightTextSecondary.withValues(alpha: 0.9);
  Color get _softShadow => _isDarkMode
      ? Colors.black.withValues(alpha: 0.22)
      : const Color(0xFF8BAED0).withValues(alpha: 0.2);
  Color get _validationErrorColor =>
      _isDarkMode ? const Color(0xFFFF8A8A) : const Color(0xFFD32F2F);
  List<Color> get _pageGradient => _isDarkMode
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFF7FBFF),
          const Color(0xFFEAF4FF),
          const Color(0xFFDCEEFF),
        ];
  bool get _isPatientNameError =>
      _showValidationErrors && _patientNameController.text.trim().isEmpty;
  bool get _isRelativePhoneError =>
      _showValidationErrors && _relativePhoneController.text.trim().length < 10;
  bool get _isConditionError =>
      _showValidationErrors && _selectedCondition == null;

  @override
  void initState() {
    super.initState();

    // ✅ Initialize filtered conditions
    _filteredConditions = _currentConditions;

    // ✅ GREEN second step (hospital already selected from EmergencyLevelScreen)
    if (widget.emergencyType == "GREEN" && widget.selectedHospital != null) {
      _greenSelectedHospital = widget.selectedHospital;
      _showPatientForm = true; // ✅ Directly show patient form for second step

      // Optional: condition prefill from hospital if available
      final cid =
          widget.selectedHospital?["conditionId"] ??
          widget.selectedHospital?["condition"];
      if (cid != null) {
        final v = cid.toString();
        final exists = _greenConditions.any((c) => c['id'] == v);
        if (exists) _selectedCondition = v;
      }

      Future.microtask(() => _validateForm());
    }

    // Animation controllers
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _slideController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);

    // Define animations
    _fadeAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOutCubic),
    );

    _slideAnimation =
        Tween<Offset>(begin: const Offset(0, 0.1), end: Offset.zero).animate(
          CurvedAnimation(parent: _slideController, curve: Curves.easeOutBack),
        );

    _pulseAnimation =
        TweenSequence<double>([
          TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.05), weight: 50),
          TweenSequenceItem(tween: Tween(begin: 1.05, end: 1.0), weight: 50),
        ]).animate(
          CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
        );

    // Start animations with delay
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Listen to search controller
    _searchController.addListener(_onSearchChanged);
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _pulseController.dispose();
    _patientNameController.dispose();
    _relativePhoneController.dispose();
    _patientPhoneController.dispose();
    _ageController.dispose();
    _symptomsController.dispose();
    _searchController.dispose();
    super.dispose();
  }

  void _onSearchChanged() {
    final query = _searchController.text.toLowerCase();
    setState(() {
      if (query.isEmpty) {
        _filteredConditions = _currentConditions;
      } else {
        _filteredConditions = _currentConditions
            .where(
              (condition) =>
                  condition['name'].toString().toLowerCase().contains(query),
            )
            .toList();
      }
    });
  }

  List<Map<String, dynamic>> get _currentConditions {
    return widget.emergencyType == 'RED' ? _redConditions : _greenConditions;
  }

  Color get _primaryColor {
    return widget.emergencyType == 'RED' ? _emergencyRed : _successGreen;
  }

  String get _localizedEmergencyTypeLabel {
    final normalized = widget.emergencyType.trim().toUpperCase();
    if (!context.isHindi) {
      switch (normalized) {
        case 'RED':
          return 'CRITICAL';
        case 'GREEN':
          return 'NORMAL';
        default:
          return normalized;
      }
    }
    switch (normalized) {
      case 'RED':
        return 'गंभीर';
      case 'GREEN':
        return 'सामान्य';
      default:
        return widget.emergencyType;
    }
  }

  void _handleConditionSelection(String? conditionId) {
    setState(() {
      _selectedCondition = conditionId;
      _validateForm();
    });
  }

  void _validateForm() {
    final isNameValid = _patientNameController.text.trim().isNotEmpty;
    final isPhoneValid = _relativePhoneController.text.trim().length >= 10;
    final isConditionValid = _selectedCondition != null;

    // ✅ RED: Always require patient + condition
    if (widget.emergencyType == "RED") {
      setState(() {
        _isContinueVisible = isNameValid && isPhoneValid && isConditionValid;
      });
      return;
    }

    // ✅ GREEN: Depends on flow step
    if (widget.emergencyType == "GREEN") {
      // if (!_showPatientForm) {
      //   // Step 1: Only condition needed (hospital not selected yet)
      //   setState(() => _isContinueVisible = isConditionValid);
      // } else {
      // Step 2: Patient + condition both needed
      setState(() {
        _isContinueVisible = isNameValid && isPhoneValid && isConditionValid;
      });
      return;
    }
  }
  // }

  Future<void> _handleContinue() async {
    if (!_isContinueVisible) {
      setState(() {
        _showValidationErrors = true;
      });
      _showSnackBar('Please fill all required fields', _warningAmber);
      return;
    }

    setState(() {
      _showValidationErrors = false;
      _isLoading = true;
    });

    // Find selected condition details
    final selected = _currentConditions.firstWhere(
      (c) => c['id'] == _selectedCondition,
      orElse: () => _currentConditions.first,
    );

    // ✅ Prepare patient data
    final patientData = {
      'patientName': _patientNameController.text.trim(),
      'relativePhone': _relativePhoneController.text.trim(),
      'patientPhone': _patientPhoneController.text.trim(),
      'age': _ageController.text.trim(),
      'gender': _selectedGender,
      'symptoms': _symptomsController.text.trim(),
    };

    // ✅ RED flow: trip immediately create (backend auto hospital select)
    if (widget.emergencyType == 'RED') {
      await _createTripAndNavigate(selected, patientData, null);
      return;
    }

    // ✅ GREEN flow
    if (widget.emergencyType == 'GREEN') {
      if (!_showPatientForm) {
        // ✅ Step 1: Only condition selected, go to hospital selection
        setState(() => _isLoading = false);
        _navigateToHospitalSelection(selected, patientData);
        return;
      } else {
        // ✅ Step 2: Hospital already selected, create trip
        await _createTripAndNavigate(
          selected,
          patientData,
          _greenSelectedHospital,
        );
        return;
      }
    }

    setState(() => _isLoading = false);
  }

  Future<void> _createTripAndNavigate(
    Map<String, dynamic> condition,
    Map<String, dynamic> patientData,
    Map<String, dynamic>? selectedHospital,
  ) async {
    try {
      // ✅ Location permission check
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        setState(() => _isLoading = false);
        _showSnackBar(
          'Location permission denied. Please enable location access in settings.',
          _warningAmber,
        );
        return;
      }

      // ✅ Get current GPS
      final pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );

      // ✅ Resolve hospital ID for GREEN
      String? hospitalId; // ✅ only UUID
      Map<String, dynamic>? selectedHospitalPayload; // ✅ for OSM/Google

      if (selectedHospital != null) {
        final rawId =
            (selectedHospital["hospitalId"] ?? selectedHospital["id"] ?? "")
                .toString();

        // If UUID => send as selectedHospitalId
        if (_isUuid(rawId)) {
          hospitalId = rawId;
          selectedHospitalPayload = null;
        } else {
          // Not UUID => send as selectedHospital object (backend will create/find hospital)
          hospitalId = null;

          selectedHospitalPayload = {
            "placeId": (selectedHospital["placeId"] ?? rawId).toString(),
            "name": (selectedHospital["name"] ?? "").toString(),
            "address": (selectedHospital["address"] ?? "").toString(),
            "lat": selectedHospital["lat"],
            "lng": selectedHospital["lng"],
            "rating": selectedHospital["rating"],
            "userRatingCount": selectedHospital["userRatingCount"],
            "source": (selectedHospital["source"] ?? "OSM").toString(),
          };
        }
      }

      // ✅ Call backend: create trip
      final pd = patientData;

      final res = await TripApi.createTrip(
        emergencyLevel: widget.emergencyType,
        ambulanceId: widget.selectedAmbulance['id'],
        driverId: widget.selectedDriver['id'],

        selectedHospitalId: hospitalId,
        selectedHospital: selectedHospitalPayload,

        patient: {
          "name": (pd['patientName'] ?? "").toString(),
          "phone": (pd['patientPhone'] ?? "").toString(),
          "age": (pd['age'] ?? "").toString(),
          "gender": (pd['gender'] ?? "").toString(),
          "notes": (pd['symptoms'] ?? "").toString(),
        },
        relativePhone: (pd['relativePhone'] ?? "").toString(),
        lat: pos.latitude,
        lng: pos.longitude,
      );

      // Validate response
      if (res["trip"] == null || res["trip"]["id"] == null) {
        setState(() => _isLoading = false);
        _showSnackBar(
          'Trip creation failed: invalid server response',
          _warningAmber,
        );
        return;
      }

      final tripId = res["trip"]["id"].toString();
      setState(() => _isLoading = false);

      _navigateToActiveTrip(tripId, condition, patientData, selectedHospital);
    } catch (e) {
      setState(() => _isLoading = false);
      _showSnackBar("Trip create failed: $e", _warningAmber);
    }
  }

  void _navigateToActiveTrip(
    String tripId,
    Map<String, dynamic> condition,
    Map<String, dynamic> patientData,
    Map<String, dynamic>? selectedHospital,
  ) {
    Navigator.push(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 800),
        pageBuilder: (context, animation, secondaryAnimation) {
          return FadeTransition(
            opacity: animation,
            child: ActiveTripScreen(
              tripId: tripId,
              emergencyType: widget.emergencyType,
              condition: condition,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
              patientName: patientData['patientName']!,
              relativeMobile: patientData['relativePhone']!,
              patientPhone: patientData['patientPhone']!,
              patientAge: patientData['age']!,
              patientGender: patientData['gender'] ?? '',
              patientSymptoms: patientData['symptoms']!,
              selectedHospital: selectedHospital ?? {},
            ),
          );
        },
      ),
    );
  }

  Future<void> _navigateToHospitalSelection(
    Map<String, dynamic> condition,
    Map<String, dynamic> patientData,
  ) async {
    final result = await Navigator.push<Map<String, dynamic>>(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 800),
        pageBuilder: (context, animation, secondaryAnimation) {
          return FadeTransition(
            opacity: animation,
            child: HospitalSelectionScreen(
              emergencyType: widget.emergencyType,
              condition: condition,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
              patientData: patientData,
            ),
          );
        },
      ),
    );

    if (result != null) {
      // ✅ Hospital selected, update state and show patient form
      setState(() {
        _greenSelectedHospital = result;
        _showPatientForm = true;
        _validateForm();
      });
    }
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

  Widget _buildHeader() {
    final useHindiTypography = context.isHindi;

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _isDarkMode
                  ? <Color>[
                      _primaryColor.withValues(alpha: 0.2),
                      _accentCyan.withValues(alpha: 0.1),
                    ]
                  : <Color>[
                      Colors.white.withValues(alpha: 0.96),
                      const Color(0xFFE9F5FF),
                    ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1.2),
            boxShadow: [
              BoxShadow(
                color: _softShadow,
                blurRadius: 15,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Row(
            children: [
              AnimatedBuilder(
                animation: _pulseController,
                builder: (context, child) {
                  return Transform.scale(
                    scale: _pulseAnimation.value,
                    child: Container(
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: LinearGradient(
                          colors: [
                            _primaryColor.withValues(alpha: 0.9),
                            _secondaryBlue.withValues(alpha: 0.72),
                          ],
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _primaryColor.withValues(alpha: 0.45),
                            blurRadius: 14,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                      child: Icon(
                        widget.emergencyType == 'RED'
                            ? Icons.emergency
                            : Icons.medical_services,
                        color: Colors.white,
                        size: 24,
                      ),
                    ),
                  );
                },
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (useHindiTypography)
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
                      AppText(
                        formatRole(widget.staffRole),
                        style: TextStyle(
                          color: _textSecondary,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          letterSpacing: 1.0,
                          height: 1.0,
                          leadingDistribution: TextLeadingDistribution.even,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    const SizedBox(height: 4),
                    AppText(
                      widget.staffName,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: _textPrimary,
                        fontSize: 20,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ],
                ),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _glassWhite,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _glassBorder, width: 1),
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          margin: const EdgeInsets.only(right: 6),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _primaryColor,
                            boxShadow: [
                              BoxShadow(
                                color: _primaryColor.withValues(alpha: 0.65),
                                blurRadius: 8,
                              ),
                            ],
                          ),
                        ),
                        AppText(
                          _localizedEmergencyTypeLabel,
                          style: TextStyle(
                            color: _textPrimary,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 4),
                  AppText(
                    widget.selectedAmbulance['vehicle_number'] ?? 'AMB-001',
                    style: TextStyle(color: _textSecondary, fontSize: 12),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPatientDetailsSection() {
    final useHindiTypography = context.isHindi;

    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: _sectionCardColor,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: _glassBorder, width: 1.2),
        boxShadow: [
          BoxShadow(
            color: _softShadow,
            blurRadius: 15,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Title with hospital info for GREEN second step
          Row(
            children: [
              Icon(Icons.person_outline, color: _primaryColor, size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      useHindiTypography
                          ? '\u0930\u094b\u0917\u0940 \u0935\u093f\u0935\u0930\u0923'
                          : 'Patient Details',
                      style: TextStyle(
                        color: _textPrimary,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        fontFamily: useHindiTypography ? 'Hind' : null,
                        fontFamilyFallback: useHindiTypography
                            ? _hindiFontFallbacks
                            : null,
                        height: useHindiTypography ? 1.3 : null,
                        letterSpacing: useHindiTypography ? 0.0 : null,
                        leadingDistribution: useHindiTypography
                            ? TextLeadingDistribution.proportional
                            : null,
                      ),
                    ),
                  ],
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                decoration: BoxDecoration(
                  color: _primaryColor.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(4),
                ),
                child: AppText(
                  context.isHindi
                      ? '\u0906\u0935\u0936\u094d\u092f\u0915'
                      : 'REQUIRED',
                  style: TextStyle(
                    color: _textSecondary,
                    fontSize: 10,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          // Patient Name
          _buildTextField(
            controller: _patientNameController,
            label: 'Patient Name *',
            hintText: context.tr('Enter patient full name'),
            icon: Icons.badge_outlined,
            hasError: _isPatientNameError,
            onChanged: (_) => _validateForm(),
          ),
          const SizedBox(height: 16),

          // Relative Phone
          _buildTextField(
            controller: _relativePhoneController,
            label: 'Relative Mobile Number *',
            hintText: context.tr('10-digit mobile number for tracking'),
            icon: Icons.phone_outlined,
            keyboardType: TextInputType.phone,
            maxLength: 10,
            hasError: _isRelativePhoneError,
            onChanged: (_) => _validateForm(),
          ),

          // Optional Fields Expander
          const SizedBox(height: 16),
          _buildOptionalFieldsExpander(),
        ],
      ),
    );
  }

  Widget _buildOptionalFieldsExpander() {
    return Container(
      decoration: BoxDecoration(
        color: _isDarkMode
            ? Colors.white.withValues(alpha: 0.03)
            : Colors.white.withValues(alpha: 0.72),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _glassBorder),
      ),
      child: Column(
        children: [
          // Expander Header
          GestureDetector(
            onTap: () {
              setState(() {
                _showOptionalFields = !_showOptionalFields;
              });
            },
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: _isDarkMode
                    ? Colors.white.withValues(alpha: 0.05)
                    : Colors.white.withValues(alpha: 0.86),
                borderRadius: BorderRadius.only(
                  topLeft: const Radius.circular(12),
                  topRight: const Radius.circular(12),
                  bottomLeft: _showOptionalFields
                      ? Radius.zero
                      : const Radius.circular(12),
                  bottomRight: _showOptionalFields
                      ? Radius.zero
                      : const Radius.circular(12),
                ),
              ),
              child: Row(
                children: [
                  Icon(
                    _showOptionalFields ? Icons.expand_less : Icons.expand_more,
                    color: _textSecondary,
                    size: 20,
                  ),
                  const SizedBox(width: 8),
                  Flexible(
                    child: AppText(
                      widget.emergencyType == 'RED'
                          ? "FILL OTHER"
                          : "FILL OTHER",
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight: FontWeight.bold,
                        color: _textPrimary,
                        letterSpacing: 0.5,
                      ),
                      textAlign: TextAlign.center,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Container(
                    constraints: const BoxConstraints(maxWidth: 70),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: _isDarkMode
                          ? Colors.white.withValues(alpha: 0.1)
                          : const Color(0xFFE9F4FF),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: AppText(
                      context.isHindi
                          ? '\u0935\u0948\u0915\u0932\u094d\u092a\u093f\u0915'
                          : 'OPTIONAL',
                      style: TextStyle(
                        color: _textSecondary,
                        fontSize: 10,
                        fontWeight: FontWeight.bold,
                      ),
                      textAlign: TextAlign.center,
                      overflow: TextOverflow.clip,
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Optional Fields Content
          if (_showOptionalFields)
            Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                children: [
                  // Patient Phone & Age Row
                  LayoutBuilder(
                    builder: (context, constraints) {
                      if (constraints.maxWidth < 400) {
                        return Column(
                          children: [
                            _buildTextField(
                              controller: _patientPhoneController,
                              label: 'Patient Phone',
                              hintText: context.tr('Patient mobile'),
                              icon: Icons.phone_iphone_outlined,
                              keyboardType: TextInputType.phone,
                              maxLength: 10,
                            ),
                            const SizedBox(height: 16),
                            _buildTextField(
                              controller: _ageController,
                              label: context.isHindi ? 'आयु' : 'Age',
                              hintText: context.tr('Age in years'),
                              icon: Icons.cake_outlined,
                              keyboardType: TextInputType.number,
                              maxLength: 3,
                            ),
                          ],
                        );
                      } else {
                        return Row(
                          children: [
                            Expanded(
                              child: _buildTextField(
                                controller: _patientPhoneController,
                                label: 'Patient Phone',
                                hintText: context.tr('Patient mobile'),
                                icon: Icons.phone_iphone_outlined,
                                keyboardType: TextInputType.phone,
                                maxLength: 10,
                              ),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: _buildTextField(
                                controller: _ageController,
                                label: context.isHindi ? 'आयु' : 'Age',
                                hintText: context.tr('Age in years'),
                                icon: Icons.cake_outlined,
                                keyboardType: TextInputType.number,
                                maxLength: 3,
                              ),
                            ),
                          ],
                        );
                      }
                    },
                  ),
                  const SizedBox(height: 16),

                  // Gender Selection
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AppText(
                        context.isHindi ? 'लिंग' : 'Gender',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.8),
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        children: [
                          Expanded(child: _buildGenderOption('Male', Icons.male)),
                          const SizedBox(width: 10),
                          Expanded(child: _buildGenderOption('Female', Icons.female)),
                          const SizedBox(width: 10),
                          Expanded(child: _buildGenderOption('Other', Icons.transgender)),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Symptoms/Notes
                  _buildTextField(
                    controller: _symptomsController,
                    label: context.isHindi
                        ? 'लक्षण/नोट्स'
                        : 'Symptoms/Notes',
                    hintText: context.tr('Brief description of symptoms'),
                    icon: Icons.notes_outlined,
                    maxLines: 2,
                  ),
                ],
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildTextField({
    required TextEditingController controller,
    required String label,
    required String hintText,
    required IconData icon,
    TextInputType keyboardType = TextInputType.text,
    int maxLines = 1,
    int? maxLength,
    bool hasError = false,
    void Function(String)? onChanged,
  }) {
    final useHindiTypography = context.isHindi;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AppText(
          label,
          style: TextStyle(
            color: hasError ? _validationErrorColor : _textSecondary,
            fontSize: 14,
            fontWeight: FontWeight.w600,
            fontFamily: useHindiTypography ? 'Hind' : null,
            fontFamilyFallback: useHindiTypography ? _hindiFontFallbacks : null,
            height: useHindiTypography ? 1.32 : null,
            letterSpacing: useHindiTypography ? 0.0 : null,
            leadingDistribution: useHindiTypography
                ? TextLeadingDistribution.proportional
                : null,
          ),
        ),
        const SizedBox(height: 6),
        Container(
          decoration: BoxDecoration(
            color: _inputFill,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: hasError ? _validationErrorColor : _glassBorder,
              width: hasError ? 1.8 : 1,
            ),
            boxShadow: hasError
                ? [
                    BoxShadow(
                      color: _validationErrorColor.withValues(alpha: 0.14),
                      blurRadius: 10,
                      spreadRadius: 1,
                    ),
                  ]
                : null,
          ),
          child: TextField(
            controller: controller,
            keyboardType: keyboardType,
            maxLines: maxLines,
            maxLength: maxLength,
            onChanged: onChanged,
            style: TextStyle(
              color: _inputTextColor,
              fontSize: 16,
              fontFamily: useHindiTypography ? 'Hind' : null,
              fontFamilyFallback: useHindiTypography
                  ? _hindiFontFallbacks
                  : null,
              height: useHindiTypography ? 1.34 : null,
              letterSpacing: useHindiTypography ? 0.0 : null,
              leadingDistribution: useHindiTypography
                  ? TextLeadingDistribution.proportional
                  : null,
            ),
            decoration: InputDecoration(
              hintText: hintText,
              hintStyle: TextStyle(color: _inputHintColor),
              prefixIcon: Icon(
                icon,
                color: hasError ? _validationErrorColor : _textSecondary,
              ),
              border: InputBorder.none,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 14,
              ),
              counterText: '',
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildGenderOption(String gender, IconData icon) {
    final isHindiTypography = context.isHindi;
    bool isSelected = _selectedGender == gender;
    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedGender = isSelected ? null : gender;
        });
      },
      child: Container(
        height: isHindiTypography ? 48 : 45,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: isSelected ? _primaryColor.withValues(alpha: 0.3) : _inputFill,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? _primaryColor : _glassBorder,
            width: isSelected ? 2 : 1,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.max,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              color: isSelected ? Colors.white : _textSecondary,
              size: 18,
            ),
            const SizedBox(width: 6),
            Flexible(
              child: AppText(
              gender,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: isSelected ? Colors.white : _textPrimary,
                fontSize: isHindiTypography ? 15 : 14,
                fontWeight: isHindiTypography
                    ? (isSelected ? FontWeight.w600 : FontWeight.w500)
                    : (isSelected ? FontWeight.bold : FontWeight.normal),
                height: isHindiTypography ? 1.26 : 1.2,
                letterSpacing: isHindiTypography ? 0.0 : null,
                leadingDistribution: isHindiTypography
                    ? TextLeadingDistribution.proportional
                    : TextLeadingDistribution.even,
              ),
              strutStyle: isHindiTypography
                  ? const StrutStyle(
                      fontFamily: 'Noto Sans Devanagari',
                      fontFamilyFallback: <String>[
                        'Noto Sans Devanagari',
                        'Hind',
                        'Kohinoor Devanagari',
                        'Mangal',
                        'sans-serif',
                      ],
                      fontSize: 15,
                      height: 1.26,
                      leading: 0.04,
                      forceStrutHeight: false,
                    )
                  : null,
            ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildConditionDropdown() {
    final useHindiTypography = context.isHindi;
    final showConditionError = _isConditionError;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Section Title
        Row(
          children: [
            Icon(
              Icons.medical_services_outlined,
              color: showConditionError ? _validationErrorColor : _primaryColor,
              size: 20,
            ),
            const SizedBox(width: 8),
            AppText(
              'Select Condition *',
              style: TextStyle(
                color: showConditionError
                    ? _validationErrorColor
                    : _textPrimary,
                fontSize: 18,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),

        // Search Field
        Container(
          decoration: BoxDecoration(
            color: _inputFill,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: showConditionError ? _validationErrorColor : _glassBorder,
              width: showConditionError ? 1.8 : 1,
            ),
          ),
          child: TextField(
            controller: _searchController,
            style: TextStyle(
              color: _inputTextColor,
              fontSize: 16,
              fontFamily: useHindiTypography ? 'Hind' : null,
              fontFamilyFallback: useHindiTypography
                  ? _hindiFontFallbacks
                  : null,
              height: useHindiTypography ? 1.34 : null,
              letterSpacing: useHindiTypography ? 0.0 : null,
              leadingDistribution: useHindiTypography
                  ? TextLeadingDistribution.proportional
                  : null,
            ),
            decoration: InputDecoration(
              hintText: context.tr('Search conditions...'),
              hintStyle: TextStyle(color: _inputHintColor),
              prefixIcon: Icon(Icons.search, color: _textSecondary),
              suffixIcon: _searchController.text.isNotEmpty
                  ? IconButton(
                      icon: Icon(Icons.clear, color: _textSecondary),
                      onPressed: () {
                        _searchController.clear();
                        setState(() {
                          _filteredConditions = _currentConditions;
                        });
                      },
                    )
                  : null,
              border: InputBorder.none,
              contentPadding: const EdgeInsets.symmetric(
                horizontal: 16,
                vertical: 14,
              ),
            ),
          ),
        ),
        const SizedBox(height: 16),

        // Dropdown Container
        Container(
          decoration: BoxDecoration(
            color: _inputFill,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(
              color: showConditionError ? _validationErrorColor : _glassBorder,
              width: showConditionError ? 1.8 : 1,
            ),
          ),
          child: DropdownButtonHideUnderline(
            child: DropdownButton<String>(
              value: _selectedCondition,
              isExpanded: true,
              icon: Icon(Icons.arrow_drop_down, color: _textSecondary),
              iconSize: 30,
              elevation: 16,
              style: TextStyle(color: _inputTextColor, fontSize: 16),
              dropdownColor: _isDarkMode ? _cardBg : _lightCardBg,
              borderRadius: BorderRadius.circular(12),
              hint: Padding(
                padding: const EdgeInsets.only(left: 16),
                child: AppText(
                  'Select a condition',
                  style: TextStyle(color: _inputHintColor),
                ),
              ),
              items: _filteredConditions.map((condition) {
                return DropdownMenuItem<String>(
                  value: condition['id'],
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 10,
                    ),
                    child: Row(
                      children: [
                        Icon(
                          condition['icon'] as IconData,
                          color: condition['color'] as Color,
                          size: 20,
                        ),
                        const SizedBox(width: 12),
                        AppText(
                          condition['name'],
                          style: TextStyle(color: _inputTextColor),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
              onChanged: _handleConditionSelection,
            ),
          ),
        ),

        // Selected Condition Preview
        if (_selectedCondition != null) ...[
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(
              color: _primaryColor.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _primaryColor.withValues(alpha: 0.3)),
            ),
            child: Row(
              children: [
                Icon(Icons.check_circle, color: _primaryColor, size: 20),
                const SizedBox(width: 8),
                AppText(
                  _currentConditions.firstWhere(
                    (c) => c['id'] == _selectedCondition,
                  )['name'],
                  style: TextStyle(
                    color: _textPrimary,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildContinueButton() {
    bool isButtonEnabled = _isContinueVisible && !_isLoading;

    // Button text based on flow
    String buttonText;
    if (widget.emergencyType == 'RED') {
      buttonText = "PROCEED TO ACTIVE TRIP";
    } else if (widget.emergencyType == 'GREEN' && !_showPatientForm) {
      buttonText = "SELECT HOSPITAL & CONTINUE";
    } else {
      buttonText = "CREATE NORMAL TRIP";
    }

    return Stack(
      children: [
        // Button background - Always visible
        MouseRegion(
          cursor: isButtonEnabled
              ? SystemMouseCursors.click
              : SystemMouseCursors.basic,
          child: GestureDetector(
            onTap: () {
              if (isButtonEnabled) {
                _handleContinue();
              } else {
                // Show error message when clicked without filling details
                _showFillDetailsMessage();
              }
            },
            child: Container(
              height: 56,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: isButtonEnabled
                      ? <Color>[_primaryColor, _primaryColor.withValues(alpha: 0.8)]
                      : [
                          _isDarkMode
                              ? Colors.grey.withValues(alpha: 0.3)
                              : const Color(0xFFB6CADB),
                          _isDarkMode
                              ? Colors.grey.withValues(alpha: 0.2)
                              : const Color(0xFF9FBAD0),
                        ],
                ),
                borderRadius: BorderRadius.circular(16),
                boxShadow: isButtonEnabled
                    ? [
                        BoxShadow(
                          color: _primaryColor.withValues(alpha: 
                            _isDarkMode ? 0.5 : 0.36,
                          ),
                          blurRadius: 20,
                          spreadRadius: 3,
                          offset: const Offset(0, 8),
                        ),
                      ]
                    : [],
                border: Border.all(
                  color: isButtonEnabled
                      ? _primaryColor.withValues(alpha: 0.5)
                      : (_isDarkMode
                            ? Colors.grey.withValues(alpha: 0.3)
                            : const Color(0xFF97B2C9)),
                  width: 1,
                ),
              ),
              child: Center(
                child: _isLoading
                    ? const SizedBox(
                        width: 24,
                        height: 24,
                        child: CircularProgressIndicator(
                          strokeWidth: 3,
                          color: Colors.white,
                        ),
                      )
                    : Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const SizedBox(width: 12),
                          Flexible(
                            child: AppText(
                              buttonText,
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: isButtonEnabled
                                    ? Colors.white
                                    : (_isDarkMode
                                          ? Colors.white.withValues(alpha: 0.5)
                                          : _lightTextPrimary.withValues(alpha: 0.6)),
                                letterSpacing: 0.5,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Icon(
                            Icons.arrow_forward,
                            color: isButtonEnabled
                                ? Colors.white
                                : (_isDarkMode
                                      ? Colors.white.withValues(alpha: 0.5)
                                      : _lightTextPrimary.withValues(alpha: 0.6)),
                            size: 20,
                          ),
                        ],
                      ),
              ),
            ),
          ),
        ),

        // Loading overlay
        if (_isLoading)
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                color: (_isDarkMode ? Colors.black : const Color(0xFF5F86AA))
                    .withValues(alpha: 0.26),
              ),
            ),
          ),
      ],
    );
  }

  void _showFillDetailsMessage() {
    setState(() {
      _showValidationErrors = true;
    });

    // Count missing fields
    int missingCount = 0;

    if (widget.emergencyType == 'RED') {
      if (_patientNameController.text.trim().isEmpty) missingCount++;
      if (_relativePhoneController.text.trim().length < 10) missingCount++;
      if (_selectedCondition == null) missingCount++;
    } else if (widget.emergencyType == 'GREEN') {
      if (!_showPatientForm) {
        // Step 1: Only condition
        if (_selectedCondition == null) missingCount++;
      } else {
        // Step 2: Patient + condition
        if (_patientNameController.text.trim().isEmpty) missingCount++;
        if (_relativePhoneController.text.trim().length < 10) missingCount++;
        if (_selectedCondition == null) missingCount++;
      }
    }

    final missingFieldsLabel =
        '$missingCount required field${missingCount > 1 ? 's' : ''} missing';

    // Calculate width based on screen size
    double screenWidth = MediaQuery.of(context).size.width;
    double snackbarWidth = screenWidth > 400 ? 350 : screenWidth - 50;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Container(
          width: snackbarWidth,
          constraints: const BoxConstraints(minHeight: 56),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          child: Row(
            children: [
              // Icon
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: Colors.white.withValues(alpha: 0.2),
                ),
                child: const Icon(
                  Icons.warning_amber_rounded,
                  color: Colors.white,
                  size: 22,
                ),
              ),

              const SizedBox(width: 12),

              // Message
              Expanded(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const AppText(
                      'Complete the form',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    AppText(
                      missingFieldsLabel,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12.5,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),

              // Badge
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: AppText(
                  missingCount.toString(),
                  style: TextStyle(
                    color: _warningAmber,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ],
          ),
        ),
        backgroundColor: _warningAmber,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
        margin: EdgeInsets.only(
          left: (screenWidth - snackbarWidth) / 2,
          right: (screenWidth - snackbarWidth) / 2,
          bottom: 20,
        ),
        duration: const Duration(seconds: 3),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      resizeToAvoidBottomInset: true,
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

          if (widget.emergencyType == 'RED') _buildEmergencyGlowLogic(),

          SafeArea(
            bottom: false,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: Column(
                  children: [
                    Expanded(
                      child: SingleChildScrollView(
                        physics: const BouncingScrollPhysics(),
                        padding: EdgeInsets.fromLTRB(
                          20,
                          24,
                          20,
                          24 + MediaQuery.of(context).padding.bottom,
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            _buildHeader(),
                            const SizedBox(height: 24),
                            _buildPatientDetailsSection(),
                            const SizedBox(height: 24),
                            _buildConditionDropdown(),
                            const SizedBox(height: 34),
                            _buildContinueButton(),
                            const SizedBox(height: 20),
                          ],
                        ),
                      ),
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

  // Emergency Glow logic helper
  Widget _buildEmergencyGlowLogic() {
    return Positioned(
      top: -50,
      right: -50,
      child: AnimatedBuilder(
        animation: _pulseController,
        builder: (context, child) {
          return Container(
            width: 300,
            height: 300,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: RadialGradient(
                colors: [
                  _emergencyRed.withValues(alpha: _pulseController.value * 0.15),
                  _emergencyRed.withValues(alpha: 0),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

