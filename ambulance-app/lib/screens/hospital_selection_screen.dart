import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:geolocator/geolocator.dart';
import 'package:url_launcher/url_launcher.dart';

// Import services and config
import '../services/auth_api.dart';
import '../config/api_constants.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/localization/language_scope.dart';

class HospitalSelectionScreen extends StatefulWidget {
  final String emergencyType;
  final Map<String, dynamic> condition;
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;
  final Map<String, dynamic>? patientData;

  const HospitalSelectionScreen({
    super.key,
    required this.emergencyType,
    required this.condition,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
    this.patientData,
  });

  @override
  State<HospitalSelectionScreen> createState() =>
      _HospitalSelectionScreenState();
}

class _HospitalSelectionScreenState extends State<HospitalSelectionScreen>
    with TickerProviderStateMixin {
  late AnimationController _fadeController;
  late AnimationController _slideController;
  late AnimationController _filterController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _filterSlideAnimation;

  // Search and filter
  final TextEditingController _searchController = TextEditingController();
  Timer? _searchDebounce;
  static const Duration _searchDebounceDuration = Duration(milliseconds: 300);

  // Filter states
  bool _showFilters = false;
  final Set<String> _selectedHospitalTypes = {};
  final Set<String> _selectedDepartments = {};
  final Set<String> _selectedEquipment = {};

  // State variables for backend integration
  List<Map<String, dynamic>> _allHospitals = [];
  List<Map<String, dynamic>> _filteredHospitals = [];
  Map<String, dynamic>? _selectedHospital;
  double? _lat;
  double? _lng;
  bool _isLoading = true;
  bool _isSearching = false;
  bool _showHospitalSelectionError = false;

  // Filter options
  final List<String> _hospitalTypes = [
    'Ayushman Card',
    'Government',
    'Private',
  ];
  final List<String> _departments = [
    'General Medicine',
    'Cardiology',
    'Neurology',
    'Orthopedic',
    'Emergency',
    'ICU',
    'Oncology',
    'Surgery',
  ];
  final List<String> _equipment = [
    'CT Scan',
    'MRI',
    'X-Ray',
    'ECG',
    'Ventilator',
    'Dialysis',
    'Cath Lab',
    'ICU',
  ];

  // Theme Colors
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _warningAmber = Color(0xFFFF3366);
  static const Color _validationRed = Color(0xFFD32F2F);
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
      : Colors.white.withValues(alpha: 0.92);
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

    // Animation controllers
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _slideController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    _filterController = AnimationController(
      duration: const Duration(milliseconds: 500),
      vsync: this,
    );

    // Define animations
    _fadeAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOutCubic),
    );

    _slideAnimation =
        Tween<Offset>(begin: const Offset(0, 0.1), end: Offset.zero).animate(
          CurvedAnimation(parent: _slideController, curve: Curves.easeOutBack),
        );

    _filterSlideAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _filterController, curve: Curves.easeInOut),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Setup search listener
    _searchController.addListener(_onSearchChanged);

    // Load nearby hospitals
    _loadNearbyHospitals();
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _filterController.dispose();
    _searchController.dispose();
    _searchDebounce?.cancel();
    super.dispose();
  }

  void _onSearchChanged() {
    _searchDebounce?.cancel();
    _searchDebounce = Timer(_searchDebounceDuration, () {
      _searchRemote(_searchController.text.trim());
    });
  }

  double _asDouble(dynamic value, {double fallback = 0}) {
    if (value is num) return value.toDouble();
    return double.tryParse(value?.toString() ?? "") ?? fallback;
  }

  int _asInt(dynamic value, {int fallback = 0}) {
    if (value is int) return value;
    return int.tryParse(value?.toString() ?? "") ?? fallback;
  }

  int _etaMinutesFromDistance(double distanceKm) {
    const avgCitySpeedKmh = 28.0;
    final eta = ((distanceKm / avgCitySpeedKmh) * 60).ceil();
    if (eta < 2) return 2;
    return eta;
  }

  String get _normalizedEmergencyLevel =>
      widget.emergencyType.trim().toUpperCase();

  Future<void> _navigateToHospital(Map<String, dynamic> hospital) async {
    final lat = _asDouble(hospital["lat"], fallback: double.nan);
    final lng = _asDouble(hospital["lng"], fallback: double.nan);
    if (!lat.isFinite || !lng.isFinite) {
      _showSnackBar("Hospital location not available", _warningAmber);
      return;
    }

    final gmapsUri = Uri.parse("google.navigation:q=$lat,$lng&mode=d");
    final fallbackUri = Uri.parse(
      "https://www.google.com/maps/dir/?api=1&destination=$lat,$lng",
    );

    if (await canLaunchUrl(gmapsUri)) {
      await launchUrl(gmapsUri, mode: LaunchMode.externalApplication);
      return;
    }

    if (await canLaunchUrl(fallbackUri)) {
      await launchUrl(fallbackUri, mode: LaunchMode.externalApplication);
      return;
    }

    _showSnackBar("Could not open maps", _warningAmber);
  }

  Future<void> _callHospital(Map<String, dynamic> hospital) async {
    final phoneRaw = (hospital["phone"] ?? "").toString().trim();
    if (phoneRaw.isEmpty) {
      _showSnackBar("Hospital phone not available", _warningAmber);
      return;
    }

    final telUri = Uri.parse("tel:$phoneRaw");
    if (!await canLaunchUrl(telUri)) {
      _showSnackBar("Could not open dialer", _warningAmber);
      return;
    }

    await launchUrl(telUri, mode: LaunchMode.externalApplication);
  }

  Future<void> _loadNearbyHospitals() async {
    setState(() {
      _isLoading = true;
    });

    try {
      // Get location permission
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        setState(() => _isLoading = false);
        _showSnackBar('Location permission denied', _warningAmber);
        return;
      }

      // Get current position
      final pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );
      _lat = pos.latitude;
      _lng = pos.longitude;

      // Call nearby API
      final uri = Uri.parse("${ApiConstants.baseUrl}/api/places/nearby")
          .replace(
            queryParameters: {
              "lat": "$_lat",
              "lng": "$_lng",
              "radiusM": "15000",
              "emergencyLevel": _normalizedEmergencyLevel,
            },
          );
      final headers = await AuthApi.authHeaders();
      headers["Content-Type"] = "application/json";

      final res = await http.get(uri, headers: headers);

      Map<String, dynamic> data = {};
      try {
        data = jsonDecode(res.body) as Map<String, dynamic>;
      } catch (_) {
        return;
      }

      if (res.statusCode < 200 ||
          res.statusCode >= 300 ||
          data["success"] != true) {
        return;
      }

      final items = (data["items"] as List).cast<Map<String, dynamic>>();

      // Directly use backend data and keep ranking metadata.
      final mapped =
          items.map((item) {
            final distanceKm = _asDouble(
              item["distanceKm"] ?? item["distance"],
            );
            final stableId =
                (item["hospitalId"] ?? item["id"] ?? item["placeId"] ?? "")
                    .toString();

            final hospitalType =
                item["hospitalType"]?.toString() ??
                item["type"]?.toString() ??
                "Private";

            final hasAyushman =
                item["hasAyushman"] ?? item["acceptsAyushman"] ?? false;

            final departments = (item["departments"] is List)
                ? (item["departments"] as List)
                      .map((dept) => dept.toString())
                      .toList()
                : <String>[];

            final equipment = (item["equipment"] is List)
                ? (item["equipment"] as List)
                      .map((eq) => eq.toString())
                      .toList()
                : <String>[];

            Color hospitalColor = _primaryBlue;
            IconData icon = Icons.local_hospital;
            if (hospitalType.toLowerCase().contains("government")) {
              hospitalColor = const Color(0xFF0066CC);
              icon = Icons.local_hospital;
            } else {
              hospitalColor = const Color(0xFF00CC88);
              icon = Icons.medical_services;
            }

            return {
              "id": stableId.isNotEmpty
                  ? stableId
                  : "${item["name"]}_${item["lat"]}_${item["lng"]}",
              "name": item["name"] ?? "Unknown Hospital",
              "address":
                  item["address"] ??
                  item["formatted_address"] ??
                  item["vicinity"] ??
                  "Location not available",
              "lat": item["lat"],
              "lng": item["lng"],
              "distance": distanceKm,
              "phone": item["phone"]?.toString(),
              "openNow": item["openNow"],
              "businessStatus": item["businessStatus"]?.toString(),
              "rating": _asDouble(item["rating"]),
              "userRatingCount": _asInt(
                item["userRatingCount"] ?? item["user_rating_count"],
              ),
              "source": (item["source"] ?? "OSM").toString(),
              "recommendedScore": _asDouble(
                item["recommendedScore"],
                fallback: 999,
              ),
              "recommended": item["recommended"] == true,
              "hospitalId": item["hospitalId"]?.toString(),
              "placeId": item["placeId"]?.toString(),
              "type": hospitalType,
              "hasAyushman": hasAyushman,
              "departments": departments,
              "equipment": equipment,
              "icon": icon,
              "color": hospitalColor,
              "rawData": item,
            };
          }).toList()..sort((a, b) {
            final aRecommended = a["recommended"] == true ? 0 : 1;
            final bRecommended = b["recommended"] == true ? 0 : 1;
            if (aRecommended != bRecommended) {
              return aRecommended - bRecommended;
            }

            final aScore = _asDouble(a["recommendedScore"], fallback: 999);
            final bScore = _asDouble(b["recommendedScore"], fallback: 999);
            if (aScore != bScore) return aScore.compareTo(bScore);

            final aDistance = _asDouble(a["distance"], fallback: 999);
            final bDistance = _asDouble(b["distance"], fallback: 999);
            return aDistance.compareTo(bDistance);
          });

      final shouldAutoSelectBest =
          widget.emergencyType.trim().toUpperCase() == "RED";
      Map<String, dynamic>? nextSelectedHospital = _selectedHospital;
      if (mapped.isNotEmpty) {
        if (shouldAutoSelectBest && nextSelectedHospital == null) {
          nextSelectedHospital = mapped.first;
        } else if (nextSelectedHospital != null) {
          final selectedId = nextSelectedHospital["id"]?.toString();
          Map<String, dynamic>? matched;
          for (final hospital in mapped) {
            if (hospital["id"]?.toString() == selectedId) {
              matched = hospital;
              break;
            }
          }
          nextSelectedHospital =
              matched ?? (shouldAutoSelectBest ? mapped.first : null);
        }
      } else {
        nextSelectedHospital = null;
      }

      setState(() {
        _allHospitals = mapped;
        _filteredHospitals = List.from(_allHospitals);
        _selectedHospital = nextSelectedHospital;
        _isLoading = false;
      });
    } catch (e) {
      setState(() => _isLoading = false);
      _showSnackBar('Failed to load nearby hospitals', _warningAmber);
    }
  }

  Future<void> _searchRemote(String query) async {
    if (query.isEmpty) {
      _filterHospitals();
      return;
    }

    setState(() {
      _isSearching = true;
    });

    try {
      if (_lat == null || _lng == null) {
        // Use local search if no location
        _filterHospitals();
        return;
      }

      final uri = Uri.parse("${ApiConstants.baseUrl}/api/places/search")
          .replace(
            queryParameters: {
              "q": query,
              "lat": "$_lat",
              "lng": "$_lng",
              "radiusM": "25000",
              "emergencyLevel": _normalizedEmergencyLevel,
            },
          );
      final headers = await AuthApi.authHeaders();
      headers["Content-Type"] = "application/json";

      final res = await http.get(uri, headers: headers);
      final data = jsonDecode(res.body) as Map<String, dynamic>;

      if (res.statusCode >= 200 &&
          res.statusCode < 300 &&
          data["success"] == true) {
        final items = (data["items"] as List).cast<Map<String, dynamic>>();

        // Directly use backend data and keep ranking metadata.
        final mapped =
            items.map((item) {
              final distanceKm = _asDouble(
                item["distanceKm"] ?? item["distance"],
              );
              final stableId =
                  (item["hospitalId"] ?? item["id"] ?? item["placeId"] ?? "")
                      .toString();

              final hospitalType =
                  item["hospitalType"]?.toString() ??
                  item["type"]?.toString() ??
                  "Private";

              final hasAyushman =
                  item["hasAyushman"] ?? item["acceptsAyushman"] ?? false;

              final departments = (item["departments"] is List)
                  ? (item["departments"] as List)
                        .map((dept) => dept.toString())
                        .toList()
                  : <String>[];

              final equipment = (item["equipment"] is List)
                  ? (item["equipment"] as List)
                        .map((eq) => eq.toString())
                        .toList()
                  : <String>[];

              return {
                "id": stableId.isNotEmpty
                    ? stableId
                    : "${item["name"]}_${item["lat"]}_${item["lng"]}",
                "name": item["name"] ?? "Unknown Hospital",
                "address":
                    item["address"] ??
                    item["formatted_address"] ??
                    item["vicinity"] ??
                    "Location not available",
                "lat": item["lat"],
                "lng": item["lng"],
                "distance": distanceKm,
                "phone": item["phone"]?.toString(),
                "openNow": item["openNow"],
                "businessStatus": item["businessStatus"]?.toString(),
                "rating": _asDouble(item["rating"]),
                "userRatingCount": _asInt(
                  item["userRatingCount"] ?? item["user_rating_count"],
                ),
                "source": (item["source"] ?? "OSM").toString(),
                "recommendedScore": _asDouble(
                  item["recommendedScore"],
                  fallback: 999,
                ),
                "recommended": item["recommended"] == true,
                "hospitalId": item["hospitalId"]?.toString(),
                "placeId": item["placeId"]?.toString(),
                "type": hospitalType,
                "hasAyushman": hasAyushman,
                "departments": departments,
                "equipment": equipment,
                "icon": Icons.local_hospital,
                "color": _primaryBlue,
                "rawData": item,
              };
            }).toList()..sort((a, b) {
              final aScore = _asDouble(a["recommendedScore"], fallback: 999);
              final bScore = _asDouble(b["recommendedScore"], fallback: 999);
              if (aScore != bScore) return aScore.compareTo(bScore);

              final aDistance = _asDouble(a["distance"], fallback: 999);
              final bDistance = _asDouble(b["distance"], fallback: 999);
              return aDistance.compareTo(bDistance);
            });

        setState(() {
          _allHospitals = mapped;
          _filteredHospitals = mapped;
          _isSearching = false;
        });
      } else {
        // Fallback to local search
        _filterHospitals();
      }
    } catch (e) {
      // Fallback to local search
      _filterHospitals();
    }
  }

  void _filterHospitals() {
    setState(() {
      _isSearching = true;
    });

    final query = _searchController.text.toLowerCase().trim();

    Future.delayed(const Duration(milliseconds: 200), () {
      setState(() {
        _filteredHospitals = _allHospitals.where((hospital) {
          // Search filter
          final nameMatch = hospital['name'].toLowerCase().contains(query);
          final addressMatch = hospital['address'].toLowerCase().contains(
            query,
          );
          final searchMatch = query.isEmpty || nameMatch || addressMatch;

          // Type filters
          bool typeMatch = _selectedHospitalTypes.isEmpty;
          if (_selectedHospitalTypes.isNotEmpty) {
            if (_selectedHospitalTypes.contains('Ayushman Card')) {
              typeMatch = hospital['hasAyushman'] == true;
            }
            if (_selectedHospitalTypes.contains('Government')) {
              typeMatch = typeMatch || hospital['type'] == 'Government';
            }
            if (_selectedHospitalTypes.contains('Private')) {
              typeMatch = typeMatch || hospital['type'] == 'Private';
            }
          }

          // Department filters
          bool departmentMatch = _selectedDepartments.isEmpty;
          if (_selectedDepartments.isNotEmpty) {
            departmentMatch = _selectedDepartments.any(
              (dept) => hospital['departments'].contains(dept),
            );
          }

          // Equipment filters
          bool equipmentMatch = _selectedEquipment.isEmpty;
          if (_selectedEquipment.isNotEmpty) {
            equipmentMatch = _selectedEquipment.any(
              (eq) => hospital['equipment'].contains(eq),
            );
          }

          return searchMatch && typeMatch && departmentMatch && equipmentMatch;
        }).toList();

        _isSearching = false;
      });
    });
  }

  void _toggleFilters() {
    setState(() {
      _showFilters = !_showFilters;
      if (_showFilters) {
        _filterController.forward();
      } else {
        _filterController.reverse();
      }
    });
  }

  void _toggleFilterOption(String filterType, String option) {
    setState(() {
      switch (filterType) {
        case 'type':
          if (_selectedHospitalTypes.contains(option)) {
            _selectedHospitalTypes.remove(option);
          } else {
            _selectedHospitalTypes.add(option);
          }
          break;
        case 'department':
          if (_selectedDepartments.contains(option)) {
            _selectedDepartments.remove(option);
          } else {
            _selectedDepartments.add(option);
          }
          break;
        case 'equipment':
          if (_selectedEquipment.contains(option)) {
            _selectedEquipment.remove(option);
          } else {
            _selectedEquipment.add(option);
          }
          break;
      }
      _filterHospitals();
    });
  }

  void _clearAllFilters() {
    setState(() {
      _selectedHospitalTypes.clear();
      _selectedDepartments.clear();
      _selectedEquipment.clear();
      _searchController.clear();
      _filteredHospitals = List.from(_allHospitals);
    });
  }

  void _selectHospital(Map<String, dynamic> hospital) {
    setState(() {
      _selectedHospital = hospital;
      _showHospitalSelectionError = false;
    });
  }

  Future<void> _handleContinue() async {
    if (_selectedHospital == null) {
      setState(() {
        _showHospitalSelectionError = true;
      });
      _showSnackBar('Please select a hospital', _warningAmber);
      return;
    }

    // Save hospital selection to shared preferences
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('selected_hospital_id', _selectedHospital!['id']);
    await prefs.setString('selected_hospital_name', _selectedHospital!['name']);
    await prefs.setString('emergency_level', _normalizedEmergencyLevel);

    // Prepare hospital data to pass back
    final hospitalData = {
      ..._selectedHospital!,
      'conditionId': widget.condition['id'],
      'emergencyLevel': _normalizedEmergencyLevel,
    };

    if (!mounted) return;

    // Navigate back with selected hospital
    Navigator.pop(context, hospitalData);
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

  String _localizedEmergencyTypeLabel(String emergencyType) {
    final normalized = emergencyType.trim().toUpperCase();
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
      case 'GREEN':
        return 'सामान्य';
      case 'RED':
        return 'गंभीर';
      default:
        return emergencyType;
    }
  }

  Widget _buildHeader() {
    final isHindiTypography = context.isHindi;
    final emergencyTypeLabel = _localizedEmergencyTypeLabel(
      widget.emergencyType,
    );
    final gradientColors = _isDarkMode
        ? <Color>[_successGreen.withValues(alpha: 0.2), _accentCyan.withValues(alpha: 0.1)]
        : <Color>[Colors.white.withValues(alpha: 0.92), const Color(0xFFE9F4FF)];
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: gradientColors),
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
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: LinearGradient(
                    colors: [
                      _successGreen.withValues(alpha: 0.8),
                      _secondaryBlue.withValues(alpha: 0.6),
                    ],
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: _successGreen.withValues(alpha: 
                        _isDarkMode ? 0.35 : 0.24,
                      ),
                      blurRadius: 20,
                      spreadRadius: 1,
                    ),
                  ],
                ),
                child: Icon(
                  widget.condition['icon'] ?? Icons.local_hospital,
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
                    if (isHindiTypography)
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
                        widget.staffRole.toUpperCase(),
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
                      style: TextStyle(
                        color: _textPrimary,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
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
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          margin: const EdgeInsets.only(right: 6),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _successGreen,
                            boxShadow: [
                              BoxShadow(color: _successGreen, blurRadius: 8),
                            ],
                          ),
                        ),
                        AppText(
                          emergencyTypeLabel,
                          style: TextStyle(
                            color: _textPrimary,
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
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

  Widget _buildSearchBar() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _glassBorder, width: 1),
            boxShadow: [
              BoxShadow(
                color: _softShadow,
                blurRadius: 14,
                spreadRadius: 0.4,
                offset: const Offset(0, 5),
              ),
            ],
          ),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _searchController,
                  style: TextStyle(color: _inputTextColor),
                  decoration: InputDecoration(
                    hintText: context.tr('Search hospitals...'),
                    hintStyle: TextStyle(color: _inputHintColor),
                    prefixIcon: Icon(Icons.search, color: _textSecondary),
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                  ),
                ),
              ),
              IconButton(
                onPressed: _toggleFilters,
                icon: AnimatedContainer(
                  duration: const Duration(milliseconds: 300),
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: _showFilters
                          ? [_successGreen, _successGreen.withValues(alpha: 0.7)]
                          : [_inputFill, _inputFill],
                    ),
                  ),
                  child: Icon(
                    Icons.filter_list,
                    color: _showFilters ? Colors.white : _textSecondary,
                    size: 20,
                  ),
                ),
              ),
              const SizedBox(width: 8),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFiltersPanel() {
    return SizeTransition(
      sizeFactor: _filterSlideAnimation,
      child: FadeTransition(
        opacity: _filterSlideAnimation,
        child: Container(
          margin: const EdgeInsets.only(top: 16),
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
            boxShadow: [
              BoxShadow(
                color: _softShadow,
                blurRadius: 18,
                spreadRadius: 0.4,
                offset: const Offset(0, 8),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Quick Filters
              _buildFilterSection(
                title: 'Quick Filters',
                options: _hospitalTypes,
                selectedOptions: _selectedHospitalTypes,
                filterType: 'type',
              ),
              const SizedBox(height: 20),

              // Required Departments
              _buildFilterSection(
                title: 'Required Departments',
                options: _departments,
                selectedOptions: _selectedDepartments,
                filterType: 'department',
              ),
              const SizedBox(height: 20),

              // Required Equipment
              _buildFilterSection(
                title: 'Required Equipment',
                options: _equipment,
                selectedOptions: _selectedEquipment,
                filterType: 'equipment',
              ),

              // Clear all filters button
              if (_selectedHospitalTypes.isNotEmpty ||
                  _selectedDepartments.isNotEmpty ||
                  _selectedEquipment.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: GestureDetector(
                    onTap: _clearAllFilters,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 10,
                      ),
                      decoration: BoxDecoration(
                        color: _successGreen.withValues(alpha: 
                          _isDarkMode ? 0.2 : 0.12,
                        ),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _successGreen.withValues(alpha: 
                            _isDarkMode ? 0.32 : 0.22,
                          ),
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(Icons.clear_all, color: _successGreen, size: 18),
                          const SizedBox(width: 8),
                          AppText(
                            'Clear all filters',
                            style: TextStyle(
                              color: _successGreen,
                              fontSize: 14,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildFilterSection({
    required String title,
    required List<String> options,
    required Set<String> selectedOptions,
    required String filterType,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AppText(
          title,
          style: TextStyle(
            color: _textPrimary,
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: options.map((option) {
            bool isSelected = selectedOptions.contains(option);
            return GestureDetector(
              onTap: () => _toggleFilterOption(filterType, option),
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 200),
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: isSelected
                      ? _successGreen.withValues(alpha: _isDarkMode ? 0.3 : 0.14)
                      : _inputFill,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isSelected ? _successGreen : _glassBorder,
                    width: isSelected ? 2 : 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (isSelected)
                      Icon(Icons.check, color: _successGreen, size: 14),
                    if (isSelected) const SizedBox(width: 4),
                    AppText(
                      option,
                      style: TextStyle(
                        color: isSelected
                            ? (_isDarkMode ? Colors.white : _successGreen)
                            : _textSecondary,
                        fontSize: 12,
                        fontWeight: isSelected
                            ? FontWeight.w600
                            : FontWeight.normal,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  Widget _buildHospitalCard(Map<String, dynamic> hospital) {
    final useHindiTypography = context.isHindi;
    bool isSelected = _selectedHospital?['id'] == hospital['id'];
    final showSelectionError =
        _showHospitalSelectionError && _selectedHospital == null;
    final isRecommended = hospital['recommended'] == true;
    final distanceKm = _asDouble(hospital['distance']);
    final etaMinutes = _etaMinutesFromDistance(distanceKm);
    final bool? openNow = hospital['openNow'] is bool
        ? hospital['openNow'] as bool
        : null;
    final openLabel = openNow == null
        ? 'Status N/A'
        : (openNow ? 'Open now' : 'Closed');
    final openColor = openNow == null
        ? _textSecondary
        : (openNow ? _successGreen : _warningAmber);
    final hasPhone = (hospital['phone'] ?? '').toString().trim().isNotEmpty;
    final departments = ((hospital['departments'] as List?) ?? const [])
        .map((dept) => dept.toString().trim())
        .where((dept) => dept.isNotEmpty)
        .toList();
    final equipment = ((hospital['equipment'] as List?) ?? const [])
        .map((eq) => eq.toString().trim())
        .where((eq) => eq.isNotEmpty)
        .toList();
    final showDepartments = departments.isNotEmpty;
    final showEquipment = equipment.isNotEmpty;
    final showServiceInfo = showDepartments || showEquipment;
    IconData icon = hospital['icon'] as IconData;
    Color cardColor = hospital['color'] as Color;

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: GestureDetector(
          onTap: () => _selectHospital(hospital),
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 300),
            margin: const EdgeInsets.only(bottom: 16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: isSelected
                    ? [
                        cardColor.withValues(alpha: _isDarkMode ? 0.3 : 0.18),
                        cardColor.withValues(alpha: _isDarkMode ? 0.1 : 0.08),
                        _isDarkMode
                            ? _cardBg.withValues(alpha: 0.5)
                            : _lightCardBg.withValues(alpha: 0.95),
                      ]
                    : [
                        _isDarkMode ? _cardBg : _sectionCardColor,
                        _isDarkMode
                            ? _cardBg.withValues(alpha: 0.7)
                            : _lightCardBg.withValues(alpha: 0.98),
                      ],
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isSelected
                    ? cardColor
                    : (showSelectionError ? _validationRed : _glassBorder),
                width: isSelected ? 2 : (showSelectionError ? 1.6 : 1),
              ),
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: cardColor.withValues(alpha: 0.3),
                        blurRadius: 20,
                        spreadRadius: 3,
                        offset: const Offset(0, 8),
                      ),
                    ]
                  : showSelectionError
                  ? [
                      BoxShadow(
                        color: _validationRed.withValues(alpha: 0.14),
                        blurRadius: 12,
                        spreadRadius: 1,
                        offset: const Offset(0, 4),
                      ),
                    ]
                  : [
                      BoxShadow(
                        color: _softShadow,
                        blurRadius: 10,
                        spreadRadius: 1,
                        offset: const Offset(0, 4),
                      ),
                    ],
            ),
            child: Stack(
              children: [
                if (isRecommended)
                  Positioned(
                    top: 12,
                    left: 74,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 8,
                        vertical: 4,
                      ),
                      decoration: BoxDecoration(
                        color: _successGreen.withValues(alpha: 
                          _isDarkMode ? 0.25 : 0.12,
                        ),
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: _successGreen.withValues(alpha: 
                            _isDarkMode ? 0.4 : 0.25,
                          ),
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.workspace_premium,
                            size: 12,
                            color: _successGreen,
                          ),
                          const SizedBox(width: 4),
                          AppText(
                            'Recommended',
                            style: TextStyle(
                              color: _successGreen,
                              fontSize: 10,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (isSelected)
                  Positioned(
                    top: 12,
                    right: 12,
                    child: Container(
                      padding: const EdgeInsets.all(6),
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: cardColor,
                        boxShadow: [
                          BoxShadow(color: cardColor, blurRadius: 10),
                        ],
                      ),
                      child: const Icon(
                        Icons.check,
                        color: Colors.white,
                        size: 16,
                      ),
                    ),
                  ),

                Padding(
                  padding: EdgeInsets.fromLTRB(
                    20,
                    isRecommended ? 38 : 20,
                    20,
                    20,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Hospital name and basic info
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.all(10),
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              gradient: LinearGradient(
                                colors: [cardColor, cardColor.withValues(alpha: 0.7)],
                              ),
                            ),
                            child: Icon(icon, color: Colors.white, size: 24),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                AppText(
                                  hospital['name'],
                                  style: TextStyle(
                                    color: _textPrimary,
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
                                  ),
                                  maxLines: 2,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                if (isRecommended &&
                                    widget.emergencyType.trim().toUpperCase() ==
                                        'RED')
                                  Padding(
                                    padding: const EdgeInsets.only(top: 2),
                                    child: AppText(
                                      'Best match for critical transfer',
                                      style: TextStyle(
                                        color: _successGreen,
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                  ),
                                const SizedBox(height: 4),
                                Row(
                                  children: [
                                    // Hospital type badges
                                    if (hospital['hasAyushman'])
                                      Container(
                                        constraints: const BoxConstraints(
                                          maxWidth: 65,
                                        ),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 5,
                                          vertical: 2,
                                        ),
                                        margin: const EdgeInsets.only(right: 4),
                                        decoration: BoxDecoration(
                                          color: _successGreen.withValues(alpha: 
                                            _isDarkMode ? 0.2 : 0.12,
                                          ),
                                          borderRadius: BorderRadius.circular(
                                            4,
                                          ),
                                          border: Border.all(
                                            color: _successGreen.withValues(alpha: 
                                              _isDarkMode ? 0.3 : 0.2,
                                            ),
                                          ),
                                        ),
                                        child: AppText(
                                          'Ayushman',
                                          style: TextStyle(
                                            color: _successGreen,
                                            fontSize: 9,
                                            fontWeight: FontWeight.bold,
                                            overflow: TextOverflow.ellipsis,
                                          ),
                                          maxLines: 1,
                                        ),
                                      ),
                                    Container(
                                      constraints: const BoxConstraints(
                                        maxWidth: 70,
                                      ),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 5,
                                        vertical: 2,
                                      ),
                                      margin: const EdgeInsets.only(right: 4),
                                      decoration: BoxDecoration(
                                        color: _inputFill,
                                        borderRadius: BorderRadius.circular(4),
                                        border: Border.all(color: _glassBorder),
                                      ),
                                      child: AppText(
                                        hospital['type'],
                                        style: TextStyle(
                                          color: _textSecondary,
                                          fontSize: 9,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        maxLines: 1,
                                      ),
                                    ),

                                    const Expanded(child: SizedBox()),

                                    // Rating
                                    Container(
                                      constraints: const BoxConstraints(
                                        maxWidth: 50,
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          Icon(
                                            Icons.star,
                                            color:
                                                (hospital['rating'] is num &&
                                                    (hospital['rating'] as num)
                                                            .toDouble() >
                                                        0)
                                                ? _warningAmber
                                                : _textSecondary.withValues(alpha: 
                                                    0.45,
                                                  ),
                                            size: 12,
                                          ),
                                          const SizedBox(width: 3),
                                          AppText(
                                            (hospital['rating'] is num &&
                                                    (hospital['rating'] as num)
                                                            .toDouble() >
                                                        0)
                                                ? (hospital['rating'] as num)
                                                      .toDouble()
                                                      .toStringAsFixed(1)
                                                : 'N/A',
                                            style: TextStyle(
                                              color: _textPrimary,
                                              fontSize: 11,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 16),

                      // Address and distance
                      Row(
                        children: [
                          Icon(
                            Icons.location_on,
                            color: _textSecondary,
                            size: 16,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: AppText(
                              hospital['address'],
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 13,
                              ),
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: _primaryBlue.withValues(alpha: 
                                _isDarkMode ? 0.2 : 0.12,
                              ),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: _primaryBlue.withValues(alpha: 
                                  _isDarkMode ? 0.3 : 0.2,
                                ),
                              ),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  Icons.directions_car,
                                  color: _primaryBlue,
                                  size: 12,
                                ),
                                const SizedBox(width: 4),
                                AppText(
                                  '${distanceKm.toStringAsFixed(1)} km',
                                  style: TextStyle(
                                    color: _primaryBlue,
                                    fontSize: 12,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),

                      const SizedBox(height: 10),

                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: openColor.withValues(alpha: 
                                _isDarkMode ? 0.2 : 0.12,
                              ),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: openColor.withValues(alpha: 
                                  _isDarkMode ? 0.35 : 0.25,
                                ),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.schedule,
                                  size: 12,
                                  color: openColor,
                                ),
                                const SizedBox(width: 4),
                                AppText(
                                  openLabel,
                                  style: TextStyle(
                                    color: openColor,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(width: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: _accentCyan.withValues(alpha: 
                                _isDarkMode ? 0.2 : 0.12,
                              ),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: _accentCyan.withValues(alpha: 
                                  _isDarkMode ? 0.35 : 0.25,
                                ),
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.timelapse,
                                  size: 12,
                                  color: _accentCyan,
                                ),
                                const SizedBox(width: 4),
                                AppText(
                                  'ETA ~${etaMinutes}m',
                                  style: TextStyle(
                                    color: _accentCyan,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Spacer(),
                          InkWell(
                            onTap: hasPhone
                                ? () => _callHospital(hospital)
                                : null,
                            borderRadius: BorderRadius.circular(16),
                            child: Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: hasPhone
                                    ? _successGreen.withValues(alpha: 
                                        _isDarkMode ? 0.2 : 0.12,
                                      )
                                    : _inputFill,
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: hasPhone
                                      ? _successGreen.withValues(alpha: 
                                          _isDarkMode ? 0.35 : 0.25,
                                        )
                                      : _glassBorder,
                                ),
                              ),
                              child: Icon(
                                Icons.call,
                                size: 14,
                                color: hasPhone
                                    ? _successGreen
                                    : _textSecondary,
                              ),
                            ),
                          ),
                          const SizedBox(width: 6),
                          InkWell(
                            onTap: () => _navigateToHospital(hospital),
                            borderRadius: BorderRadius.circular(16),
                            child: Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: _primaryBlue.withValues(alpha: 
                                  _isDarkMode ? 0.2 : 0.12,
                                ),
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: _primaryBlue.withValues(alpha: 
                                    _isDarkMode ? 0.35 : 0.25,
                                  ),
                                ),
                              ),
                              child: Icon(
                                Icons.navigation,
                                size: 14,
                                color: _primaryBlue,
                              ),
                            ),
                          ),
                        ],
                      ),

                      if (showServiceInfo) ...[const SizedBox(height: 16)],

                      if (showDepartments)
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppText(
                              'Departments:',
                              strutStyle: useHindiTypography
                                  ? const StrutStyle(
                                      fontFamily: 'Hind',
                                      height: 1.38,
                                      leading: 0.1,
                                      forceStrutHeight: false,
                                    )
                                  : null,
                              style: TextStyle(
                                color: useHindiTypography
                                    ? _textPrimary
                                    : _textSecondary,
                                fontSize: useHindiTypography ? 13 : 12,
                                fontWeight: useHindiTypography
                                    ? FontWeight.w600
                                    : null,
                                fontFamily: useHindiTypography ? 'Hind' : null,
                                letterSpacing: useHindiTypography ? 0.0 : null,
                                height: useHindiTypography ? 1.38 : null,
                                leadingDistribution: useHindiTypography
                                    ? TextLeadingDistribution.proportional
                                    : null,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: departments
                                  .take(3)
                                  .map(
                                    (dept) => Container(
                                      constraints: const BoxConstraints(
                                        maxWidth: 150,
                                      ),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: _inputFill,
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(color: _glassBorder),
                                      ),
                                      child: AppText(
                                        dept,
                                        style: TextStyle(
                                          color: _textSecondary,
                                          fontSize: 10,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        maxLines: 1,
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                            if (departments.length > 3)
                              Padding(
                                padding: const EdgeInsets.only(top: 6),
                                child: AppText(
                                  '+${departments.length - 3} more',
                                  style: TextStyle(
                                    color: _isDarkMode
                                        ? _accentCyan
                                        : _primaryBlue,
                                    fontSize: 10,
                                  ),
                                ),
                              ),
                          ],
                        ),

                      if (showDepartments && showEquipment)
                        const SizedBox(height: 16),

                      if (showEquipment)
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppText(
                              'Equipment:',
                              strutStyle: useHindiTypography
                                  ? const StrutStyle(
                                      fontFamily: 'Hind',
                                      height: 1.38,
                                      leading: 0.1,
                                      forceStrutHeight: false,
                                    )
                                  : null,
                              style: TextStyle(
                                color: useHindiTypography
                                    ? _textPrimary
                                    : _textSecondary,
                                fontSize: useHindiTypography ? 13 : 12,
                                fontWeight: useHindiTypography
                                    ? FontWeight.w600
                                    : null,
                                fontFamily: useHindiTypography ? 'Hind' : null,
                                letterSpacing: useHindiTypography ? 0.0 : null,
                                height: useHindiTypography ? 1.38 : null,
                                leadingDistribution: useHindiTypography
                                    ? TextLeadingDistribution.proportional
                                    : null,
                              ),
                            ),
                            const SizedBox(height: 6),
                            Wrap(
                              spacing: 6,
                              runSpacing: 6,
                              children: equipment
                                  .take(4)
                                  .map(
                                    (eq) => Container(
                                      constraints: const BoxConstraints(
                                        maxWidth: 120,
                                      ),
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 8,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: _successGreen.withValues(alpha: 
                                          _isDarkMode ? 0.1 : 0.12,
                                        ),
                                        borderRadius: BorderRadius.circular(8),
                                        border: Border.all(
                                          color: _successGreen.withValues(alpha: 
                                            _isDarkMode ? 0.2 : 0.24,
                                          ),
                                        ),
                                      ),
                                      child: AppText(
                                        eq,
                                        style: TextStyle(
                                          color: _successGreen,
                                          fontSize: 10,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        maxLines: 1,
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                            if (equipment.length > 4)
                              Padding(
                                padding: const EdgeInsets.only(top: 6),
                                child: AppText(
                                  '+${equipment.length - 4} more',
                                  style: TextStyle(
                                    color: _isDarkMode
                                        ? _accentCyan
                                        : _primaryBlue,
                                    fontSize: 10,
                                  ),
                                ),
                              ),
                          ],
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildContinueButton() {
    final isEnabled = _selectedHospital != null;
    final disabledColors = _isDarkMode
        ? <Color>[const Color(0xFF4A5568), const Color(0xFF2D3748)]
        : <Color>[const Color(0xFFD7E5F4), const Color(0xFFC6DAEE)];
    final disabledTextColor = _isDarkMode
        ? Colors.white.withValues(alpha: 0.72)
        : _lightTextSecondary.withValues(alpha: 0.9);

    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        boxShadow: isEnabled
            ? [
                BoxShadow(
                  color: _successGreen.withValues(alpha: _isDarkMode ? 0.5 : 0.32),
                  blurRadius: 20,
                  spreadRadius: 3,
                  offset: const Offset(0, 8),
                ),
              ]
            : [
                BoxShadow(
                  color: _softShadow,
                  blurRadius: 10,
                  spreadRadius: 2,
                  offset: const Offset(0, 4),
                ),
              ],
      ),
      child: GestureDetector(
        onTap: _isLoading ? null : _handleContinue,
        child: Container(
          height: 56,
          width: double.infinity,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: isEnabled
                  ? [_successGreen, _successGreen.withValues(alpha: 0.8)]
                  : disabledColors,
            ),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: isEnabled
                  ? _successGreen.withValues(alpha: _isDarkMode ? 0.45 : 0.3)
                  : (_showHospitalSelectionError
                        ? _validationRed
                        : _glassBorder),
              width: _showHospitalSelectionError && !isEnabled ? 1.6 : 1,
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
                          isEnabled
                              ? 'Continue with selected hospital'
                              : 'Select a hospital to continue',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: isEnabled ? Colors.white : disabledTextColor,
                            letterSpacing: 0.5,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Icon(
                        Icons.arrow_forward,
                        color: isEnabled ? Colors.white : disabledTextColor,
                        size: 20,
                      ),
                    ],
                  ),
          ),
        ),
      ),
    );
  }

  Widget _buildLoadingScreen() {
    final isHindiTypography = context.isHindi;
    final loadingTitleStyle = TextStyle(
      color: isHindiTypography ? _textPrimary : _textSecondary,
      fontSize: isHindiTypography ? 17 : 16,
      fontWeight: isHindiTypography ? FontWeight.w600 : FontWeight.w500,
      letterSpacing: isHindiTypography ? 0.0 : null,
      height: isHindiTypography ? 1.26 : null,
      fontFamily: isHindiTypography ? 'Hind' : null,
      fontFamilyFallback: isHindiTypography ? _hindiFontFallbacks : null,
      leadingDistribution: isHindiTypography
          ? TextLeadingDistribution.proportional
          : TextLeadingDistribution.even,
      shadows: isHindiTypography
          ? const <Shadow>[Shadow(color: Color(0x33FFFFFF), blurRadius: 0.4)]
          : null,
    );
    final loadingSubtitleStyle = TextStyle(
      color: isHindiTypography ? _textSecondary : _textSecondary,
      fontSize: isHindiTypography ? 15 : 14,
      fontWeight: isHindiTypography ? FontWeight.w500 : null,
      letterSpacing: isHindiTypography ? 0.0 : null,
      height: isHindiTypography ? 1.24 : null,
      fontFamily: isHindiTypography ? 'Hind' : null,
      fontFamilyFallback: isHindiTypography ? _hindiFontFallbacks : null,
      leadingDistribution: isHindiTypography
          ? TextLeadingDistribution.proportional
          : TextLeadingDistribution.even,
      shadows: isHindiTypography
          ? const <Shadow>[Shadow(color: Color(0x22FFFFFF), blurRadius: 0.35)]
          : null,
    );
    final hindiLoadingStrut = isHindiTypography
        ? const StrutStyle(
            fontFamily: 'Hind',
            fontFamilyFallback: _hindiFontFallbacks,
            height: 1.24,
            leading: 0.04,
            forceStrutHeight: false,
          )
        : null;

    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          SizedBox(
            width: 60,
            height: 60,
            child: CircularProgressIndicator(
              strokeWidth: 4,
              valueColor: AlwaysStoppedAnimation(_successGreen),
            ),
          ),
          const SizedBox(height: 20),
          AppText(
            'Loading nearby hospitals...',
            style: loadingTitleStyle,
            strutStyle: hindiLoadingStrut,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 8),
          AppText(
            'Fetching hospitals within 15km radius',
            style: loadingSubtitleStyle,
            strutStyle: hindiLoadingStrut,
            textAlign: TextAlign.center,
          ),
        ],
      ),
    );
  }

  Widget _buildNoResultsUI() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(40),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder),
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
            children: [
              Icon(Icons.search_off, color: _textSecondary, size: 48),
              const SizedBox(height: 16),
              AppText(
                'No hospitals found',
                style: TextStyle(
                  color: _textPrimary,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
                strutStyle: context.isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: <String>[
                          'Noto Sans Devanagari',
                          'Hind',
                          'Nirmala UI',
                          'Mangal',
                          'sans-serif',
                        ],
                        fontSize: 16,
                        height: 1.26,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
              const SizedBox(height: 8),
              AppText(
                'Try changing your search or filters',
                style: TextStyle(color: _textSecondary, fontSize: 14),
                strutStyle: context.isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: <String>[
                          'Noto Sans Devanagari',
                          'Hind',
                          'Nirmala UI',
                          'Mangal',
                          'sans-serif',
                        ],
                        fontSize: 14,
                        height: 1.26,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
              const SizedBox(height: 16),
              GestureDetector(
                onTap: _clearAllFilters,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 10,
                  ),
                  decoration: BoxDecoration(
                    color: _successGreen.withValues(alpha: _isDarkMode ? 0.2 : 0.12),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: _successGreen.withValues(alpha: 
                        _isDarkMode ? 0.3 : 0.22,
                      ),
                    ),
                  ),
                  child: AppText(
                    'Clear All Filters',
                    style: TextStyle(
                      color: _successGreen,
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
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

          Positioned(
            left: 0,
            right: 0,
            bottom: 24,
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: _buildContinueButton(),
                ),
              ),
            ),
          ),

          // Scrollable Content
          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: Column(
                  children: [
                    // Header
                    Padding(
                      padding: const EdgeInsets.fromLTRB(20, 24, 20, 12),
                      child: _buildHeader(),
                    ),

                    const SizedBox(height: 4),

                    // Search bar
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: _buildSearchBar(),
                    ),
                    const SizedBox(height: 6),

                    // Filters panel
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: _buildFiltersPanel(),
                    ),
                    const SizedBox(height: 10),

                    // Results count
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: SlideTransition(
                        position: _slideAnimation,
                        child: FadeTransition(
                          opacity: _fadeAnimation,
                          child: Row(
                            children: [
                              Builder(
                                builder: (context) {
                                  final isHindiTypography = context.isHindi;
                                  return AppText(
                                    '${_filteredHospitals.length} hospitals found',
                                    style: TextStyle(
                                      color: isHindiTypography
                                          ? (_isDarkMode
                                                ? const Color(0xFFD8E4F1)
                                                : _lightTextSecondary)
                                          : _textSecondary,
                                      fontSize: isHindiTypography ? 15 : 14,
                                      fontWeight: isHindiTypography
                                          ? FontWeight.w600
                                          : FontWeight.w500,
                                      letterSpacing: isHindiTypography
                                          ? 0.0
                                          : null,
                                      height: isHindiTypography ? 1.06 : null,
                                      fontFamily: isHindiTypography
                                          ? 'Mukta'
                                          : null,
                                      fontFamilyFallback: isHindiTypography
                                          ? const <String>[
                                              'NotoSansDevanagari',
                                              'Hind',
                                            ]
                                          : null,
                                      leadingDistribution: isHindiTypography
                                          ? TextLeadingDistribution.proportional
                                          : TextLeadingDistribution.even,
                                    ),
                                    textHeightBehavior: isHindiTypography
                                        ? const TextHeightBehavior(
                                            applyHeightToFirstAscent: true,
                                            applyHeightToLastDescent: true,
                                            leadingDistribution:
                                                TextLeadingDistribution
                                                    .proportional,
                                          )
                                        : null,
                                    strutStyle: isHindiTypography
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
                                  );
                                },
                              ),
                              if (_isSearching)
                                Padding(
                                  padding: const EdgeInsets.only(left: 8),
                                  child: SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: _successGreen,
                                    ),
                                  ),
                                ),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 16),

                    // Scrollable Hospitals List with bottom padding
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(
                          left: 20,
                          right: 20,
                          bottom: 100, // Space for fixed button
                        ),
                        child: _isLoading
                            ? _buildLoadingScreen()
                            : _filteredHospitals.isEmpty
                            ? _buildNoResultsUI()
                            : ListView.builder(
                                itemCount: _filteredHospitals.length,
                                itemBuilder: (context, index) {
                                  return _buildHospitalCard(
                                    _filteredHospitals[index],
                                  );
                                },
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
}

