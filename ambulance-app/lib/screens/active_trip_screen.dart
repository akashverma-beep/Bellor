import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:ambulance_app/screens/trip_completion_screen.dart';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:socket_io_client/socket_io_client.dart' as socket_io;
import 'package:http/http.dart' as http;
import '../services/socket_service.dart';
import '../services/auth_api.dart';
import '../config/api_constants.dart';
import '../services/trip_api.dart';
import 'navigation_live_screen.dart';

import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/widgets/app_text.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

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

  // Trip states
  String _currentStatus = 'Patient Onboard';
  int _etaMinutes = 15;
  int _elapsedSeconds = 0;
  bool _isNavigating = false;
  bool _isSharingLink = false;
  bool _isCalling = false;
  bool _isCompleting = false;

  // Hospital data loaded from DB
  Map<String, dynamic>? _hospital;

  // Timer for ETA countdown
  Timer? _elapsedTimer;
  DateTime? _lastGpsPushedAt;
  bool _isLiveUpdatesPaused = false;

  socket_io.Socket? _socket;
  StreamSubscription<Position>? _posSub;

  // Progress tracking variables
  double? _startDistanceMeters;
  double _remainingMeters = 0;
  double? _bestRemainingMeters; // minimum remaining seen (monotonic)
  double _progress = 0.0; // stored progress
  double? _lastLat; // last GPS latitude
  double? _lastLng; // last GPS longitude
  DateTime? _lastCalcAt; // throttle
  double _smoothedSpeedMps = 8.0;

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

  double? _toDouble(dynamic value) {
    if (value is num) return value.toDouble();
    final s = value?.toString().trim() ?? "";
    if (s.isEmpty) return null;
    return double.tryParse(s);
  }

  double _parseDistanceKm(dynamic value, {double fallback = 8.5}) {
    if (value is num) return value.toDouble();
    final raw = value?.toString().trim() ?? "";
    if (raw.isEmpty) return fallback;

    final direct = double.tryParse(raw);
    if (direct != null) return direct;

    final match = RegExp(r"[-+]?[0-9]*\.?[0-9]+").firstMatch(raw);
    if (match == null) return fallback;
    return double.tryParse(match.group(0) ?? "") ?? fallback;
  }

  int _estimateEtaFromDistanceKm(double distanceKm) {
    const fallbackSpeedMps = 8.0;
    final meters = (distanceKm * 1000).clamp(0, 1000000);
    if (meters <= 80) return 0;
    final etaSec = meters / fallbackSpeedMps;
    return (etaSec / 60).ceil().clamp(1, 999);
  }

  String? _sanitizeDialNumber(dynamic raw) {
    final input = raw?.toString().trim() ?? "";
    if (input.isEmpty || input.toLowerCase() == "null") return null;

    final hasPlus = input.startsWith("+");
    final digits = input.replaceAll(RegExp(r"[^0-9]"), "");
    if (digits.length < 8) return null;

    return hasPlus ? "+$digits" : digits;
  }

  String? _resolveCallNumber() {
    final candidates = <dynamic>[
      _hospital?["phone"],
      _hospital?["contactPhone"],
      widget.selectedHospital?["phone"],
      widget.selectedHospital?["rawData"]?["formatted_phone_number"],
      widget.selectedHospital?["rawData"]?["international_phone_number"],
      widget.relativeMobile,
      widget.patientPhone,
    ];

    for (final candidate in candidates) {
      final number = _sanitizeDialNumber(candidate);
      if (number != null) return number;
    }
    return null;
  }

  Future<void> _loadTrip() async {
    try {
      final data = await TripApi.getTripById(widget.tripId);
      final trip = data["trip"];

      final h = trip["hospital"];
      if (!mounted) return;

      final totalDist = _parseDistanceKm(h["distance"], fallback: 8.5);

      final resolvedLat = _toDouble(h["latitude"]) ?? _toDouble(h["lat"]);
      final resolvedLng = _toDouble(h["longitude"]) ?? _toDouble(h["lng"]);

      setState(() {
        _hospital = {
          "id": h["id"],
          "name": h["name"],
          "address": h["address"] ?? "",
          "phone": h["phone"] ?? "",
          "lat": resolvedLat,
          "lng": resolvedLng,
          "distance": totalDist,
        };
        // Initialize progress tracking
        _startDistanceMeters = null;
        _remainingMeters = totalDist * 1000;
        _bestRemainingMeters = null;
        _lastLat = null;
        _lastLng = null;
        _etaMinutes = _estimateEtaFromDistanceKm(totalDist);
      });
    } catch (_) {
      // Fallback to selectedHospital if DB load fails
      if (mounted) {
        final totalDist = _parseDistanceKm(
          widget.selectedHospital?['distance'],
          fallback: 8.5,
        );

        setState(() {
          _hospital = {
            ...?widget.selectedHospital,
            "lat":
                _toDouble(widget.selectedHospital?["lat"]) ??
                _toDouble(widget.selectedHospital?["latitude"]),
            "lng":
                _toDouble(widget.selectedHospital?["lng"]) ??
                _toDouble(widget.selectedHospital?["longitude"]),
            "distance": totalDist,
          };
          // Initialize progress tracking
          _startDistanceMeters = null;
          _remainingMeters = totalDist * 1000;
          _bestRemainingMeters = null;
          _lastLat = null;
          _lastLng = null;
          _etaMinutes = _estimateEtaFromDistanceKm(totalDist);
        });
      }
    }
  }

  Future<void> _initRealtime() async {
    _socket = await SocketService.connect();

    _socket!.onConnect((_) {
      // join rooms
      _socket!.emit("join:trip", {"tripId": widget.tripId});

      final hospitalId = _hospital?['id'] ?? widget.selectedHospital?['id'];
      if (hospitalId != null) {
        _socket!.emit("join:hospital", {"hospitalId": hospitalId});
      }
    });

    _socket!.off("trip:location");
    _socket!.on("trip:location", (payload) {
      final lat = _toDouble(payload?["lat"]);
      final lng = _toDouble(payload?["lng"]);
      if (lat == null || lng == null) return;
      _calculateProgressAndETA(lat: lat, lng: lng, speedMps: 0);
    });

    await Geolocator.requestPermission();

    _posSub?.cancel();
    _posSub =
        Geolocator.getPositionStream(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
            distanceFilter: 5,
          ),
        ).listen((pos) {
          // Update location to socket
          _socket?.emit("location:update", {
            "tripId": widget.tripId,
            "lat": pos.latitude,
            "lng": pos.longitude,
          });
          final now = DateTime.now();
          if (_lastGpsPushedAt == null ||
              now.difference(_lastGpsPushedAt!).inSeconds >= 3) {
            _lastGpsPushedAt = now;
            TripApi.pushGps(
              tripId: widget.tripId,
              lat: pos.latitude,
              lng: pos.longitude,
            ).catchError((_) {});
          }

          // Stable progress + ETA update
          _calculateProgressAndETA(
            lat: pos.latitude,
            lng: pos.longitude,
            speedMps: pos.speed,
          );
        });
  }

  // Stable ETA + monotonic progress from live GPS.
  void _calculateProgressAndETA({
    required double lat,
    required double lng,
    required double speedMps,
  }) {
    if (_isLiveUpdatesPaused) return;

    final now = DateTime.now();
    final previousCalcAt = _lastCalcAt;
    final deltaSeconds = previousCalcAt == null
        ? 0.0
        : now.difference(previousCalcAt).inMilliseconds / 1000.0;

    if (previousCalcAt != null &&
        now.difference(previousCalcAt).inSeconds < 2) {
      return;
    }
    _lastCalcAt = now;

    final h = _hospital ?? widget.selectedHospital;
    final lat2 = _toDouble(h?["lat"]) ?? _toDouble(h?["latitude"]);
    final lng2 = _toDouble(h?["lng"]) ?? _toDouble(h?["longitude"]);
    if (lat2 == null || lng2 == null) return;

    final distM = Geolocator.distanceBetween(lat, lng, lat2, lng2);

    final movedMeters = (_lastLat == null || _lastLng == null)
        ? 0.0
        : Geolocator.distanceBetween(_lastLat!, _lastLng!, lat, lng);

    final isStationary = (speedMps < 0.5) && (movedMeters < 12);
    _lastLat = lat;
    _lastLng = lng;

    _startDistanceMeters ??= distM;
    _bestRemainingMeters ??= distM;
    if (distM < _bestRemainingMeters!) {
      _bestRemainingMeters = distM;
    }

    _remainingMeters = _bestRemainingMeters!;

    final total = _startDistanceMeters ?? 0;
    final p = (total <= 0)
        ? 0.0
        : (1 - (_remainingMeters / total)).clamp(0.0, 1.0);

    int nextEta = _etaMinutes;
    if (_remainingMeters <= 80) {
      nextEta = 0;
    } else if (!isStationary) {
      final gpsSpeed = speedMps > 1.0 ? speedMps : 0.0;
      final derivedSpeed = deltaSeconds > 0
          ? (movedMeters / deltaSeconds)
          : 0.0;
      final candidateSpeed = max(gpsSpeed, derivedSpeed);
      final boundedSpeed = candidateSpeed <= 0
          ? 8.0
          : candidateSpeed.clamp(4.0, 22.0).toDouble();

      _smoothedSpeedMps = ((_smoothedSpeedMps * 0.7) + (boundedSpeed * 0.3))
          .clamp(4.0, 22.0);

      final etaSec = _remainingMeters / _smoothedSpeedMps;
      nextEta = (etaSec / 60).ceil().clamp(1, 999);
    }

    if (!mounted) return;
    setState(() {
      _progress = p;
      _etaMinutes = nextEta;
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
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOutCubic),
    );

    _slideAnimation =
        Tween<Offset>(begin: const Offset(0, 0.1), end: Offset.zero).animate(
          CurvedAnimation(parent: _slideController, curve: Curves.easeOutBack),
        );

    _pulseAnimation =
        TweenSequence<double>([
          TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.03), weight: 50),
          TweenSequenceItem(tween: Tween(begin: 1.03, end: 1.0), weight: 50),
        ]).animate(
          CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
        );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
      _etaController.forward();
    });

    _startElapsedTimer();

    // Load trip data from DB
    _loadTrip();

    // Initialize real-time features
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
    _elapsedTimer?.cancel();
    _posSub?.cancel();
    SocketService.disconnect();
    super.dispose();
  }

  void _startElapsedTimer() {
    _elapsedTimer?.cancel();
    _elapsedTimer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (mounted) {
        setState(() {
          _elapsedSeconds++;
        });
      }
    });
  }

  void _pauseLiveUpdatesForNavigation() {
    if (_isLiveUpdatesPaused) return;
    _isLiveUpdatesPaused = true;
    _elapsedTimer?.cancel();
    _pulseController.stop();
    _etaController.stop();
    _posSub?.pause();
  }

  void _resumeLiveUpdatesAfterNavigation() {
    if (!_isLiveUpdatesPaused || !mounted) return;
    _isLiveUpdatesPaused = false;
    _startElapsedTimer();
    if (!_pulseController.isAnimating) {
      _pulseController.repeat(reverse: true);
    }
    if (!_etaController.isAnimating && !_etaController.isCompleted) {
      _etaController.forward();
    }
    _posSub?.resume();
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
        return 'CRITICAL';
      case 'GREEN':
        return 'NORMAL';
      default:
        return widget.emergencyType;
    }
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
    final uri = Uri.parse(
      "${ApiConstants.baseUrl}/api/trips/${widget.tripId}/status",
    );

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

        // If reached hospital, update ETA to 0 and progress to 100%
        if (newStatus == 'Reached Hospital') {
          _etaMinutes = 0;
          // Set progress to 100% when reached hospital
          _progress = 1.0;
          _remainingMeters = 0;
          _bestRemainingMeters = 0;
        }
      });
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Failed to update status: ${e.toString()}"),
          backgroundColor: _warningAmber,
        ),
      );
    }
  }

  Future<void> _handleNavigation() async {
    if (_isNavigating) return;

    final h = _hospital ?? widget.selectedHospital;
    final lat = _toDouble(h?["lat"]) ?? _toDouble(h?["latitude"]);
    final lng = _toDouble(h?["lng"]) ?? _toDouble(h?["longitude"]);

    if (lat == null || lng == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Hospital location not available"),
          backgroundColor: _warningAmber,
        ),
      );
      return;
    }

    // Get current ambulance GPS
    Position? pos;
    try {
      pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );
    } catch (_) {}
      if (!mounted) return;

      final currentPos = pos;
      if (currentPos == null) {
        ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Unable to get current location"),
          backgroundColor: _warningAmber,
        ),
      );
      return;
    }

    final distanceToHospitalM = Geolocator.distanceBetween(
      currentPos.latitude,
      currentPos.longitude,
      lat,
      lng,
    );
    if (distanceToHospitalM <= 100) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: AppText("Ambulance is already very close to hospital"),
        ),
      );
      return;
    }

    setState(() => _isNavigating = true);
    _pauseLiveUpdatesForNavigation();

    if (!mounted) return;

    try {
      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => NavigationLiveScreen(
            tripId: widget.tripId,
            hospitalLat: lat,
            hospitalLng: lng,
            initialLat: currentPos.latitude,
            initialLng: currentPos.longitude,
          ),
        ),
      );
    } finally {
      if (mounted) {
        _resumeLiveUpdatesAfterNavigation();
        setState(() => _isNavigating = false);
      }
    }
  }

  void _handleShareLink() async {
    if (_isSharingLink) return;

    setState(() => _isSharingLink = true);

    try {
      final data = await TripApi.getSharePayload(widget.tripId);
      final msg = (data["message"] ?? "").toString();

      if (msg.trim().isEmpty) {
        throw Exception("Empty share message");
      }

      await Share.share(msg);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Share failed: ${e.toString()}"),
          backgroundColor: _warningAmber,
        ),
      );
    } finally {
      if (mounted) setState(() => _isSharingLink = false);
    }
  }

  void _handleCall() async {
    if (_isCalling) return;

    setState(() => _isCalling = true);

    try {
      final phone = _resolveCallNumber();
      if (phone == null) {
        throw Exception("No valid phone number available");
      }

      final uri = Uri(scheme: "tel", path: phone);
      if (!await canLaunchUrl(uri)) {
        throw Exception("Dialer is not available on this device");
      }

      final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!ok) throw Exception("Could not open dialer");
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Call failed: ${e.toString()}"),
          backgroundColor: _warningAmber,
        ),
      );
    } finally {
      if (mounted) setState(() => _isCalling = false);
    }
  }

  Future<void> _completeTrip() async {
    if (_isCompleting) return;
    setState(() => _isCompleting = true);

    try {
      // Ensure server marks trip as done so ambulance/driver free up
      await _patchTripStatus("PATIENT_ADMITTED");
      if (!mounted) return;
      setState(() => _currentStatus = 'Patient Admitted');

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
                selectedHospital: _hospital ?? widget.selectedHospital,
              ),
            );
          },
        ),
      );
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
<<<<<<< HEAD
          content: AppText("Could not complete trip: ${e.toString()}"),
