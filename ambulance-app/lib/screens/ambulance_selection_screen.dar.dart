import 'dart:async';
import 'package:flutter/material.dart';
import '../services/ambulance_api.dart';
import '../services/driver_api.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AmbulanceSelectionScreen extends StatefulWidget {
  final String staffName;
  final String staffRole;

  const AmbulanceSelectionScreen({
    super.key,
    required this.staffName,
    required this.staffRole,
  });

  @override
  State<AmbulanceSelectionScreen> createState() => _AmbulanceSelectionScreenState();
}

class _AmbulanceSelectionScreenState extends State<AmbulanceSelectionScreen>
    with TickerProviderStateMixin {
  // Animation Controllers
  late AnimationController _fadeController;
  late AnimationController _slideController;

  // Animations
  late Animation<double> _fadeInAnimation;
  late Animation<Offset> _slideUpAnimation;

  // Selected values
  Map<String, dynamic>? _selectedAmbulance;
  Map<String, dynamic>? _selectedDriver;

  // Search controllers
  final TextEditingController _ambulanceSearchController = TextEditingController();
  final TextEditingController _driverSearchController = TextEditingController();

  // Debounce timers
  Timer? _ambulanceSearchDebounce;
  Timer? _driverSearchDebounce;
  static const Duration _searchDebounceDuration = Duration(milliseconds: 250);

  // Dropdown states
  bool _isAmbulanceDropdownOpen = false;
  bool _isDriverDropdownOpen = false;

  // Full + Filtered lists
  List<Map<String, dynamic>> _allAmbulances = [];
  List<Map<String, dynamic>> _filteredAmbulances = [];
  List<Map<String, dynamic>> _allDrivers = [];
  List<Map<String, dynamic>> _filteredDrivers = [];

  bool _isHovering = false;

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

  // Sample Data
  final List<Map<String, dynamic>> _ambulances = [
    {
      'id': '1',
      'number': 'DL-01-AB-1234',
      'type': 'Advanced Life Support',
      'status': 'Available',
      'icon': Icons.medical_services,
    },
    {
      'id': '2',
      'number': 'DL-01-AB-5678',
      'type': 'Basic Life Support',
      'status': 'Available',
      'icon': Icons.local_hospital,
    },
    {
      'id': '3',
      'number': 'DL-01-AB-9012',
      'type': 'Advanced Life Support',
      'status': 'On Duty',
      'icon': Icons.medical_services,
    },
    {
      'id': '4',
      'number': 'DL-01-AB-3456',
      'type': 'Mobile ICU',
      'status': 'Available',
      'icon': Icons.airline_seat_flat,
    },
    {
      'id': '5',
      'number': 'DL-01-AB-7890',
      'type': 'Basic Life Support',
      'status': 'Maintenance',
      'icon': Icons.local_hospital,
    },
  ];

  final List<Map<String, dynamic>> _drivers = [
    {
      'id': '1',
      'name': 'Rajesh Kumar',
      'status': 'Available',
      'phone': '+91 9876543210',
    },
    {
      'id': '2',
      'name': 'Amit Singh',
      'status': 'Available',
      'phone': '+91 9876543211',
    },
    {
      'id': '3',
      'name': 'Suresh Sharma',
      'status': 'On Break',
      'phone': '+91 9876543212',
    },
    {
      'id': '4',
      'name': 'Vikram Patel',
      'status': 'Available',
      'phone': '+91 9876543213',
    },
    {
      'id': '5',
      'name': 'Rahul Verma',
      'status': 'Available',
      'phone': '+91 9876543214',
    },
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

    // Define animations
    _fadeInAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _fadeController,
        curve: Curves.easeOutCubic,
      ),
    );

    _slideUpAnimation = Tween<Offset>(
      begin: const Offset(0, 0.1),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _slideController,
        curve: Curves.easeOutBack,
      ),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _ambulanceSearchController.dispose();
    _driverSearchController.dispose();
    _ambulanceSearchDebounce?.cancel();
    _driverSearchDebounce?.cancel();
    super.dispose();
  }

  void _handleContinue() {
    if (_selectedAmbulance == null || _selectedDriver == null) {
      _showSnackBar('Please select both ambulance and driver', _warningAmber);
      return;
    }

    // Navigate to next screen or perform action
    _showSuccessDialog();
  }

  void _showSuccessDialog() {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (context) {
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
                  Color.fromRGBO(0, 204, 136, 0.9),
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
                const Text(
                  'ASSIGNMENT CONFIRMED',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.bold,
                    letterSpacing: 1.2,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 12),
                const Text(
                  'Ambulance and driver assigned successfully',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w500,
                    height: 1.5,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 32),
                Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: () => Navigator.pop(context),
                    borderRadius: BorderRadius.circular(16),
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 24,
                        vertical: 16,
                      ),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            Colors.white.withOpacity(0.9),
                            Colors.white.withOpacity(0.7),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: const Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Flexible(
                            child: Text(
                              'PROCEED TO DASHBOARD',
                              style: TextStyle(
                                color: Color(0xFF00CC88),
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                              ),
                              textAlign: TextAlign.center,
                            ),
                          ),
                          SizedBox(width: 8),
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
    const Map<String, IconData> _iconMap = {
      'local_hospital': Icons.local_hospital,
      'ambulance': Icons.local_hospital,
      'directions_car': Icons.directions_car,
      'local_shipping': Icons.local_shipping,
      'medical_services': Icons.medical_services,
    };
    return _iconMap[name] ?? Icons.local_hospital;
  }

  // Debounced handlers
  void _onAmbulanceSearchChanged(String query) {
    _ambulanceSearchDebounce?.cancel();
    _ambulanceSearchDebounce = Timer(_searchDebounceDuration, () {
      _filterAmbulances(query);
    });
  }

  void _onDriverSearchChanged(String query) {
    _driverSearchDebounce?.cancel();
    _driverSearchDebounce = Timer(_searchDebounceDuration, () {
      _filterDrivers(query);
    });
  }

  Widget _buildHeader() {
    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                _primaryBlue.withOpacity(0.2),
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
                      _primaryBlue.withOpacity(0.8),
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
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _emergencyRed.withOpacity(0.2),
                  border: Border.all(color: _emergencyRed, width: 1),
                ),
                child: const Icon(
                  Icons.emergency,
                  color: Colors.white,
                  size: 20,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSectionTitle(String title, String subtitle) {
    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              title,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 24,
                fontWeight: FontWeight.bold,
                letterSpacing: 0.5,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              subtitle,
              style: TextStyle(
                color: Colors.white.withOpacity(0.7),
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildAmbulanceDropdown() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _glassWhite,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Ambulance Vehicle',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (_selectedAmbulance != null)
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _selectedAmbulance!['vehicle_number'] ?? _selectedAmbulance!['number'] ?? 'Unknown',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _selectedAmbulance!['type'] ?? '',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.8),
                              fontSize: 14,
                            ),
                          ),
                        ],
                      )
                    else
                      Text(
                        'Select an ambulance',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontSize: 14,
                        ),
                      ),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(
                  _isAmbulanceDropdownOpen
                      ? Icons.keyboard_arrow_up
                      : Icons.keyboard_arrow_down,
                  color: Colors.white,
                  size: 24,
                ),
                onPressed: () {
                  setState(() {
                    _isAmbulanceDropdownOpen = !_isAmbulanceDropdownOpen;
                    if (_isAmbulanceDropdownOpen) {
                      _isDriverDropdownOpen = false;
                    }
                  });
                },
              ),
            ],
          ),
        ),

        // Dropdown content
        if (_isAmbulanceDropdownOpen)
          Container(
            margin: const EdgeInsets.only(top: 8),
            decoration: BoxDecoration(
              color: _cardBg,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(context).size.height * 0.4,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Search bar
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: TextField(
                    controller: _ambulanceSearchController,
                    onChanged: _onAmbulanceSearchChanged,
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      hintText: 'Search ambulance...',
                      hintStyle: TextStyle(color: Colors.white.withOpacity(0.6)),
                      prefixIcon: Icon(Icons.search, color: Colors.white.withOpacity(0.8)),
                      filled: true,
                      fillColor: _glassWhite,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 12,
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
                      child: Text(
                        'No ambulances found',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                        ),
                      ),
                    ),
                  )
                      : ListView.builder(
                    shrinkWrap: true,
                    itemCount: _filteredAmbulances.length,
                    itemBuilder: (context, index) {
                      final ambulance = _filteredAmbulances[index];
                      bool isSelected = _selectedAmbulance?['id'] == ambulance['id'];

                      return InkWell(
                        onTap: () {
                          setState(() {
                            _selectedAmbulance = ambulance;
                            _isAmbulanceDropdownOpen = false;
                            _ambulanceSearchController.clear();
                            _filterAmbulances('');
                          });
                        },
                        child: Container(
                          margin: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 4,
                          ),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? _primaryBlue.withOpacity(0.3)
                                : _glassWhite,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: isSelected ? _accentCyan : _glassBorder,
                              width: isSelected ? 2 : 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: isSelected
                                        ? [_primaryBlue, _secondaryBlue]
                                        : [
                                      Colors.white.withOpacity(0.1),
                                      Colors.white.withOpacity(0.05),
                                    ],
                                  ),
                                ),
                                child: Icon(
                                  _iconFromName(ambulance['icon_name'] ?? ambulance['icon']),
                                  color: isSelected
                                      ? Colors.white
                                      : Colors.white.withOpacity(0.7),
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      ambulance['vehicle_number'] ?? ambulance['number'] ?? '',
                                      style: TextStyle(
                                        color: isSelected
                                            ? Colors.white
                                            : Colors.white.withOpacity(0.9),
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      ambulance['type'],
                                      style: TextStyle(
                                        color: isSelected
                                            ? Colors.white.withOpacity(0.8)
                                            : Colors.white.withOpacity(0.6),
                                        fontSize: 12,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: ambulance['status'] == 'Available'
                                            ? _successGreen.withOpacity(0.2)
                                            : _warningAmber.withOpacity(0.2),
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: ambulance['status'] == 'Available'
                                              ? _successGreen.withOpacity(0.3)
                                              : _warningAmber.withOpacity(0.3),
                                        ),
                                      ),
                                      child: Text(
                                        ambulance['status'] ?? 'Unknown',
                                        style: TextStyle(
                                          color: ambulance['status'] == 'Available'
                                              ? _successGreen
                                              : _warningAmber,
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              if (isSelected)
                                Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: _accentCyan,
                                  ),
                                  child: const Icon(
                                    Icons.check,
                                    color: Colors.white,
                                    size: 14,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildDriverDropdown() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _glassWhite,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'Driver',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    if (_selectedDriver != null)
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _selectedDriver!['name'],
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _selectedDriver!['phone'],
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.8),
                              fontSize: 14,
                            ),
                          ),
                        ],
                      )
                    else
                      Text(
                        'Select a driver',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontSize: 14,
                        ),
                      ),
                  ],
                ),
              ),
              IconButton(
                icon: Icon(
                  _isDriverDropdownOpen
                      ? Icons.keyboard_arrow_up
                      : Icons.keyboard_arrow_down,
                  color: Colors.white,
                  size: 24,
                ),
                onPressed: () {
                  setState(() {
                    _isDriverDropdownOpen = !_isDriverDropdownOpen;
                    if (_isDriverDropdownOpen) {
                      _isAmbulanceDropdownOpen = false;
                    }
                  });
                },
              ),
            ],
          ),
        ),

        // Dropdown content
        if (_isDriverDropdownOpen)
          Container(
            margin: const EdgeInsets.only(top: 8),
            decoration: BoxDecoration(
              color: _cardBg,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            constraints: BoxConstraints(
              maxHeight: MediaQuery.of(context).size.height * 0.4,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Search bar
                Padding(
                  padding: const EdgeInsets.all(12),
                  child: TextField(
                    controller: _driverSearchController,
                    onChanged: _onDriverSearchChanged,
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(
                      hintText: 'Search driver...',
                      hintStyle: TextStyle(color: Colors.white.withOpacity(0.6)),
                      prefixIcon: Icon(Icons.search, color: Colors.white.withOpacity(0.8)),
                      filled: true,
                      fillColor: _glassWhite,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(12),
                        borderSide: BorderSide.none,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 12,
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
                      child: Text(
                        'No drivers found',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                        ),
                      ),
                    ),
                  )
                      : ListView.builder(
                    shrinkWrap: true,
                    itemCount: _filteredDrivers.length,
                    itemBuilder: (context, index) {
                      final driver = _filteredDrivers[index];
                      bool isSelected = _selectedDriver?['id'] == driver['id'];

                      return InkWell(
                        onTap: () {
                          setState(() {
                            _selectedDriver = driver;
                            _isDriverDropdownOpen = false;
                            _driverSearchController.clear();
                            _filterDrivers('');
                          });
                        },
                        child: Container(
                          margin: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 4,
                          ),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: isSelected
                                ? _primaryBlue.withOpacity(0.3)
                                : _glassWhite,
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: isSelected ? _accentCyan : _glassBorder,
                              width: isSelected ? 2 : 1,
                            ),
                          ),
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  gradient: LinearGradient(
                                    colors: isSelected
                                        ? [_primaryBlue, _secondaryBlue]
                                        : [
                                      Colors.white.withOpacity(0.1),
                                      Colors.white.withOpacity(0.05),
                                    ],
                                  ),
                                ),
                                child: Icon(
                                  Icons.person,
                                  color: isSelected
                                      ? Colors.white
                                      : Colors.white.withOpacity(0.7),
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text(
                                      driver['name'],
                                      style: TextStyle(
                                        color: isSelected
                                            ? Colors.white
                                            : Colors.white.withOpacity(0.9),
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      driver['phone'],
                                      style: TextStyle(
                                        color: isSelected
                                            ? Colors.white.withOpacity(0.8)
                                            : Colors.white.withOpacity(0.6),
                                        fontSize: 12,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Container(
                                      padding: const EdgeInsets.symmetric(
                                        horizontal: 6,
                                        vertical: 2,
                                      ),
                                      decoration: BoxDecoration(
                                        color: driver['status'] == 'Available'
                                            ? _successGreen.withOpacity(0.2)
                                            : _warningAmber.withOpacity(0.2),
                                        borderRadius: BorderRadius.circular(6),
                                        border: Border.all(
                                          color: driver['status'] == 'Available'
                                              ? _successGreen.withOpacity(0.3)
                                              : _warningAmber.withOpacity(0.3),
                                        ),
                                      ),
                                      child: Text(
                                        driver['status'],
                                        style: TextStyle(
                                          color: driver['status'] == 'Available'
                                              ? _successGreen
                                              : _warningAmber,
                                          fontSize: 10,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              if (isSelected)
                                Container(
                                  padding: const EdgeInsets.all(4),
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    color: _accentCyan,
                                  ),
                                  child: const Icon(
                                    Icons.check,
                                    color: Colors.white,
                                    size: 14,
                                  ),
                                ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _buildContinueButton() {
    bool isEnabled = _selectedAmbulance != null && _selectedDriver != null;

    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: MouseRegion(
          onEnter: (_) => setState(() {
            _isHovering = true;
          }),
          onExit: (_) => setState(() {
            _isHovering = false;
          }),
          child: GestureDetector(
            onTap: isEnabled ? _handleContinue : null,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              height: 56,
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
                  colors: [Colors.grey[700]!, Colors.grey[800]!],
                ),
                borderRadius: BorderRadius.circular(16),
                boxShadow: isEnabled
                    ? [
                  BoxShadow(
                    color: _primaryBlue.withOpacity(_isHovering ? 0.6 : 0.4),
                    blurRadius: _isHovering ? 20 : 10,
                    offset: Offset(0, _isHovering ? 8 : 4),
                  ),
                ]
                    : null,
              ),
              child: Material(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(16),
                child: InkWell(
                  onTap: isEnabled ? _handleContinue : null,
                  borderRadius: BorderRadius.circular(16),
                  child: Center(
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const SizedBox(width: 12),
                        Flexible(
                          child: Text(
                            "CONTINUE",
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

          // Main content - WITH SINGLE CHILD SCROLL VIEW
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
                      // Header with staff info
                      _buildHeader(),
                      const SizedBox(height: 32),

                      // Title Section
                      _buildSectionTitle(
                        "Select Ambulance",
                        "Choose vehicle and driver for this trip",
                      ),
                      const SizedBox(height: 32),

                      // Ambulance Vehicle Dropdown
                      _buildAmbulanceDropdown(),
                      const SizedBox(height: 24),

                      // Driver Dropdown
                      _buildDriverDropdown(),
                      const SizedBox(height: 40),

                      // Continue Button
                      _buildContinueButton(),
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