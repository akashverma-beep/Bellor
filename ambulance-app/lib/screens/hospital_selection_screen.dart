import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:geolocator/geolocator.dart';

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
      _filterHospitals();
    });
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
      final uri = Uri.parse(
        "${ApiConstants.baseUrl}/api/places/nearby?lat=$_lat&lng=$_lng&radiusM=15000",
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

      // Directly use backend data without hardcoded mapping
      final mapped = items.map((item) {
        final distanceKm = (item["distanceKm"] ?? item["distance"] ?? 0)
            .toDouble();

        final stableId =
            (item["hospitalId"] ?? item["id"] ?? item["placeId"] ?? "")
                .toString();

        // Determine hospital type from backend or use default
        String hospitalType =
            item["hospitalType"]?.toString() ??
            item["type"]?.toString() ??
            "Private";

        // Check Ayushman status from backend
        bool hasAyushman =
            item["hasAyushman"] ?? item["acceptsAyushman"] ?? false;

        // Use backend fields directly for departments and equipment
        List<String> departments = [];
        if (item["departments"] is List) {
          departments = (item["departments"] as List)
              .map((dept) => dept.toString())
              .toList();
        }

        List<String> equipment = [];
        if (item["equipment"] is List) {
          equipment = (item["equipment"] as List)
              .map((eq) => eq.toString())
              .toList();
        }

        // Determine color based on type from backend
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
          "rating": (item["rating"] ?? 0).toDouble(),
          "hospitalId": item["hospitalId"]?.toString(),
          "placeId": item["placeId"]?.toString(),
          "type": hospitalType, // Backend से लिया हुआ type
          "hasAyushman": hasAyushman, // Backend से लिया हुआ Ayushman status
          "departments": departments,
          "equipment": equipment,
          "icon": icon,
          "color": hospitalColor,
          "rawData": item,
        };
      }).toList();

      setState(() {
        _allHospitals = mapped;
        _filteredHospitals = List.from(_allHospitals);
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

      final uri = Uri.parse(
        "${ApiConstants.baseUrl}/api/places/search?q=${Uri.encodeComponent(query)}&lat=$_lat&lng=$_lng&radiusM=25000",
      );
      final headers = await AuthApi.authHeaders();
      headers["Content-Type"] = "application/json";

      final res = await http.get(uri, headers: headers);
      final data = jsonDecode(res.body) as Map<String, dynamic>;

      if (res.statusCode >= 200 &&
          res.statusCode < 300 &&
          data["success"] == true) {
        final items = (data["items"] as List).cast<Map<String, dynamic>>();

        // Directly use backend data
        // In _searchRemote method - मैपिंग लॉजिक में भी यही बदलाव:
        final mapped = items.map((item) {
          final distanceKm = (item["distanceKm"] ?? item["distance"] ?? 0)
              .toDouble();

          final stableId =
              (item["hospitalId"] ?? item["id"] ?? item["placeId"] ?? "")
                  .toString();

          // Determine hospital type from backend
          String hospitalType =
              item["hospitalType"]?.toString() ??
              item["type"]?.toString() ??
              "Private";

          // Check Ayushman status from backend
          bool hasAyushman =
              item["hasAyushman"] ?? item["acceptsAyushman"] ?? false;

          // Use backend fields directly
          List<String> departments = [];
          if (item["departments"] is List) {
            departments = (item["departments"] as List)
                .map((dept) => dept.toString())
                .toList();
          }

          List<String> equipment = [];
          if (item["equipment"] is List) {
            equipment = (item["equipment"] as List)
                .map((eq) => eq.toString())
                .toList();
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
            "rating": (item["rating"] ?? 0).toDouble(),
            "hospitalId": item["hospitalId"]?.toString(),
            "placeId": item["placeId"]?.toString(),
            "type": hospitalType, // Backend से लिया हुआ
            "hasAyushman": hasAyushman, // Backend से लिया हुआ
            "departments": departments,
            "equipment": equipment,
            "icon": Icons.local_hospital,
            "color": _primaryBlue,
            "rawData": item,
          };
        }).toList();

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
    });
  }

  Future<void> _handleContinue() async {
    if (_selectedHospital == null) {
      _showSnackBar('Please select a hospital', _warningAmber);
      return;
    }

    // Save hospital selection to shared preferences
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('selected_hospital_id', _selectedHospital!['id']);
    await prefs.setString('selected_hospital_name', _selectedHospital!['name']);

    // Prepare hospital data to pass back
    final hospitalData = {
      ..._selectedHospital!,
      'conditionId': widget.condition['id'],
    };

    // Navigate back with selected hospital
    Navigator.pop(context, hospitalData);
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

  String _localizedEmergencyTypeLabel(String emergencyType) {
    final normalized = emergencyType.trim().toUpperCase();
    if (!context.isHindi) {
      return normalized;
    }
    switch (normalized) {
      case 'GREEN':
        return 'ग्रीन';
      case 'RED':
        return 'रेड';
      default:
        return emergencyType;
    }
  }

  Widget _buildHeader() {
    final isHindiTypography = context.isHindi;
    final emergencyTypeLabel = _localizedEmergencyTypeLabel(
      widget.emergencyType,
    );
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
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
                      Text(
                        context.tr(widget.staffRole),
                        locale: const Locale('hi', 'IN'),
                        style: const TextStyle(
                          color: Color(0xFFF2F6FC),
                          fontSize: 14,
                          fontWeight: FontWeight.w500,
                          letterSpacing: 0.0,
                          height: 1.18,
                          fontFamily: 'Hind',
                          fontFamilyFallback: _hindiFontFallbacks,
                          leadingDistribution:
                              TextLeadingDistribution.proportional,
                        ),
                        strutStyle: const StrutStyle(
                          fontFamily: 'Hind',
                          fontFamilyFallback: _hindiFontFallbacks,
                          height: 1.18,
                          leading: 0.0,
                          forceStrutHeight: false,
                        ),
                        textHeightBehavior: const TextHeightBehavior(
                          applyHeightToFirstAscent: true,
                          applyHeightToLastDescent: true,
                          leadingDistribution:
                              TextLeadingDistribution.proportional,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      )
                    else
                      AppText(
                        widget.staffRole.toUpperCase(),
                        style: const TextStyle(
                          color: Colors.white70,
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
                      style: const TextStyle(
                        color: Colors.white,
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
                          style: const TextStyle(
                            color: Colors.white,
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
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.7),
                      fontSize: 12,
                    ),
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
            color: _glassWhite,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _searchController,
                  style: const TextStyle(color: Colors.white),
                  decoration: InputDecoration(
                    hintText: context.tr('Search hospitals...'),
                    hintStyle: const TextStyle(color: Color(0xFFE3E8F0)),
                    prefixIcon: Icon(
                      Icons.search,
                      color: Colors.white.withOpacity(0.7),
                    ),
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
                          ? [_successGreen, _successGreen.withOpacity(0.7)]
                          : [_glassWhite, _glassWhite],
                    ),
                  ),
                  child: Icon(
                    Icons.filter_list,
                    color: _showFilters
                        ? Colors.white
                        : Colors.white.withOpacity(0.7),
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
            color: _cardBg.withOpacity(0.9),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
                        color: _successGreen.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: _successGreen.withOpacity(0.3),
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
          style: const TextStyle(
            color: Colors.white,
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
                      ? _successGreen.withOpacity(0.3)
                      : _glassWhite,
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
                            ? Colors.white
                            : Colors.white.withOpacity(0.8),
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
                        cardColor.withOpacity(0.3),
                        cardColor.withOpacity(0.1),
                        _cardBg.withOpacity(0.5),
                      ]
                    : [_cardBg, _cardBg.withOpacity(0.7)],
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: isSelected ? cardColor : _glassBorder,
                width: isSelected ? 2 : 1,
              ),
              boxShadow: isSelected
                  ? [
                      BoxShadow(
                        color: cardColor.withOpacity(0.3),
                        blurRadius: 20,
                        spreadRadius: 3,
                        offset: const Offset(0, 8),
                      ),
                    ]
                  : [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.2),
                        blurRadius: 10,
                        spreadRadius: 1,
                        offset: const Offset(0, 4),
                      ),
                    ],
            ),
            child: Stack(
              children: [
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
                  padding: const EdgeInsets.all(20),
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
                                colors: [cardColor, cardColor.withOpacity(0.7)],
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
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 18,
                                    fontWeight: FontWeight.bold,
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
                                          color: _successGreen.withOpacity(0.2),
                                          borderRadius: BorderRadius.circular(
                                            4,
                                          ),
                                          border: Border.all(
                                            color: _successGreen.withOpacity(
                                              0.3,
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
                                        color: _glassWhite,
                                        borderRadius: BorderRadius.circular(4),
                                        border: Border.all(color: _glassBorder),
                                      ),
                                      child: AppText(
                                        hospital['type'],
                                        style: TextStyle(
                                          color: Colors.white.withOpacity(0.8),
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
                                            color: _warningAmber,
                                            size: 12,
                                          ),
                                          const SizedBox(width: 3),
                                          AppText(
                                            hospital['rating'].toStringAsFixed(
                                              1,
                                            ),
                                            style: const TextStyle(
                                              color: Colors.white,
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
                            color: Colors.white.withOpacity(0.7),
                            size: 16,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: AppText(
                              hospital['address'],
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.8),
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
                              color: _primaryBlue.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: _primaryBlue.withOpacity(0.3),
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
                                  '${hospital['distance'].toStringAsFixed(1)} km',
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

                      const SizedBox(height: 16),

                      // Departments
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
                                  ? Colors.white
                                  : Colors.white.withOpacity(0.7),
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
                            children: (hospital['departments'] as List<dynamic>)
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
                                      color: _glassWhite,
                                      borderRadius: BorderRadius.circular(8),
                                    ),
                                    child: AppText(
                                      dept.toString(),
                                      style: TextStyle(
                                        color: Colors.white.withOpacity(0.8),
                                        fontSize: 10,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      maxLines: 1,
                                    ),
                                  ),
                                )
                                .toList(),
                          ),
                          if ((hospital['departments'] as List).length > 3)
                            Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: AppText(
                                '+${(hospital['departments'] as List).length - 3} more',
                                style: TextStyle(
                                  color: _accentCyan,
                                  fontSize: 10,
                                ),
                              ),
                            ),
                        ],
                      ),

                      const SizedBox(height: 16),

                      // Equipment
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
                                  ? Colors.white
                                  : Colors.white.withOpacity(0.7),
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
                            children: (hospital['equipment'] as List<dynamic>)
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
                                      color: _successGreen.withOpacity(0.1),
                                      borderRadius: BorderRadius.circular(8),
                                      border: Border.all(
                                        color: _successGreen.withOpacity(0.2),
                                      ),
                                    ),
                                    child: AppText(
                                      eq.toString(),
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
                          if ((hospital['equipment'] as List).length > 4)
                            Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: AppText(
                                '+${(hospital['equipment'] as List).length - 4} more',
                                style: TextStyle(
                                  color: _accentCyan,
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
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        boxShadow: _selectedHospital != null
            ? [
                BoxShadow(
                  color: _successGreen.withOpacity(0.5),
                  blurRadius: 20,
                  spreadRadius: 3,
                  offset: const Offset(0, 8),
                ),
              ]
            : [
                BoxShadow(
                  color: Colors.black.withOpacity(0.3),
                  blurRadius: 10,
                  spreadRadius: 2,
                  offset: const Offset(0, 4),
                ),
              ],
      ),
      child: GestureDetector(
        onTap: _selectedHospital != null ? _handleContinue : null,
        child: Container(
          height: 56,
          width: double.infinity,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _selectedHospital != null
                  ? [_successGreen, _successGreen.withOpacity(0.8)]
                  : [Colors.grey[700]!, Colors.grey[800]!],
            ),
            borderRadius: BorderRadius.circular(16),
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
                          _selectedHospital != null
                              ? 'Continue with selected hospital'
                              : 'Select a hospital to continue',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                            letterSpacing: 0.5,
                          ),
                          textAlign: TextAlign.center,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Icon(
                        Icons.arrow_forward,
                        color: _selectedHospital != null
                            ? Colors.white
                            : Colors.white.withOpacity(0.5),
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
      color: isHindiTypography ? Colors.white : Colors.white.withOpacity(0.8),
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
      color: isHindiTypography
          ? const Color(0xFFF2F6FC)
          : Colors.white.withOpacity(0.5),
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
            color: _glassWhite,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder),
          ),
          child: Column(
            children: [
              Icon(
                Icons.search_off,
                color: Colors.white.withOpacity(0.5),
                size: 48,
              ),
              const SizedBox(height: 16),
              AppText(
                'No hospitals found',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.7),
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
                style: TextStyle(
                  color: Colors.white.withOpacity(0.5),
                  fontSize: 14,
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
                    color: _successGreen.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _successGreen.withOpacity(0.3)),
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
    final emergencyTypeLabel = _localizedEmergencyTypeLabel(
      widget.emergencyType,
    );
    return Scaffold(
      resizeToAvoidBottomInset: true,
      backgroundColor: _darkBg,
      body: Stack(
        children: [
          // Fixed Background
          Positioned.fill(
            child: Container(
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
          ),

          // Fixed Continue Button (Bottom)
          Positioned(
            left: 20,
            right: 20,
            bottom: 24,
            child: _buildContinueButton(),
          ),

          // Scrollable Content
          SafeArea(
            child: Column(
              children: [
                // Header
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 24, 20, 16),
                  child: _buildHeader(),
                ),

                // Title Section
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: SlideTransition(
                    position: _slideAnimation,
                    child: FadeTransition(
                      opacity: _fadeAnimation,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          AppText(
                            '$emergencyTypeLabel ${context.isHindi ? 'आपातकाल' : 'EMERGENCY'}',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 28,
                              fontWeight: FontWeight.bold,
                              letterSpacing: 0.5,
                            ),
                          ),
                          const SizedBox(height: 3),
                          AppText(
                            'Select destination hospital',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.7),
                              fontSize: 14,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 15),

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
                          AppText(
                            '${_filteredHospitals.length} hospitals found',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.7),
                              fontSize: 14,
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
                                    fontSize: 14,
                                    height: 1.26,
                                    leading: 0.04,
                                    forceStrutHeight: false,
                                  )
                                : null,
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
        ],
      ),
    );
  }
}
