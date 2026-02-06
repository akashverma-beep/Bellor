import 'dart:async';
import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:http/http.dart' as http;
import 'package:geolocator/geolocator.dart';

// Import services and config
import '../services/auth_api.dart';
import '../config/api_constants.dart';
import '../services/trip_api.dart';
import 'active_trip_screen.dart';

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
  State<HospitalSelectionScreen> createState() => _HospitalSelectionScreenState();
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
  Set<String> _selectedHospitalTypes = {};
  Set<String> _selectedDepartments = {};
  Set<String> _selectedEquipment = {};

  // State variables for backend integration
  List<Map<String, dynamic>> _items = [];
  Map<String, dynamic>? _selectedHospital;
  double? _lat;
  double? _lng;
  bool _loading = false;
  Timer? _debounce;

  // Filter options
  final List<String> _hospitalTypes = ['Ayushman Card', 'Government', 'Private'];
  final List<String> _departments = [
    'General Medicine',
    'Cardiology',
    'Neurology',
    'Orthopedic',
    'Emergency',
    'ICU',
    'Oncology',
    'Surgery'
  ];
  final List<String> _equipment = [
    'CT Scan',
    'MRI',
    'X-Ray',
    'ECG',
    'Ventilator',
    'Dialysis',
    'Cath Lab',
    'ICU'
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
      CurvedAnimation(
        parent: _fadeController,
        curve: Curves.easeOutCubic,
      ),
    );

    _slideAnimation = Tween<Offset>(
      begin: const Offset(0, 0.1),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _slideController,
        curve: Curves.easeOutBack,
      ),
    );

    _filterSlideAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _filterController,
        curve: Curves.easeInOut,
      ),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Setup search listener
    _searchController.addListener(_onSearchChanged);

    // Load nearby hospitals from backend
    _loadNearby();
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _filterController.dispose();
    _searchController.dispose();
    _searchDebounce?.cancel();
    _debounce?.cancel();
    super.dispose();
  }

  Future<void> _loadNearby() async {
    setState(() => _loading = true);

    try {
      // Get location permission
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        setState(() => _loading = false);
        _showSnackBar('Location permission denied', _warningAmber);
        return;
      }

      // Get current position
      final pos = await Geolocator.getCurrentPosition(desiredAccuracy: LocationAccuracy.high);
      _lat = pos.latitude;
      _lng = pos.longitude;

      // Call nearby API
      final uri = Uri.parse("${ApiConstants.baseUrl}/api/places/nearby?lat=$_lat&lng=$_lng&radiusM=15000");
      final headers = await AuthApi.authHeaders();
      headers["Content-Type"] = "application/json";

      final res = await http.get(uri, headers: headers);

Map<String, dynamic> data = {};
try {
  data = jsonDecode(res.body) as Map<String, dynamic>;
} catch (_) {
  setState(() => _loading = false);
  _showSnackBar("Route not found or non-JSON response (${res.statusCode})", _emergencyRed);
  print("❌ Nearby non-JSON: ${res.statusCode} ${res.body}");
  return;
}


      if (res.statusCode < 200 || res.statusCode >= 300 || data["success"] != true) {
        setState(() => _loading = false);
        _showSnackBar(data["message"] ?? "Failed to load hospitals", _emergencyRed);
        return;
      }

      final items = (data["items"] as List).cast<Map<String, dynamic>>();
      
      // Map response to UI format
      final mapped = items.map((item) {
        final distanceKm = (item["distanceKm"] ?? item["distance"] ?? 0).toDouble();
        return {
          "id": item["id"]?.toString() ?? "",
          "name": item["name"] ?? "Unknown Hospital",
          "address": item["address"] ?? item["formatted_address"] ?? "",
          "distance": distanceKm,
          "rating": (item["rating"] ?? 0).toDouble(),
          "hospitalId": item["hospitalId"]?.toString(),
          "placeId": item["placeId"]?.toString(),
          "type": _determineHospitalType(item),
          "hasAyushman": false, // Default
          "departments": <String>[],
          "equipment": <String>[],
          "icon": Icons.local_hospital,
          "color": const Color(0xFF0066CC),
          "rawData": item, // Keep original data for resolving hospital ID
        };
      }).toList();

      setState(() {
        _items = mapped;
        _loading = false;
      });
      
      _filterHospitals();
    } catch (e) {
      setState(() => _loading = false);
      _showSnackBar("Failed to load nearby hospitals", _emergencyRed);
      print("❌ _loadNearby error: $e");
    }
  }

  String _determineHospitalType(Map<String, dynamic> item) {
    final name = (item["name"] as String?)?.toLowerCase() ?? "";
    if (name.contains("government") || name.contains("govt") || name.contains("civil")) {
      return "Government";
    } else if (name.contains("private") || name.contains("clinic")) {
      return "Private";
    }
    return "Unknown";
  }

  void _onSearchChanged() {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      final q = _searchController.text.trim();
      if (q.isEmpty) {
        _loadNearby();
      } else {
        _searchRemote(q);
      }
    });
  }

  Future<void> _searchRemote(String q) async {
    if (_lat == null || _lng == null) return;
    
    setState(() => _loading = true);

    try {
      final uri = Uri.parse("${ApiConstants.baseUrl}/api/places/search?q=${Uri.encodeComponent(q)}&lat=$_lat&lng=$_lng&radiusM=25000");
      final headers = await AuthApi.authHeaders();
      headers["Content-Type"] = "application/json";

      final res = await http.get(uri, headers: headers);
      final data = jsonDecode(res.body) as Map<String, dynamic>;

      if (res.statusCode < 200 || res.statusCode >= 300 || data["success"] != true) {
        setState(() => _loading = false);
        _showSnackBar(data["message"] ?? "Search failed", _emergencyRed);
        return;
      }

      final items = (data["items"] as List).cast<Map<String, dynamic>>();
      
      // Map response to UI format
      final mapped = items.map((item) {
        final distanceKm = (item["distanceKm"] ?? item["distance"] ?? 0).toDouble();
        return {
          "id": item["id"]?.toString() ?? "",
          "name": item["name"] ?? "Unknown Hospital",
          "address": item["address"] ?? item["formatted_address"] ?? "",
          "distance": distanceKm,
          "rating": (item["rating"] ?? 0).toDouble(),
          "hospitalId": item["hospitalId"]?.toString(),
          "placeId": item["placeId"]?.toString(),
          "type": _determineHospitalType(item),
          "hasAyushman": false, // Default
          "departments": <String>[],
          "equipment": <String>[],
          "icon": Icons.local_hospital,
          "color": const Color(0xFF0066CC),
          "rawData": item, // Keep original data for resolving hospital ID
        };
      }).toList();

      setState(() {
        _items = mapped;
        _loading = false;
      });
      
      _filterHospitals();
    } catch (e) {
      setState(() => _loading = false);
      _showSnackBar("Search failed: $e", _emergencyRed);
      print("❌ _searchRemote error: $e");
    }
  }

  Future<void> _continue() async {
    if (_selectedHospital == null) {
      _showSnackBar("Please select a hospital", _warningAmber);
      return;
    }
    if (widget.patientData == null) {
      _showSnackBar("Patient data missing (go back & fill patient details)", _emergencyRed);
      return;
    }
    if (_lat == null || _lng == null) {
      _showSnackBar("Location missing", _emergencyRed);
      return;
    }

    setState(() => _loading = true);

    try {
      // ✅ If already mapped to DB hospitalId use it, else resolve from place
      String? hospitalId = _selectedHospital!["hospitalId"]?.toString();
      if (hospitalId == null || hospitalId.isEmpty) {
        hospitalId = await TripApi.resolveHospitalIdFromPlace(place: _selectedHospital!["rawData"]);
      }

      final patient = widget.patientData!;
      final res = await TripApi.createTrip(
        emergencyLevel: widget.emergencyType, // GREEN
        ambulanceId: widget.selectedAmbulance["id"],
        driverId: widget.selectedDriver["id"],
        selectedHospitalId: hospitalId,
        patient: {
          "name": patient["patientName"],
          "phone": patient["patientPhone"],
          "age": patient["age"],
          "gender": patient["gender"] ?? "",
          "notes": patient["symptoms"] ?? "",
        },
        relativePhone: patient["relativePhone"],
        lat: _lat!,
        lng: _lng!,
      );

      final tripId = res["trip"]["id"].toString();
      setState(() => _loading = false);

      Navigator.pushReplacement(
        context,
        MaterialPageRoute(
          builder: (_) => ActiveTripScreen(
            tripId: tripId,
            emergencyType: widget.emergencyType,
            condition: widget.condition,
            selectedAmbulance: widget.selectedAmbulance,
            selectedDriver: widget.selectedDriver,
            staffName: widget.staffName,
            staffRole: widget.staffRole,
            patientName: patient["patientName"] ?? "",
            relativeMobile: patient["relativePhone"] ?? "",
            patientPhone: patient["patientPhone"] ?? "",
            patientAge: patient["age"] ?? "",
            patientGender: patient["gender"] ?? "",
            patientSymptoms: patient["symptoms"] ?? "",
            selectedHospital: {
              "id": hospitalId,
              "name": _selectedHospital!["name"],
              "address": _selectedHospital!["address"] ?? "",
              "distance": _selectedHospital!["distance"] ?? 0,
              "rating": _selectedHospital!["rating"] ?? 0,
            },
          ),
        ),
      );
    } catch (e) {
      setState(() => _loading = false);
      _showSnackBar("Trip create failed: $e", _emergencyRed);
      print("❌ Trip creation error: $e");
    }
  }

  void _filterHospitals() {
    setState(() {
      final query = _searchController.text.toLowerCase().trim();

      // Apply search filter only (since we don't have detailed filter data from backend)
      _items = _items.where((hospital) {
        final nameMatch = hospital['name'].toLowerCase().contains(query);
        final addressMatch = hospital['address'].toLowerCase().contains(query);
        return query.isEmpty || nameMatch || addressMatch;
      }).toList();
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
      _loadNearby();
    });
  }

  void _selectHospital(Map<String, dynamic> hospital) {
    setState(() {
      _selectedHospital = hospital;
    });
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
              child: const Icon(Icons.error_outline, color: Colors.white, size: 20),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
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
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
        margin: const EdgeInsets.all(16),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        elevation: 10,
      ),
    );
  }

  Widget _buildHeader() {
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
                  widget.condition['icon'],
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
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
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
                              BoxShadow(
                                color: _successGreen,
                                blurRadius: 8,
                              ),
                            ],
                          ),
                        ),
                        Text(
                          'GREEN',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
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
                    hintText: 'Search hospitals...',
                    hintStyle: TextStyle(color: Colors.white.withOpacity(0.5)),
                    prefixIcon: Icon(Icons.search, color: Colors.white.withOpacity(0.7)),
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 14,
                    ),
                  ),
                ),
              ),
              // Filter button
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
                    color: _showFilters ? Colors.white : Colors.white.withOpacity(0.7),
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
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      decoration: BoxDecoration(
                        color: _successGreen.withOpacity(0.2),
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _successGreen.withOpacity(0.3)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            Icons.clear_all,
                            color: _successGreen,
                            size: 18,
                          ),
                          const SizedBox(width: 8),
                          Text(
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
        Text(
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
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: isSelected
                      ? _successGreen.withOpacity(0.3)
                      : _glassWhite,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: isSelected
                        ? _successGreen
                        : _glassBorder,
                    width: isSelected ? 2 : 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (isSelected)
                      Icon(
                        Icons.check,
                        color: _successGreen,
                        size: 14,
                      ),
                    if (isSelected) const SizedBox(width: 4),
                    Text(
                      option,
                      style: TextStyle(
                        color: isSelected ? Colors.white : Colors.white.withOpacity(0.8),
                        fontSize: 12,
                        fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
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
                    : [
                  _cardBg,
                  _cardBg.withOpacity(0.7),
                ],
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
                // Selection overlay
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
                          BoxShadow(
                            color: cardColor,
                            blurRadius: 10,
                          ),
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
                                colors: [
                                  cardColor,
                                  cardColor.withOpacity(0.7),
                                ],
                              ),
                            ),
                            child: Icon(
                              icon,
                              color: Colors.white,
                              size: 24,
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  hospital['name'],
                                  style: TextStyle(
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
                                        constraints: BoxConstraints(
                                          maxWidth: 65,
                                        ),
                                        padding: const EdgeInsets.symmetric(
                                          horizontal: 5,
                                          vertical: 2,
                                        ),
                                        margin: const EdgeInsets.only(right: 4),
                                        decoration: BoxDecoration(
                                          color: _successGreen.withOpacity(0.2),
                                          borderRadius: BorderRadius.circular(4),
                                          border: Border.all(
                                            color: _successGreen.withOpacity(0.3),
                                          ),
                                        ),
                                        child: Text(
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
                                      constraints: BoxConstraints(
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
                                      child: Text(
                                        hospital['type'],
                                        style: TextStyle(
                                          color: Colors.white.withOpacity(0.8),
                                          fontSize: 9,
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        maxLines: 1,
                                      ),
                                    ),

                                    // Spacer ko hata ke Expanded use karo
                                    Expanded(
                                      child: Container(),
                                    ),

                                    // Rating
                                    Container(
                                      constraints: BoxConstraints(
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
                                          Text(
                                            hospital['rating'].toStringAsFixed(1),
                                            style: TextStyle(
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
                            child: Text(
                              hospital['address'],
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.8),
                                fontSize: 13,
                              ),
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: _primaryBlue.withOpacity(0.2),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(color: _primaryBlue.withOpacity(0.3)),
                            ),
                            child: Row(
                              children: [
                                Icon(
                                  Icons.directions_car,
                                  color: _primaryBlue,
                                  size: 12,
                                ),
                                const SizedBox(width: 4),
                                Text(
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

                      // Show if this is a registered hospital
                      if (hospital['hospitalId'] != null && hospital['hospitalId'].isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 16),
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                            decoration: BoxDecoration(
                              color: _successGreen.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(8),
                              border: Border.all(color: _successGreen.withOpacity(0.2)),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.verified,
                                  color: _successGreen,
                                  size: 14,
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  'Registered Hospital',
                                  style: TextStyle(
                                    color: _successGreen,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ],
                            ),
                          ),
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
      margin: const EdgeInsets.only(top: 8, bottom: 0),
      child: GestureDetector(
        onTap: _continue,
        child: Container(
          height: 56,
          width: double.infinity,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _selectedHospital != null && !_loading
                  ? [_successGreen, _successGreen.withOpacity(0.8)]
                  : [Colors.grey[700]!, Colors.grey[800]!],
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: _selectedHospital != null && !_loading
                ? [
              BoxShadow(
                color: _successGreen.withOpacity(0.5),
                blurRadius: 20,
                spreadRadius: 3,
                offset: const Offset(0, 8),
              ),
            ]
                : null,
          ),
          child: Center(
            child: _loading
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
                  child: Text(
                    "CONTINUE TO ACTIVE TRIP",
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
                      const SizedBox(height: 32),

                      // Title
                      SlideTransition(
                        position: _slideAnimation,
                        child: FadeTransition(
                          opacity: _fadeAnimation,
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'GREEN Emergency',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 28,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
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
                      const SizedBox(height: 32),

                      // Search bar
                      _buildSearchBar(),
                      const SizedBox(height: 16),

                      // Filters panel
                      _buildFiltersPanel(),
                      const SizedBox(height: 24),

                      // Results count and loading indicator
                      SlideTransition(
                        position: _slideAnimation,
                        child: FadeTransition(
                          opacity: _fadeAnimation,
                          child: Row(
                            children: [
                              Text(
                                '${_items.length} hospitals found',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.7),
                                  fontSize: 14,
                                ),
                              ),
                              if (_loading)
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
                      const SizedBox(height: 16),

                      // Hospitals list
                      ..._items.map(_buildHospitalCard).toList(),

                      // No results message
                      if (_items.isEmpty && !_loading)
                        SlideTransition(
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
                                  Text(
                                    'No hospitals found',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.7),
                                      fontSize: 16,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    'Try changing your search or filters',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.5),
                                      fontSize: 14,
                                    ),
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
                                        border: Border.all(
                                          color: _successGreen.withOpacity(0.3),
                                        ),
                                      ),
                                      child: Text(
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
                        ),

                      // Loading indicator when loading
                      if (_loading && _items.isEmpty)
                        Container(
                          padding: const EdgeInsets.all(40),
                          child: Column(
                            children: [
                              SizedBox(
                                width: 40,
                                height: 40,
                                child: CircularProgressIndicator(
                                  strokeWidth: 3,
                                  color: _successGreen,
                                ),
                              ),
                              const SizedBox(height: 16),
                              Text(
                                'Loading hospitals...',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.7),
                                  fontSize: 16,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),

                      // Continue button
                      SizedBox(height: _items.isEmpty ? 24 : 16),
                      _buildContinueButton(),
                      const SizedBox(height: 8),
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