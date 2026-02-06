import 'dart:async';
import 'dart:math';
import 'dart:convert';
import 'package:ambulance_app/screens/trip_completion_screen.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:http/http.dart' as http;
import '../services/socket_service.dart';
import '../services/auth_api.dart';
import '../config/api_constants.dart';
import '../services/trip_api.dart';


class ActiveTripScreen extends StatefulWidget {
  final String emergencyType;
  final String tripId;
  final Map<String, dynamic> condition;
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;
  final String patientName;
  final String relativeMobile;
  final String patientPhone;
  final String patientAge;
  final String patientGender;
  final String patientSymptoms;
  final Map<String, dynamic>? selectedHospital;

  const ActiveTripScreen({
    super.key,
    required this.emergencyType,
    required this.tripId,
    required this.condition,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
    required this.patientName,
    required this.relativeMobile,
    required this.patientPhone,
    required this.patientAge,
    required this.patientGender,
    required this.patientSymptoms,
    this.selectedHospital,
  });

  @override
  State<ActiveTripScreen> createState() => _ActiveTripScreenState();
}

class _ActiveTripScreenState extends State<ActiveTripScreen>
    with TickerProviderStateMixin {
  late AnimationController _fadeController;
  late AnimationController _slideController;
  late AnimationController _pulseController;
  late AnimationController _etaController;
  late Animation<double> _fadeAnimation;
  late Animation<Offset> _slideAnimation;
  late Animation<double> _pulseAnimation;
  late Animation<double> _etaCountdown;

  // Trip states
  String _currentStatus = 'Patient Onboard';
  int _etaMinutes = 15;
  int _elapsedSeconds = 0;
  bool _isNavigating = false;
  bool _isSharingLink = false;
  bool _isCalling = false;

  // Timer for ETA countdown
  Timer? _etaTimer;
  Timer? _elapsedTimer;

  IO.Socket? _socket;
  StreamSubscription<Position>? _posSub;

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

  // Status options with correct IDs
  final List<Map<String, dynamic>> _statusOptions = [
    {
      'id': 'PATIENT_ONBOARD',
      'name': 'Patient Onboard',
      'icon': Icons.person_add,
      'color': _primaryBlue,
    },
    {
      'id': 'ON_WAY',
      'name': 'On the Way',
      'icon': Icons.directions_car,
      'color': _accentCyan,
    },
    {
      'id': 'REACHED_HOSPITAL',
      'name': 'Reached Hospital',
      'icon': Icons.local_hospital,
      'color': _warningAmber,
    },
    {
      'id': 'PATIENT_ADMITTED',
      'name': 'Patient Admitted',
      'icon': Icons.medical_services,
      'color': _successGreen,
    },
  ];

  Future<void> _initRealtime() async {
    _socket = SocketService.connect();

    _socket!.onConnect((_) {
      // join rooms
      _socket!.emit("join:trip", {"tripId": widget.tripId});

      final hospitalId = widget.selectedHospital?['id'];
      if (hospitalId != null) {
        _socket!.emit("join:hospital", {"hospitalId": hospitalId});
      }

      _socket!.emit("join:relative", {"phone": widget.relativeMobile});
    });

    await Geolocator.requestPermission();

    _posSub?.cancel();
    _posSub = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: 5,
      ),
    ).listen((pos) {
      _socket?.emit("location:update", {
        "tripId": widget.tripId,
        "lat": pos.latitude,
        "lng": pos.longitude,
      });
    });
  }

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

    _etaController = AnimationController(
      duration: Duration(seconds: _etaMinutes * 60),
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

    _pulseAnimation = TweenSequence<double>([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.03), weight: 50),
      TweenSequenceItem(tween: Tween(begin: 1.03, end: 1.0), weight: 50),
    ]).animate(
      CurvedAnimation(
        parent: _pulseController,
        curve: Curves.easeInOut,
      ),
    );

    _etaCountdown = Tween<double>(begin: 1.0, end: 0.0).animate(
      CurvedAnimation(
        parent: _etaController,
        curve: Curves.linear,
      ),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
      _etaController.forward();
    });

    // Start ETA timer
    _startEtaTimer();
    _startElapsedTimer();
    _initRealtime();

    // Set initial status to PATIENT_ONBOARD in database
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      try {
        await _patchTripStatus("PATIENT_ONBOARD");
      } catch (_) {}
    });
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _pulseController.dispose();
    _etaController.dispose();
    _etaTimer?.cancel();
    _elapsedTimer?.cancel();
    _posSub?.cancel();
    SocketService.disconnect();
    super.dispose();
  }

  void _startEtaTimer() {
    _etaTimer = Timer.periodic(const Duration(seconds: 60), (timer) {
      if (mounted) {
        setState(() {
          if (_etaMinutes > 0) {
            _etaMinutes--;
          } else {
            timer.cancel();
          }
        });
      }
    });
  }

  void _startElapsedTimer() {
    _elapsedTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (mounted) {
        setState(() {
          _elapsedSeconds++;
        });
      }
    });
  }

  Color get _primaryColor {
    return widget.emergencyType == 'RED' ? _emergencyRed : _successGreen;
  }

  // Helper function to get status ID from status name
  String _statusIdByName(String statusName) {
    final status = _statusOptions.firstWhere(
      (s) => s['name'] == statusName,
      orElse: () => {'id': statusName.toUpperCase().replaceAll(" ", "_")},
    );
    return (status['id'] ?? '').toString();
  }

  // API call to update trip status in database
  Future<void> _patchTripStatus(String statusId) async {
    final headers = await AuthApi.authHeaders();
    headers["Content-Type"] = "application/json";
    final uri = Uri.parse("${ApiConstants.baseUrl}/api/trips/${widget.tripId}/status");

    final res = await http.patch(
      uri,
      headers: headers,
      body: jsonEncode({"status": statusId}),
    );

    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw Exception("Status update failed: ${res.body}");
    }
  }

  // Updated status update function with API integration
  Future<void> _updateStatus(String newStatus) async {
    try {
      final statusId = _statusIdByName(newStatus);
      await _patchTripStatus(statusId);

      if (!mounted) return;
      setState(() {
        _currentStatus = newStatus;

        // If reached hospital, update ETA to 0
        if (newStatus == 'Reached Hospital') {
          _etaMinutes = 0;
          _etaTimer?.cancel();
        }
      });

    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Failed to update status: ${e.toString()}")),
      );
    }
  }


  void _handleNavigation() async {
    setState(() {
      _isNavigating = true;
    });

    // Simulate navigation opening
    await Future.delayed(const Duration(milliseconds: 1000));

    setState(() {
      _isNavigating = false;
    });

  }

  void _handleShareLink() async {
    setState(() {
      _isSharingLink = true;
    });

    // Simulate sharing
    await Future.delayed(const Duration(milliseconds: 1500));

    setState(() {
      _isSharingLink = false;
    });

  }

  void _handleCall() async {
    setState(() {
      _isCalling = true;
    });

    // Simulate calling
    await Future.delayed(const Duration(milliseconds: 2000));

    setState(() {
      _isCalling = false;
    });

  }

  void _completeTrip() {
    Navigator.pushReplacement(
      context,
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 800),
        pageBuilder: (context, animation, secondaryAnimation) {
          return FadeTransition(
            opacity: animation,
            child: TripCompletionScreen(
              emergencyType: widget.emergencyType,
              condition: widget.condition,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
              patientName: widget.patientName,
              relativeMobile: widget.relativeMobile,
              tripDuration: _elapsedSeconds,
              selectedHospital: widget.selectedHospital,
            ),
          );
        },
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

  Widget _buildActiveTripHeader() {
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
            children: [
              // Patient name and emergency type
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start, // ✅ Top alignment
                children: [
                  // Patient info section - Flexible
                  Flexible(
                    fit: FlexFit.tight, // ✅ Takes available space
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Active Trip',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.7),
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // Patient name with ellipsis
                        Text(
                          widget.patientName,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 2, // ✅ Allow 2 lines
                          overflow: TextOverflow.ellipsis, // ✅ Show ... if too long
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                          decoration: BoxDecoration(
                            color: _primaryColor.withOpacity(0.2),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: _primaryColor.withOpacity(0.3)),
                          ),
                          child: Text(
                            '${widget.emergencyType} Emergency',
                            style: TextStyle(
                              color: _primaryColor,
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(width: 16), // ✅ Spacing between sections

                  // ETA Circle - Fixed width
                  SizedBox(
                    width: 80, // ✅ Fixed width
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        // Background circle
                        Container(
                          width: 80,
                          height: 80,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: [
                                _primaryColor.withOpacity(0.3),
                                _primaryColor.withOpacity(0.1),
                              ],
                            ),
                            border: Border.all(
                              color: _primaryColor.withOpacity(0.5),
                              width: 2,
                            ),
                          ),
                        ),
                        // Progress circle
                        SizedBox(
                          width: 80,
                          height: 80,
                          child: AnimatedBuilder(
                            animation: _etaController,
                            builder: (context, child) {
                              return CircularProgressIndicator(
                                value: _etaCountdown.value,
                                strokeWidth: 4,
                                backgroundColor: Colors.transparent,
                                valueColor: AlwaysStoppedAnimation(_primaryColor),
                              );
                            },
                          ),
                        ),
                        // ETA text
                        Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Text(
                              'ETA',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.7),
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              '$_etaMinutes mins',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 16),

              // Vehicle info
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                decoration: BoxDecoration(
                  color: _glassWhite,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: _glassBorder),
                ),
                child: Row(
                  children: [
                    Icon(
                      Icons.directions_car,
                      color: _accentCyan,
                      size: 20,
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Vehicle number
                          Text(
                            widget.selectedAmbulance['vehicle_number'] ?? 'DL-01-AB-5678',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 2),
                          // Driver name
                          Text(
                            'Driver: ${widget.selectedDriver['name']}',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.7),
                              fontSize: 12,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    Icon(
                      Icons.person,
                      color: Colors.white.withOpacity(0.5),
                      size: 20,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildNavigationControls() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _cardBg.withOpacity(0.8),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Navigation',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceAround,
                children: [
                  // Navigate button
                  _buildControlButton(
                    icon: Icons.navigation,
                    label: 'Navigate',
                    isLoading: _isNavigating,
                    onPressed: _handleNavigation,
                    color: _primaryBlue,
                  ),
                  // Share link button
                  _buildControlButton(
                    icon: Icons.share,
                    label: 'Share Link',
                    isLoading: _isSharingLink,
                    onPressed: _handleShareLink,
                    color: _successGreen,
                  ),
                  // Call button
                  _buildControlButton(
                    icon: Icons.phone,
                    label: 'Call',
                    isLoading: _isCalling,
                    onPressed: _handleCall,
                    color: _accentCyan,
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildControlButton({
    required IconData icon,
    required String label,
    required bool isLoading,
    required VoidCallback onPressed,
    required Color color,
  }) {
    return Column(
      children: [
        GestureDetector(
          onTap: isLoading ? null : onPressed,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 300),
            width: 70,
            height: 70,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              gradient: LinearGradient(
                colors: [
                  color,
                  color.withOpacity(0.7),
                ],
              ),
              boxShadow: [
                BoxShadow(
                  color: color.withOpacity(0.4),
                  blurRadius: 15,
                  spreadRadius: 3,
                ),
              ],
            ),
            child: isLoading
                ? Center(
              child: SizedBox(
                width: 24,
                height: 24,
                child: CircularProgressIndicator(
                  strokeWidth: 3,
                  color: Colors.white,
                ),
              ),
            )
                : Icon(
              icon,
              color: Colors.white,
              size: 28,
            ),
          ),
        ),
        const SizedBox(height: 8),
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.8),
            fontSize: 12,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  Widget _buildPatientInfo() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _cardBg.withOpacity(0.8),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Patient Information',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 16),
              _buildInfoRow(
                icon: Icons.person,
                label: 'Name:',
                value: widget.patientName,
              ),
              const SizedBox(height: 12),
              _buildInfoRow(
                icon: Icons.phone,
                label: 'Relative Contact:',
                value: widget.relativeMobile,
              ),
              if (widget.patientGender.isNotEmpty)
                Column(
                  children: [
                    const SizedBox(height: 12),
                    _buildInfoRow(
                      icon: Icons.male,
                      label: 'Gender:',
                      value: widget.patientGender,
                    ),
                  ],
                ),
              if (widget.patientAge.isNotEmpty)
                Column(
                  children: [
                    const SizedBox(height: 12),
                    _buildInfoRow(
                      icon: Icons.cake,
                      label: 'Age:',
                      value: '${widget.patientAge} years',
                    ),
                  ],
                ),
              if (widget.patientSymptoms.isNotEmpty)
                Column(
                  children: [
                    const SizedBox(height: 12),
                    _buildInfoRow(
                      icon: Icons.medical_services,
                      label: 'Symptoms:',
                      value: widget.patientSymptoms,
                    ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildInfoRow({
    required IconData icon,
    required String label,
    required String value,
  }) {
    return Row(
      children: [
        Icon(
          icon,
          color: _accentCyan,
          size: 18,
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                label,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.6),
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 2),
              Text(
                value,
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
 
  Widget _buildDestinationInfo() {
    final hospital = widget.selectedHospital;

    // Properly parse distance
    double totalDistance = 8.5; // default value
    if (hospital?['distance'] != null) {
      if (hospital!['distance'] is double) {
        totalDistance = hospital['distance'];
      } else if (hospital['distance'] is int) {
        totalDistance = (hospital['distance'] as int).toDouble();
      } else if (hospital['distance'] is String) {
        totalDistance = double.tryParse(hospital['distance']) ?? 8.5;
      }
    }

    // For ETA calculation
    final eta = _etaMinutes;
    final percentageComplete = 0.3; // Assuming 30% of the trip is complete
    final traveledDistance = totalDistance * percentageComplete;
    final remainingDistance = totalDistance - traveledDistance;

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _cardBg.withOpacity(0.8),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header with estimate on right
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text(
                    'Destination',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  // Estimate Chip
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: _primaryColor.withOpacity(0.2),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _primaryColor.withOpacity(0.3)),
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.timer,
                          color: _primaryColor,
                          size: 14,
                        ),
                        const SizedBox(width: 6),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'ETA: ${eta} min',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            Text(
                              '${totalDistance.toStringAsFixed(1)} km',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.8),
                                fontSize: 10,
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

              // Hospital info
              Row(
                children: [
                  Icon(
                    Icons.location_on,
                    color: _emergencyRed,
                    size: 20,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          hospital?['name'] ?? 'City General Hospital',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        if (hospital != null &&
                            hospital['departments'] != null &&
                            hospital['departments'] is List &&
                            (hospital['departments'] as List).isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              (hospital['departments'] as List).first.toString(),
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.8),
                                fontSize: 14,
                              ),
                            ),
                          ),
                        const SizedBox(height: 4),
                        Text(
                          hospital?['address'] ?? '123 Main Street, City',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.6),
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // Distance progress bar (optional)
              const SizedBox(height: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Route Progress',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.7),
                          fontSize: 12,
                        ),
                      ),
                      Text(
                        '${(percentageComplete * 100).toStringAsFixed(0)}% complete', // Dynamic percentage
                        style: TextStyle(
                          color: _primaryColor,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Container(
                    height: 6,
                    decoration: BoxDecoration(
                      color: _glassWhite,
                      borderRadius: BorderRadius.circular(3),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          flex: (percentageComplete * 100).round(), // traveled percentage
                          child: Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [_primaryColor, _accentCyan],
                              ),
                              borderRadius: BorderRadius.circular(3),
                            ),
                          ),
                        ),
                        Expanded(
                          flex: 100 - (percentageComplete * 100).round(), // remaining percentage
                          child: Container(),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Traveled: ${traveledDistance.toStringAsFixed(1)} km',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontSize: 10,
                        ),
                      ),
                      Text(
                        'Remaining: ${remainingDistance.toStringAsFixed(1)} km',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontSize: 10,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
  
  Widget _buildStatusUpdate() {
    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _cardBg.withOpacity(0.8),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Update Trip Status',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 16,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 16),
              Column(
                children: _statusOptions.map((status) {
                  bool isCurrent = _currentStatus == status['name'];
                  bool isCompleted = _isStatusCompleted(status['name']);
                  Color statusColor = status['color'] as Color;

                  return GestureDetector(
                    onTap: () => _updateStatus(status['name']),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      margin: const EdgeInsets.only(bottom: 12),
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: isCurrent
                            ? statusColor.withOpacity(0.3)
                            : _glassWhite,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isCurrent ? statusColor : _glassBorder,
                          width: isCurrent ? 2 : 1,
                        ),
                        boxShadow: isCurrent
                            ? [
                          BoxShadow(
                            color: statusColor.withOpacity(0.2),
                            blurRadius: 10,
                            spreadRadius: 2,
                          ),
                        ]
                            : null,
                      ),
                      child: Row(
                        children: [
                          // Icon container
                          Container(
                            constraints: const BoxConstraints(
                              maxWidth: 40, // ✅ Fixed width for icon
                            ),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 300),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: isCurrent
                                    ? statusColor
                                    : Colors.white.withOpacity(0.1),
                              ),
                              child: Icon(
                                status['icon'],
                                color: isCurrent ? Colors.white : Colors.white.withOpacity(0.5),
                                size: 20,
                              ),
                            ),
                          ),

                          const SizedBox(width: 12), // ✅ Reduced spacing

                          // Status text - Flexible
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  status['name'],
                                  style: TextStyle(
                                    color: isCurrent ? Colors.white : Colors.white.withOpacity(0.9),
                                    fontSize: 15, // ✅ Slightly smaller font
                                    fontWeight: FontWeight.w600,
                                  ),
                                  maxLines: 1, // ✅ Prevent multiline
                                  overflow: TextOverflow.ellipsis, // ✅ Show ... if too long
                                ),
                                if (isCurrent)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: Text(
                                      'Current Status',
                                      style: TextStyle(
                                        color: statusColor,
                                        fontSize: 11, // ✅ Smaller font
                                        fontWeight: FontWeight.bold,
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),

                          // Check icon (only show if completed)
                          if (isCompleted) ...[
                            const SizedBox(width: 8), // ✅ Small spacing
                            Container(
                              constraints: const BoxConstraints(
                                maxWidth: 24, // ✅ Fixed width for check icon
                              ),
                              child: Icon(
                                Icons.check_circle,
                                color: _successGreen,
                                size: 22, // ✅ Slightly smaller icon
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),

              // Complete Trip button
              if (_currentStatus == 'Patient Admitted')
                Padding(
                  padding: const EdgeInsets.only(top: 16),
                  child: GestureDetector(
                    onTap: _completeTrip,
                    child: Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 12), // ✅ Added horizontal padding
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            _successGreen,
                            _successGreen.withOpacity(0.8),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(16),
                        boxShadow: [
                          BoxShadow(
                            color: _successGreen.withOpacity(0.4),
                            blurRadius: 15,
                            spreadRadius: 3,
                          ),
                        ],
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Flexible( // ✅ Flexible for text
                            child: Text(
                              'COMPLETE TRIP ',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                                letterSpacing: 0.5,
                              ),
                              textAlign: TextAlign.center,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Icon(
                            Icons.arrow_forward,
                            color: Colors.white,
                            size: 18,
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
  
  bool _isStatusCompleted(String statusName) {
    final statusIndex = _statusOptions.indexWhere((s) => s['name'] == statusName);
    final currentIndex = _statusOptions.indexWhere((s) => s['name'] == _currentStatus);

    return statusIndex < currentIndex;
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
                            _emergencyRed.withOpacity(_pulseController.value * 0.1),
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
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      // Header
                      _buildHeader(),
                      const SizedBox(height: 32),

                      // Active Trip Header
                      _buildActiveTripHeader(),
                      const SizedBox(height: 24),

                      // Destination Information
                      _buildDestinationInfo(),
                      const SizedBox(height: 24),

                      // Patient Information
                      _buildPatientInfo(),
                      const SizedBox(height: 24),

                      // 5. Navigation Controls
                      _buildNavigationControls(),
                      const SizedBox(height: 24),

                      // Status Update
                      _buildStatusUpdate(),

                      // Bottom spacing
                      const SizedBox(height: 40),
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