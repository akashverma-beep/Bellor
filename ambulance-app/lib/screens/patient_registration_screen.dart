import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:geolocator/geolocator.dart';
import '../services/trip_api.dart';



import 'active_trip_screen.dart';

// Import these screens


class PatientRegistrationScreen extends StatefulWidget {
  final Map<String, dynamic>? patientData;
  final String emergencyType;
  final Map<String, dynamic> condition;
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;
  final bool isRedEmergency;
  final Map<String, dynamic>? selectedHospital; // For GREEN emergency

  const PatientRegistrationScreen({
    super.key,
    required this.emergencyType,
    required this.condition,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
    this.isRedEmergency = false,
    this.selectedHospital,
    this.patientData,
  });

  @override
  State<PatientRegistrationScreen> createState() => _PatientRegistrationScreenState();
}

class _PatientRegistrationScreenState extends State<PatientRegistrationScreen>
    with TickerProviderStateMixin {
  late AnimationController _fadeController;
  late AnimationController _slideController;
  late AnimationController _pulseController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _pulseAnimation;
  late Animation<double> _formSlideAnimation;

  // Form controllers
  final TextEditingController _patientNameController = TextEditingController();
  final TextEditingController _relativeMobileController = TextEditingController();
  final TextEditingController _patientPhoneController = TextEditingController();
  final TextEditingController _ageController = TextEditingController();
  final TextEditingController _symptomsController = TextEditingController();

  // Form validation
  final _formKey = GlobalKey<FormState>();
  String? _selectedGender;
  bool _isLoading = false;
  bool _isFormValid = false;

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

  // Genders
  final List<String> _genders = ['Male', 'Female', 'Other'];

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

    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 2000),
      vsync: this,
    )..repeat(reverse: true);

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

    _pulseAnimation = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.02), weight: 50),
      TweenSequenceItem(tween: Tween(begin: 1.02, end: 1.0), weight: 50),
    ]).animate(
      CurvedAnimation(
        parent: _pulseController,
        curve: Curves.easeInOut,
      ),
    );

    _formSlideAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _slideController,
        curve: const Interval(0.2, 1.0, curve: Curves.easeOut),
      ),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Listen to form changes
    _patientNameController.addListener(_validateForm);
    _relativeMobileController.addListener(_validateForm);
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _pulseController.dispose();
    _patientNameController.dispose();
    _relativeMobileController.dispose();
    _patientPhoneController.dispose();
    _ageController.dispose();
    _symptomsController.dispose();
    super.dispose();
  }

  void _validateForm() {
    final isValid = _patientNameController.text.isNotEmpty &&
        _relativeMobileController.text.isNotEmpty &&
        _relativeMobileController.text.length >= 10;

    if (_isFormValid != isValid) {
      setState(() {
        _isFormValid = isValid;
      });
    }
  }

  Color get _primaryColor {
    return widget.emergencyType == 'RED' ? _emergencyRed : _successGreen;
  }

  Future<void> _handleRegistration() async {
    if (!_isFormValid) {
      _showSnackBar('Please fill all required fields', _warningAmber);
      return;
    }

    setState(() {
      _isLoading = true;
    });

    // Save patient data to shared preferences
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('patient_name', _patientNameController.text);
    await prefs.setString('relative_mobile', _relativeMobileController.text);
    await prefs.setString('patient_phone', _patientPhoneController.text);
    await prefs.setString('patient_age', _ageController.text);
    await prefs.setString('patient_gender', _selectedGender ?? '');
    await prefs.setString('patient_symptoms', _symptomsController.text);

    try {
      // Ensure location permission
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
        setState(() => _isLoading = false);
        _showSnackBar('Location permission denied. Please enable location access in settings.', _warningAmber);
        return;
      }

      // ✅ 1) Get current GPS (use geolocator)
      final pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );

  // ✅ 2) Call backend: create trip
  final res = await TripApi.createTrip(
    emergencyLevel: widget.emergencyType, // RED or GREEN
    ambulanceId: widget.selectedAmbulance['id'],
    driverId: widget.selectedDriver['id'],
    selectedHospitalId: (widget.emergencyType == "GREEN")
    ? (widget.selectedHospital?['id']?.toString())
    : null,
    patient: {
      "name": _patientNameController.text.trim(),
      "phone": _patientPhoneController.text.trim(),
      "age": _ageController.text.trim(),
      "gender": _selectedGender ?? "",
      "notes": _symptomsController.text.trim(),
    },
    relativePhone: _relativeMobileController.text.trim(),
    lat: pos.latitude,
    lng: pos.longitude,
  );

  // Validate response
  if (res["trip"] == null || res["trip"]["id"] == null) {
    setState(() => _isLoading = false);
    _showSnackBar('Trip creation failed: invalid server response', _warningAmber);
    return;
  }

  final tripId = res["trip"]["id"].toString();
  final hospital = res["trip"]["hospital"] as Map<String, dynamic>?;

  setState(() => _isLoading = false);

  // ✅ 3) Navigate ActiveTrip with tripId + selectedHospital = hospital(from backend)
  _navigateToActiveTrip(tripId, hospital);
  } catch (e) {
  setState(() => _isLoading = false);
  _showSnackBar("Trip create failed: $e", _warningAmber);
}

  }

  void _navigateToActiveTrip(String tripId, Map<String, dynamic>? hospitalFromApi) {
    Navigator.push(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 1000),
        pageBuilder: (context, animation, secondaryAnimation) {
          return FadeTransition(
            opacity: animation,
            child: ActiveTripScreen(
              tripId: tripId,
              emergencyType: widget.emergencyType,
              condition: widget.condition,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
              patientName: _patientNameController.text,
              relativeMobile: _relativeMobileController.text,
              patientPhone: _patientPhoneController.text,
              patientAge: _ageController.text,
              patientGender: _selectedGender ?? '',
              patientSymptoms: _symptomsController.text,
              selectedHospital: widget.emergencyType == "RED" ? hospitalFromApi : widget.selectedHospital,            ),
          );
        },
      ),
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
                _primaryColor.withOpacity(0.2),
                _accentCyan.withOpacity(0.1),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
                            _primaryColor.withOpacity(0.8),
                            _secondaryBlue.withOpacity(0.6),
                          ],
                        ),
                      ),
                      child: Icon(
                        widget.emergencyType == 'RED' ? Icons.emergency : Icons.medical_services,
                        color: Colors.white,
                        size: 24,
                      ),
                    ),
                  );
                },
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
                                color: _primaryColor,
                                blurRadius: 8,
                              ),
                            ],
                          ),
                        ),
                        Text(
                          widget.emergencyType,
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

  Widget _buildEmergencyInfo() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                _primaryColor.withOpacity(0.15),
                _primaryColor.withOpacity(0.05),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: _primaryColor.withOpacity(0.3),
              width: 1,
            ),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Condition info
              Row(
                children: [
                  Icon(
                    widget.condition['icon'],
                    color: _primaryColor,
                    size: 24,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${widget.emergencyType} - ${widget.condition['name']}',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 18,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          widget.emergencyType == 'RED'
                              ? 'Critical Emergency - Immediate Action Required'
                              : 'Normal Emergency',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.8),
                            fontSize: 14,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),

              // Hospital info for RED emergency
              if (widget.isRedEmergency && widget.emergencyType == 'RED')
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Divider(color: Colors.white24, height: 20),
                    Row(
                      children: [
                        const Icon(
                          Icons.local_hospital,
                          color: Colors.white,
                          size: 20,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Nearest Emergency Hospital',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Due to critical emergency, routing to nearest equipped hospital automatically.',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 14,
                      ),
                    ),
                  ],
                ),

              // Hospital info for GREEN emergency
              if (!widget.isRedEmergency && widget.selectedHospital != null)
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Divider(color: Colors.white24, height: 20),
                    Row(
                      children: [
                        const Icon(
                          Icons.location_on,
                          color: Colors.white,
                          size: 20,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            'Destination Hospital',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(
                      widget.selectedHospital!['name'] ?? 'Selected Hospital',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 14,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      widget.selectedHospital!['address'] ?? 'Hospital Address',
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

  Widget _buildFormField({
    required String label,
    required TextEditingController controller,
    required bool isRequired,
    TextInputType keyboardType = TextInputType.text,
    String? hintText,
    IconData? prefixIcon,
    int maxLines = 1,
    bool enabled = true,
  }) {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _formSlideAnimation,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(
                  label,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                if (isRequired)
                  Text(
                    ' *',
                    style: TextStyle(
                      color: _emergencyRed,
                      fontSize: 14,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            Container(
              decoration: BoxDecoration(
                color: _glassWhite,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _glassBorder, width: 1),
              ),
              child: TextFormField(
                controller: controller,
                keyboardType: keyboardType,
                maxLines: maxLines,
                enabled: enabled,
                style: const TextStyle(color: Colors.white),
                decoration: InputDecoration(
                  hintText: hintText,
                  hintStyle: TextStyle(color: Colors.white.withOpacity(0.5)),
                  prefixIcon: prefixIcon != null
                      ? Icon(prefixIcon, color: Colors.white.withOpacity(0.7))
                      : null,
                  border: InputBorder.none,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 14,
                  ),
                ),
                onChanged: (_) => _validateForm(),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildGenderSelector() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _formSlideAnimation,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Gender',
              style: TextStyle(
                color: Colors.white,
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 8),
            Container(
              height: 50,
              decoration: BoxDecoration(
                color: _glassWhite,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _glassBorder, width: 1),
              ),
              child: Row(
                children: _genders.map((gender) {
                  bool isSelected = _selectedGender == gender;
                  return Expanded(
                    child: GestureDetector(
                      onTap: () {
                        setState(() {
                          _selectedGender = gender;
                        });
                      },
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 300),
                        decoration: BoxDecoration(
                          color: isSelected
                              ? _primaryColor.withOpacity(0.3)
                              : Colors.transparent,
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                            color: isSelected ? _primaryColor : Colors.transparent,
                            width: 2,
                          ),
                        ),
                        child: Center(
                          child: Text(
                            gender,
                            style: TextStyle(
                              color: isSelected ? Colors.white : Colors.white.withOpacity(0.7),
                              fontSize: 14,
                              fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                            ),
                          ),
                        ),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRegisterButton() {
    return AnimatedBuilder(
      animation: _slideController,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(0, (1 - _formSlideAnimation.value) * 50),
          child: Opacity(
            opacity: _formSlideAnimation.value,
            child: Stack(
              children: [
                // Button background
                MouseRegion(
                  cursor: SystemMouseCursors.click,
                  child: GestureDetector(
                    onTap: _isLoading ? null : _handleRegistration,
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      height: 56,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                          colors: _isFormValid
                              ? [
                            _primaryColor,
                            _primaryColor.withOpacity(0.8),
                          ]
                              : [
                            Colors.grey[700]!,
                            Colors.grey[800]!,
                          ],
                        ),
                        borderRadius: BorderRadius.circular(16),
                        boxShadow: _isFormValid
                            ? [
                          BoxShadow(
                            color: _primaryColor.withOpacity(0.5),
                            blurRadius: 20,
                            spreadRadius: 3,
                            offset: const Offset(0, 8),
                          ),
                        ]
                            : null,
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
                              child: Text(
                                "REGISTER & START TRIP",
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
                            AnimatedBuilder(
                              animation: _pulseController,
                              builder: (context, child) {
                                return Transform.scale(
                                  scale: _isFormValid ? _pulseAnimation.value : 1.0,
                                  child: const Icon(
                                    Icons.arrow_forward,
                                    color: Colors.white,
                                    size: 20,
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

                // Loading overlay
                if (_isLoading)
                  Positioned.fill(
                    child: Container(
                      decoration: BoxDecoration(
                        borderRadius: BorderRadius.circular(16),
                        color: Colors.black.withOpacity(0.3),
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

          // Animated emergency lights for RED
          if (widget.emergencyType == 'RED')
            Positioned(
              top: -100,
              right: -100,
              child: AnimatedBuilder(
                animation: _pulseController,
                builder: (context, child) {
                  return Transform.rotate(
                    angle: _pulseController.value * 2 * pi,
                    child: Container(
                      width: 300,
                      height: 300,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: RadialGradient(
                          colors: [
                            _emergencyRed.withOpacity(_pulseController.value * 0.15),
                            _emergencyRed.withOpacity(0),
                          ],
                          stops: const [0.1, 1.0],
                        ),
                      ),
                    ),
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
                  child: Form(
                    key: _formKey,
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        // Header
                        _buildHeader(),
                        const SizedBox(height: 32),

                        // Emergency Info
                        _buildEmergencyInfo(),
                        const SizedBox(height: 32),

                        // Title
                        SlideTransition(
                          position: _slideAnimation,
                          child: FadeTransition(
                            opacity: _fadeAnimation,
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text(
                                  'Patient Registration',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 28,
                                    fontWeight: FontWeight.bold,
                                    letterSpacing: 0.5,
                                  ),
                                ),
                                const SizedBox(height: 8),
                                Text(
                                  'Enter patient and contact details',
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

                        // Required Fields Section
                        SlideTransition(
                          position: _slideAnimation,
                          child: FadeTransition(
                            opacity: _fadeAnimation,
                            child: Row(
                              children: [
                                Container(
                                  width: 4,
                                  height: 20,
                                  decoration: BoxDecoration(
                                    color: _emergencyRed,
                                    borderRadius: BorderRadius.circular(2),
                                  ),
                                ),
                                const SizedBox(width: 8),
                                const Text(
                                  'Required Fields',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontSize: 16,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text(
                                  ' *',
                                  style: TextStyle(
                                    color: _emergencyRed,
                                    fontSize: 16,
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 20),

                        // Patient Name
                        _buildFormField(
                          label: 'Patient Name',
                          controller: _patientNameController,
                          isRequired: true,
                          hintText: 'Enter patient name',
                          prefixIcon: Icons.person,
                        ),
                        const SizedBox(height: 20),

                        // Relative Mobile
                        _buildFormField(
                          label: 'Patient Relative Mobile',
                          controller: _relativeMobileController,
                          isRequired: true,
                          keyboardType: TextInputType.phone,
                          hintText: '+91 9109672075',
                          prefixIcon: Icons.phone,
                        ),
                        const SizedBox(height: 8),
                        SlideTransition(
                          position: _slideAnimation,
                          child: FadeTransition(
                            opacity: _formSlideAnimation,
                            child: Text(
                              'Tracking link will be sent to this number',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.6),
                                fontSize: 12,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 32),

                        // Optional Information Section
                        SlideTransition(
                          position: _slideAnimation,
                          child: FadeTransition(
                            opacity: _fadeAnimation,
                            child: const Text(
                              'Optional Information',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(height: 20),

                        // Patient Phone
                        _buildFormField(
                          label: 'Patient Phone (Optional)',
                          controller: _patientPhoneController,
                          isRequired: false,
                          keyboardType: TextInputType.phone,
                          hintText: '+91 9876543210',
                          prefixIcon: Icons.phone_iphone,
                        ),
                        const SizedBox(height: 20),

                        // Age
                        _buildFormField(
                          label: 'Age',
                          controller: _ageController,
                          isRequired: false,
                          keyboardType: TextInputType.number,
                          hintText: 'e.g. 45',
                          prefixIcon: Icons.cake,
                        ),
                        const SizedBox(height: 20),

                        // Gender Selector
                        _buildGenderSelector(),
                        const SizedBox(height: 20),

                        // Symptoms/Notes
                        _buildFormField(
                          label: 'Symptoms / Notes',
                          controller: _symptomsController,
                          isRequired: false,
                          keyboardType: TextInputType.multiline,
                          hintText: 'Common cold, fever, etc.',
                          prefixIcon: Icons.note_add,
                          maxLines: 3,
                        ),

                        // Register Button
                        const SizedBox(height: 40),
                        _buildRegisterButton(),
                      ],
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
}