=======
          content: AppText("Failed to update status: ${e.toString()}"),
          backgroundColor: _warningAmber,
        ),
      );
    }
  }

  Future<void> _handleNavigation() async {
    if (_isNavigating) return;

    final h = _hospital ?? widget.selectedHospital;
    final lat = _toDouble(h?["lat"]) ?? _toDouble(h?["latitude"]);
    final lng = _toDouble(h?["lng"]) ?? _toDouble(h?["longitude"]);

    if (lat == null || lng == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Hospital location not available"),
          backgroundColor: _warningAmber,
        ),
      );
      return;
    }

    // Get current ambulance GPS
    Position? pos;
    try {
      pos = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      );
    } catch (_) {}
      if (!mounted) return;

      final currentPos = pos;
      if (currentPos == null) {
        ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Unable to get current location"),
          backgroundColor: _warningAmber,
        ),
      );
      return;
    }

    final distanceToHospitalM = Geolocator.distanceBetween(
      currentPos.latitude,
      currentPos.longitude,
      lat,
      lng,
    );
    if (distanceToHospitalM <= 100) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: AppText("Ambulance is already very close to hospital"),
        ),
      );
      return;
    }

    setState(() => _isNavigating = true);
    _pauseLiveUpdatesForNavigation();

    if (!mounted) return;

    try {
      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => NavigationLiveScreen(
            tripId: widget.tripId,
            hospitalLat: lat,
            hospitalLng: lng,
            initialLat: currentPos.latitude,
            initialLng: currentPos.longitude,
          ),
        ),
      );
    } finally {
      if (mounted) {
        _resumeLiveUpdatesAfterNavigation();
        setState(() => _isNavigating = false);
      }
    }
  }

  void _handleShareLink() async {
    if (_isSharingLink) return;

    setState(() => _isSharingLink = true);

    try {
      final data = await TripApi.getSharePayload(widget.tripId);
      final msg = (data["message"] ?? "").toString();

      if (msg.trim().isEmpty) {
        throw Exception("Empty share message");
      }

      await Share.share(msg);
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Share failed: ${e.toString()}"),
>>>>>>> 165d1e5ccfd8595f8aba0a41b2c3f5457522ca7a
          backgroundColor: _warningAmber,
        ),
      );
    } finally {
<<<<<<< HEAD
      if (mounted) setState(() => _isCompleting = false);
    }
  }

  Widget _buildHeader() {
    final gradientColors = _isDarkMode
        ? <Color>[_primaryColor.withValues(alpha: 0.2), _accentCyan.withValues(alpha: 0.1)]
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
                            _primaryColor.withValues(alpha: 0.8),
                            _secondaryBlue.withValues(alpha: 0.6),
                          ],
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _primaryColor.withValues(alpha: 
                              _isDarkMode ? 0.35 : 0.24,
                            ),
                            blurRadius: 20,
                            spreadRadius: 1,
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
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (context.isHindi)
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
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          margin: const EdgeInsets.only(right: 6),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _primaryColor,
                            boxShadow: [
                              BoxShadow(color: _primaryColor, blurRadius: 8),
                            ],
                          ),
                        ),
                        AppText(
                          _localizedEmergencyTypeLabel,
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
                _primaryColor.withValues(alpha: _isDarkMode ? 0.15 : 0.1),
                _isDarkMode
                    ? _primaryColor.withValues(alpha: 0.05)
                    : _lightCardBg.withValues(alpha: 0.92),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _primaryColor.withValues(alpha: 0.3), width: 1),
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
            children: [
              // Patient name and emergency type
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Patient info section - Flexible
                  Flexible(
                    fit: FlexFit.tight,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        AppText(
                          'Active Trip',
                          style: TextStyle(
                            color: _textSecondary,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // Patient name with ellipsis
                        AppText(
                          widget.patientName,
                          style: TextStyle(
                            color: _textPrimary,
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: _primaryColor.withValues(alpha: 
                              _isDarkMode ? 0.2 : 0.12,
                            ),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: _primaryColor.withValues(alpha: 
                                _isDarkMode ? 0.3 : 0.2,
                              ),
                            ),
                          ),
                          child: AppText(
                            '$_localizedEmergencyTypeLabel Emergency',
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

                  const SizedBox(width: 16),

                  // ETA Circle - Fixed width with progress animation
                  SizedBox(
                    width: 80,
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
                                _primaryColor.withValues(alpha: 
                                  _isDarkMode ? 0.3 : 0.2,
                                ),
                                _primaryColor.withValues(alpha: 
                                  _isDarkMode ? 0.1 : 0.08,
                                ),
                              ],
                            ),
                            border: Border.all(
                              color: _primaryColor.withValues(alpha: 0.5),
                              width: 2,
                            ),
                          ),
                        ),
                        // Progress circle with animation
                        SizedBox(
                          width: 80,
                          height: 80,
                          child: TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: _progress),
                            duration: const Duration(milliseconds: 700),
                            builder: (context, v, _) {
                              return CircularProgressIndicator(
                                value: v,
                                strokeWidth: 4,
                                backgroundColor: Colors.transparent,
                                valueColor: AlwaysStoppedAnimation(
                                  _primaryColor,
                                ),
                              );
                            },
                          ),
                        ),
                        // ETA text
                        Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AppText(
                              'ETA',
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            AppText(
                              '$_etaMinutes mins',
                              style: TextStyle(
                                color: _textPrimary,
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
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                decoration: BoxDecoration(
                  color: _inputFill,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: _glassBorder),
                ),
                child: Row(
                  children: [
                    Icon(Icons.directions_car, color: _accentCyan, size: 20),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Vehicle number
                          AppText(
                            widget.selectedAmbulance['vehicle_number'] ??
                                'DL-01-AB-5678',
                            style: TextStyle(
                              color: _textPrimary,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 2),
                          // Driver name
                          AppText(
                            'Driver: ${widget.selectedDriver['name']}',
                            style: TextStyle(
                              color: _textSecondary,
                              fontSize: 12,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.person, color: _textSecondary, size: 20),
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
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Navigation',
                style: TextStyle(
                  color: _textPrimary,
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
              gradient: LinearGradient(colors: [color, color.withValues(alpha: 0.7)]),
              boxShadow: [
                BoxShadow(
                  color: color.withValues(alpha: _isDarkMode ? 0.4 : 0.25),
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
                : Icon(icon, color: Colors.white, size: 28),
          ),
        ),
        const SizedBox(height: 8),
        AppText(
          label,
          style: TextStyle(
            color: _textSecondary,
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
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Patient Information',
                style: TextStyle(
                  color: _textPrimary,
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
    final isHindi = context.isHindi;
    const hindiInfoFallbacks = <String>[
      'Noto Sans Devanagari',
      'Hind',
      'Nirmala UI',
      'Mangal',
      'sans-serif',
    ];

    return Row(
      children: [
        Icon(icon, color: _accentCyan, size: 18),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                label,
                style: TextStyle(
                  color: _textSecondary,
                  fontSize: isHindi ? 13 : 12,
                  fontWeight: isHindi ? FontWeight.w500 : FontWeight.w400,
                  height: isHindi ? 1.28 : null,
                  letterSpacing: isHindi ? 0.0 : null,
                  fontFamily: isHindi ? 'Noto Sans Devanagari' : null,
                  fontFamilyFallback: isHindi ? hindiInfoFallbacks : null,
                ),
                strutStyle: isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: hindiInfoFallbacks,
                        fontSize: 13,
                        height: 1.28,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
              const SizedBox(height: 2),
              AppText(
                value,
                style: TextStyle(
                  color: _textPrimary,
                  fontSize: isHindi ? 15 : 14,
                  fontWeight: FontWeight.w500,
                  height: isHindi ? 1.26 : null,
                  letterSpacing: isHindi ? 0.0 : null,
                  fontFamily: isHindi ? 'Noto Sans Devanagari' : null,
                  fontFamilyFallback: isHindi ? hindiInfoFallbacks : null,
                ),
                strutStyle: isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: hindiInfoFallbacks,
                        fontSize: 15,
                        height: 1.26,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildDestinationInfo() {
    // Use hospital data loaded from DB or fallback to selectedHospital
    final hospital = _hospital ?? widget.selectedHospital;

    // Calculate distances using progress tracking variables
    final totalKm = ((_startDistanceMeters ?? 0) / 1000.0);
    final remainingKm = (_remainingMeters / 1000.0);
    final traveledKm = (totalKm - remainingKm).clamp(0.0, totalKm);
    final percentageComplete = _progress;
    final eta = _etaMinutes;

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header with estimate on right
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  AppText(
                    'Destination',
                    style: TextStyle(
                      color: _textPrimary,
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  // Estimate Chip
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _primaryColor.withValues(alpha: 
                        _isDarkMode ? 0.2 : 0.12,
                      ),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: _primaryColor.withValues(alpha: 
                          _isDarkMode ? 0.3 : 0.2,
                        ),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.timer, color: _primaryColor, size: 14),
                        const SizedBox(width: 6),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppText(
                              'ETA: $eta min',
                              style: TextStyle(
                                color: _textPrimary,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            AppText(
                              '${totalKm.toStringAsFixed(1)} km',
                              style: TextStyle(
                                color: _textSecondary,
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
                  Icon(Icons.location_on, color: _emergencyRed, size: 20),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        AppText(
                          hospital?['name'] ?? 'City General Hospital',
                          style: TextStyle(
                            color: _textPrimary,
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
                            child: AppText(
                              (hospital['departments'] as List).first
                                  .toString(),
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        const SizedBox(height: 4),
                        AppText(
                          hospital?['address'] ?? '123 Main Street, City',
                          style: TextStyle(color: _textSecondary, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // Distance progress bar
              const SizedBox(height: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      AppText(
                        'Route Progress',
                        style: TextStyle(
                          color: _textSecondary,
                          fontSize: context.isHindi ? 13 : 12,
                          fontWeight: context.isHindi
                              ? FontWeight.w500
                              : FontWeight.w400,
                          height: context.isHindi ? 1.34 : null,
                        ),
                      ),
                      AppText(
                        '${(percentageComplete * 100).toStringAsFixed(0)}% complete',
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
                      color: _inputFill,
                      borderRadius: BorderRadius.circular(3),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(3),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: FractionallySizedBox(
                          widthFactor: percentageComplete.clamp(0.0, 1.0),
                          child: Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [_primaryColor, _accentCyan],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      AppText(
                        'Traveled: ${traveledKm.toStringAsFixed(1)} km',
                        style: TextStyle(color: _textSecondary, fontSize: 10),
                      ),
                      AppText(
                        'Remaining: ${remainingKm > 0 ? remainingKm.toStringAsFixed(1) : "0.0"} km',
                        style: TextStyle(color: _textSecondary, fontSize: 10),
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
    final isHindiTypography = context.isHindi;
    const hindiStatusFallbacks = <String>[
      'Hind',
      'Noto Sans Devanagari',
      'Nirmala UI',
      'Mangal',
      'sans-serif',
    ];

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Update Trip Status',
                style: TextStyle(
                  color: _textPrimary,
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
                            ? statusColor.withValues(alpha: _isDarkMode ? 0.3 : 0.14)
                            : _inputFill,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isCurrent ? statusColor : _glassBorder,
                          width: isCurrent ? 2 : 1,
                        ),
                        boxShadow: isCurrent
                            ? [
                                BoxShadow(
                                  color: statusColor.withValues(alpha: 0.2),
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
                            constraints: const BoxConstraints(maxWidth: 40),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 300),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: isCurrent ? statusColor : _glassWhite,
                              ),
                              child: Icon(
                                status['icon'],
                                color: isCurrent
                                    ? Colors.white
                                    : _textSecondary,
                                size: 20,
                              ),
                            ),
                          ),

                          const SizedBox(width: 12),

                          // Status text - Flexible
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                AppText(
                                  status['name'],
                                  style: TextStyle(
                                    color: _textPrimary,
                                    fontSize: isHindiTypography ? 16 : 15,
                                    fontWeight: isHindiTypography
                                        ? FontWeight.w700
                                        : FontWeight.w600,
                                    height: isHindiTypography ? 1.26 : null,
                                    letterSpacing: isHindiTypography
                                        ? 0.0
                                        : null,
                                    fontFamily: isHindiTypography
                                        ? 'Hind'
                                        : null,
                                    fontFamilyFallback: isHindiTypography
                                        ? hindiStatusFallbacks
                                        : null,
                                  ),
                                  strutStyle: isHindiTypography
                                      ? const StrutStyle(
                                          fontFamily: 'Hind',
                                          fontFamilyFallback:
                                              hindiStatusFallbacks,
                                          fontSize: 16,
                                          height: 1.26,
                                          leading: 0.04,
                                          forceStrutHeight: false,
                                        )
                                      : null,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                if (isCurrent)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: AppText(
                                      'Current Status',
                                      style: TextStyle(
                                        color: statusColor,
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        height: isHindiTypography ? 1.26 : null,
                                        letterSpacing: isHindiTypography
                                            ? 0.0
                                            : null,
                                        fontFamily: isHindiTypography
                                            ? 'Hind'
                                            : null,
                                        fontFamilyFallback: isHindiTypography
                                            ? hindiStatusFallbacks
                                            : null,
                                      ),
                                      strutStyle: isHindiTypography
                                          ? const StrutStyle(
                                              fontFamily: 'Hind',
                                              fontFamilyFallback:
                                                  hindiStatusFallbacks,
                                              fontSize: 11,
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

                          // Check icon (only show if completed)
                          if (isCompleted) ...[
                            const SizedBox(width: 8),
                            Container(
                              constraints: const BoxConstraints(maxWidth: 24),
                              child: Icon(
                                Icons.check_circle,
                                color: _successGreen,
                                size: 22,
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
                    onTap: _isCompleting ? null : _completeTrip,
=======
      if (mounted) setState(() => _isSharingLink = false);
    }
  }

  void _handleCall() async {
    if (_isCalling) return;

    setState(() => _isCalling = true);

    try {
      final phone = _resolveCallNumber();
      if (phone == null) {
        throw Exception("No valid phone number available");
      }

      final uri = Uri(scheme: "tel", path: phone);
      if (!await canLaunchUrl(uri)) {
        throw Exception("Dialer is not available on this device");
      }

      final ok = await launchUrl(uri, mode: LaunchMode.externalApplication);
      if (!ok) throw Exception("Could not open dialer");
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: AppText("Call failed: ${e.toString()}"),
          backgroundColor: _warningAmber,
        ),
      );
    } finally {
      if (mounted) setState(() => _isCalling = false);
    }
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
              selectedHospital: _hospital ?? widget.selectedHospital,
            ),
          );
        },
      ),
    );
  }

  Widget _buildHeader() {
    final gradientColors = _isDarkMode
        ? <Color>[_primaryColor.withValues(alpha: 0.2), _accentCyan.withValues(alpha: 0.1)]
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
                            _primaryColor.withValues(alpha: 0.8),
                            _secondaryBlue.withValues(alpha: 0.6),
                          ],
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _primaryColor.withValues(alpha: 
                              _isDarkMode ? 0.35 : 0.24,
                            ),
                            blurRadius: 20,
                            spreadRadius: 1,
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
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    if (context.isHindi)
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
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          margin: const EdgeInsets.only(right: 6),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _primaryColor,
                            boxShadow: [
                              BoxShadow(color: _primaryColor, blurRadius: 8),
                            ],
                          ),
                        ),
                        AppText(
                          _localizedEmergencyTypeLabel,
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
                _primaryColor.withValues(alpha: _isDarkMode ? 0.15 : 0.1),
                _isDarkMode
                    ? _primaryColor.withValues(alpha: 0.05)
                    : _lightCardBg.withValues(alpha: 0.92),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _primaryColor.withValues(alpha: 0.3), width: 1),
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
            children: [
              // Patient name and emergency type
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Patient info section - Flexible
                  Flexible(
                    fit: FlexFit.tight,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        AppText(
                          'Active Trip',
                          style: TextStyle(
                            color: _textSecondary,
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // Patient name with ellipsis
                        AppText(
                          widget.patientName,
                          style: TextStyle(
                            color: _textPrimary,
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: _primaryColor.withValues(alpha: 
                              _isDarkMode ? 0.2 : 0.12,
                            ),
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: _primaryColor.withValues(alpha: 
                                _isDarkMode ? 0.3 : 0.2,
                              ),
                            ),
                          ),
                          child: AppText(
                            '$_localizedEmergencyTypeLabel Emergency',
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

                  const SizedBox(width: 16),

                  // ETA Circle - Fixed width with progress animation
                  SizedBox(
                    width: 80,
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
                                _primaryColor.withValues(alpha: 
                                  _isDarkMode ? 0.3 : 0.2,
                                ),
                                _primaryColor.withValues(alpha: 
                                  _isDarkMode ? 0.1 : 0.08,
                                ),
                              ],
                            ),
                            border: Border.all(
                              color: _primaryColor.withValues(alpha: 0.5),
                              width: 2,
                            ),
                          ),
                        ),
                        // Progress circle with animation
                        SizedBox(
                          width: 80,
                          height: 80,
                          child: TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: _progress),
                            duration: const Duration(milliseconds: 700),
                            builder: (context, v, _) {
                              return CircularProgressIndicator(
                                value: v,
                                strokeWidth: 4,
                                backgroundColor: Colors.transparent,
                                valueColor: AlwaysStoppedAnimation(
                                  _primaryColor,
                                ),
                              );
                            },
                          ),
                        ),
                        // ETA text
                        Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AppText(
                              'ETA',
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 10,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            AppText(
                              '$_etaMinutes mins',
                              style: TextStyle(
                                color: _textPrimary,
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
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                decoration: BoxDecoration(
                  color: _inputFill,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: _glassBorder),
                ),
                child: Row(
                  children: [
                    Icon(Icons.directions_car, color: _accentCyan, size: 20),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // Vehicle number
                          AppText(
                            widget.selectedAmbulance['vehicle_number'] ??
                                'DL-01-AB-5678',
                            style: TextStyle(
                              color: _textPrimary,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 2),
                          // Driver name
                          AppText(
                            'Driver: ${widget.selectedDriver['name']}',
                            style: TextStyle(
                              color: _textSecondary,
                              fontSize: 12,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    Icon(Icons.person, color: _textSecondary, size: 20),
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
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Navigation',
                style: TextStyle(
                  color: _textPrimary,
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
              gradient: LinearGradient(colors: [color, color.withValues(alpha: 0.7)]),
              boxShadow: [
                BoxShadow(
                  color: color.withValues(alpha: _isDarkMode ? 0.4 : 0.25),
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
                : Icon(icon, color: Colors.white, size: 28),
          ),
        ),
        const SizedBox(height: 8),
        AppText(
          label,
          style: TextStyle(
            color: _textSecondary,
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
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Patient Information',
                style: TextStyle(
                  color: _textPrimary,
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
    final isHindi = context.isHindi;
    const hindiInfoFallbacks = <String>[
      'Noto Sans Devanagari',
      'Hind',
      'Nirmala UI',
      'Mangal',
      'sans-serif',
    ];

    return Row(
      children: [
        Icon(icon, color: _accentCyan, size: 18),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                label,
                style: TextStyle(
                  color: _textSecondary,
                  fontSize: isHindi ? 13 : 12,
                  fontWeight: isHindi ? FontWeight.w500 : FontWeight.w400,
                  height: isHindi ? 1.28 : null,
                  letterSpacing: isHindi ? 0.0 : null,
                  fontFamily: isHindi ? 'Noto Sans Devanagari' : null,
                  fontFamilyFallback: isHindi ? hindiInfoFallbacks : null,
                ),
                strutStyle: isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: hindiInfoFallbacks,
                        fontSize: 13,
                        height: 1.28,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
              const SizedBox(height: 2),
              AppText(
                value,
                style: TextStyle(
                  color: _textPrimary,
                  fontSize: isHindi ? 15 : 14,
                  fontWeight: FontWeight.w500,
                  height: isHindi ? 1.26 : null,
                  letterSpacing: isHindi ? 0.0 : null,
                  fontFamily: isHindi ? 'Noto Sans Devanagari' : null,
                  fontFamilyFallback: isHindi ? hindiInfoFallbacks : null,
                ),
                strutStyle: isHindi
                    ? const StrutStyle(
                        fontFamily: 'Noto Sans Devanagari',
                        fontFamilyFallback: hindiInfoFallbacks,
                        fontSize: 15,
                        height: 1.26,
                        leading: 0.04,
                        forceStrutHeight: false,
                      )
                    : null,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildDestinationInfo() {
    // Use hospital data loaded from DB or fallback to selectedHospital
    final hospital = _hospital ?? widget.selectedHospital;

    // Calculate distances using progress tracking variables
    final totalKm = ((_startDistanceMeters ?? 0) / 1000.0);
    final remainingKm = (_remainingMeters / 1000.0);
    final traveledKm = (totalKm - remainingKm).clamp(0.0, totalKm);
    final percentageComplete = _progress;
    final eta = _etaMinutes;

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header with estimate on right
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  AppText(
                    'Destination',
                    style: TextStyle(
                      color: _textPrimary,
                      fontSize: 16,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  // Estimate Chip
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: _primaryColor.withValues(alpha: 
                        _isDarkMode ? 0.2 : 0.12,
                      ),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: _primaryColor.withValues(alpha: 
                          _isDarkMode ? 0.3 : 0.2,
                        ),
                      ),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.timer, color: _primaryColor, size: 14),
                        const SizedBox(width: 6),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            AppText(
                              'ETA: $eta min',
                              style: TextStyle(
                                color: _textPrimary,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            AppText(
                              '${totalKm.toStringAsFixed(1)} km',
                              style: TextStyle(
                                color: _textSecondary,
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
                  Icon(Icons.location_on, color: _emergencyRed, size: 20),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        AppText(
                          hospital?['name'] ?? 'City General Hospital',
                          style: TextStyle(
                            color: _textPrimary,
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
                            child: AppText(
                              (hospital['departments'] as List).first
                                  .toString(),
                              style: TextStyle(
                                color: _textSecondary,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        const SizedBox(height: 4),
                        AppText(
                          hospital?['address'] ?? '123 Main Street, City',
                          style: TextStyle(color: _textSecondary, fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // Distance progress bar
              const SizedBox(height: 16),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      AppText(
                        'Route Progress',
                        style: TextStyle(
                          color: _textSecondary,
                          fontSize: context.isHindi ? 13 : 12,
                          fontWeight: context.isHindi
                              ? FontWeight.w500
                              : FontWeight.w400,
                          height: context.isHindi ? 1.34 : null,
                        ),
                      ),
                      AppText(
                        '${(percentageComplete * 100).toStringAsFixed(0)}% complete',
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
                      color: _inputFill,
                      borderRadius: BorderRadius.circular(3),
                    ),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(3),
                      child: Align(
                        alignment: Alignment.centerLeft,
                        child: FractionallySizedBox(
                          widthFactor: percentageComplete.clamp(0.0, 1.0),
                          child: Container(
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: [_primaryColor, _accentCyan],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 4),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      AppText(
                        'Traveled: ${traveledKm.toStringAsFixed(1)} km',
                        style: TextStyle(color: _textSecondary, fontSize: 10),
                      ),
                      AppText(
                        'Remaining: ${remainingKm > 0 ? remainingKm.toStringAsFixed(1) : "0.0"} km',
                        style: TextStyle(color: _textSecondary, fontSize: 10),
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
    final isHindiTypography = context.isHindi;
    const hindiStatusFallbacks = <String>[
      'Hind',
      'Noto Sans Devanagari',
      'Nirmala UI',
      'Mangal',
      'sans-serif',
    ];

    return SlideTransition(
      position: _slideAnimation,
      child: FadeTransition(
        opacity: _fadeAnimation,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: _sectionCardColor,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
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
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppText(
                'Update Trip Status',
                style: TextStyle(
                  color: _textPrimary,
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
                            ? statusColor.withValues(alpha: _isDarkMode ? 0.3 : 0.14)
                            : _inputFill,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: isCurrent ? statusColor : _glassBorder,
                          width: isCurrent ? 2 : 1,
                        ),
                        boxShadow: isCurrent
                            ? [
                                BoxShadow(
                                  color: statusColor.withValues(alpha: 0.2),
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
                            constraints: const BoxConstraints(maxWidth: 40),
                            child: AnimatedContainer(
                              duration: const Duration(milliseconds: 300),
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: isCurrent ? statusColor : _glassWhite,
                              ),
                              child: Icon(
                                status['icon'],
                                color: isCurrent
                                    ? Colors.white
                                    : _textSecondary,
                                size: 20,
                              ),
                            ),
                          ),

                          const SizedBox(width: 12),

                          // Status text - Flexible
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                AppText(
                                  status['name'],
                                  style: TextStyle(
                                    color: _textPrimary,
                                    fontSize: isHindiTypography ? 16 : 15,
                                    fontWeight: isHindiTypography
                                        ? FontWeight.w700
                                        : FontWeight.w600,
                                    height: isHindiTypography ? 1.26 : null,
                                    letterSpacing: isHindiTypography
                                        ? 0.0
                                        : null,
                                    fontFamily: isHindiTypography
                                        ? 'Hind'
                                        : null,
                                    fontFamilyFallback: isHindiTypography
                                        ? hindiStatusFallbacks
                                        : null,
                                  ),
                                  strutStyle: isHindiTypography
                                      ? const StrutStyle(
                                          fontFamily: 'Hind',
                                          fontFamilyFallback:
                                              hindiStatusFallbacks,
                                          fontSize: 16,
                                          height: 1.26,
                                          leading: 0.04,
                                          forceStrutHeight: false,
                                        )
                                      : null,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                if (isCurrent)
                                  Padding(
                                    padding: const EdgeInsets.only(top: 4),
                                    child: AppText(
                                      'Current Status',
                                      style: TextStyle(
                                        color: statusColor,
                                        fontSize: 11,
                                        fontWeight: FontWeight.bold,
                                        height: isHindiTypography ? 1.26 : null,
                                        letterSpacing: isHindiTypography
                                            ? 0.0
                                            : null,
                                        fontFamily: isHindiTypography
                                            ? 'Hind'
                                            : null,
                                        fontFamilyFallback: isHindiTypography
                                            ? hindiStatusFallbacks
                                            : null,
                                      ),
                                      strutStyle: isHindiTypography
                                          ? const StrutStyle(
                                              fontFamily: 'Hind',
                                              fontFamilyFallback:
                                                  hindiStatusFallbacks,
                                              fontSize: 11,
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

                          // Check icon (only show if completed)
                          if (isCompleted) ...[
                            const SizedBox(width: 8),
                            Container(
                              constraints: const BoxConstraints(maxWidth: 24),
                              child: Icon(
                                Icons.check_circle,
                                color: _successGreen,
                                size: 22,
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
>>>>>>> 165d1e5ccfd8595f8aba0a41b2c3f5457522ca7a
                    child: Container(
                      width: double.infinity,
                      padding: const EdgeInsets.symmetric(
                        vertical: 16,
                        horizontal: 12,
<<<<<<< HEAD
                      ),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            _successGreen,
                            _successGreen.withValues(alpha: 0.8),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: _successGreen.withValues(alpha: 
                            _isDarkMode ? 0.4 : 0.3,
                          ),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _successGreen.withValues(alpha: 
                              _isDarkMode ? 0.4 : 0.28,
                            ),
                            blurRadius: 15,
                            spreadRadius: 3,
                          ),
                        ],
                      ),
=======
                      ),
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          colors: [
                            _successGreen,
                            _successGreen.withValues(alpha: 0.8),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: _successGreen.withValues(alpha: 
                            _isDarkMode ? 0.4 : 0.3,
                          ),
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _successGreen.withValues(alpha: 
                              _isDarkMode ? 0.4 : 0.28,
                            ),
                            blurRadius: 15,
                            spreadRadius: 3,
                          ),
                        ],
                      ),
>>>>>>> 165d1e5ccfd8595f8aba0a41b2c3f5457522ca7a
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Flexible(
                            child: AppText(
                              'COMPLETE TRIP ',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 14,
                                fontWeight: FontWeight.bold,
                                letterSpacing: 0.5,
                              ),
                              textAlign: TextAlign.center,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                          const SizedBox(width: 8),
<<<<<<< HEAD
                          _isCompleting
                              ? const SizedBox(
                                  width: 18,
                                  height: 18,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    valueColor:
                                        AlwaysStoppedAnimation<Color>(Colors.white),
                                  ),
                                )
                              : const Icon(
                                  Icons.arrow_forward,
                                  color: Colors.white,
                                  size: 18,
                                ),
=======
                          const Icon(
                            Icons.arrow_forward,
                            color: Colors.white,
                            size: 18,
                          ),
>>>>>>> 165d1e5ccfd8595f8aba0a41b2c3f5457522ca7a
                        ],
                      ),
                    ),
                  ),
                ),
<<<<<<< HEAD
            ],
          ),
        ),
      ),
    );
  }

  bool _isStatusCompleted(String statusName) {
    final statusIndex = _statusOptions.indexWhere(
      (s) => s['name'] == statusName,
    );
    final currentIndex = _statusOptions.indexWhere(
      (s) => s['name'] == _currentStatus,
    );

    return statusIndex < currentIndex;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _isDarkMode ? _darkBg : _lightBg,
      resizeToAvoidBottomInset: true,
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

          // 2. Animated emergency lights for RED (Original Logic)
          if (widget.emergencyType == 'RED')
            Positioned(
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
                          _emergencyRed.withValues(alpha: 
                            _pulseController.value * 0.15,
                          ),
                          _emergencyRed.withValues(alpha: 0),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 24,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _buildHeader(),
                        const SizedBox(height: 24),
                        _buildActiveTripHeader(),
                        const SizedBox(height: 24),
                        _buildDestinationInfo(),
                        const SizedBox(height: 24),
                        _buildPatientInfo(),
                        const SizedBox(height: 24),
                        _buildNavigationControls(),
                        const SizedBox(height: 24),
                        _buildStatusUpdate(),
                        const SizedBox(height: 40),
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

=======
            ],
          ),
        ),
      ),
    );
  }

  bool _isStatusCompleted(String statusName) {
    final statusIndex = _statusOptions.indexWhere(
      (s) => s['name'] == statusName,
    );
    final currentIndex = _statusOptions.indexWhere(
      (s) => s['name'] == _currentStatus,
    );

    return statusIndex < currentIndex;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _isDarkMode ? _darkBg : _lightBg,
      resizeToAvoidBottomInset: true,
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

          // 2. Animated emergency lights for RED (Original Logic)
          if (widget.emergencyType == 'RED')
            Positioned(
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
                          _emergencyRed.withValues(alpha: 
                            _pulseController.value * 0.15,
                          ),
                          _emergencyRed.withValues(alpha: 0),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 760),
                child: SingleChildScrollView(
                  physics: const BouncingScrollPhysics(),
                  child: Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 20,
                      vertical: 24,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        _buildHeader(),
                        const SizedBox(height: 24),
                        _buildActiveTripHeader(),
                        const SizedBox(height: 24),
                        _buildDestinationInfo(),
                        const SizedBox(height: 24),
                        _buildPatientInfo(),
                        const SizedBox(height: 24),
                        _buildNavigationControls(),
                        const SizedBox(height: 24),
                        _buildStatusUpdate(),
                        const SizedBox(height: 40),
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

>>>>>>> 165d1e5ccfd8595f8aba0a41b2c3f5457522ca7a
