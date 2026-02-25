import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';

import '../services/trip_api.dart';

class NavigationSimulationScreen extends StatefulWidget {
  final String tripId;
  final double hospitalLat;
  final double hospitalLng;
  final double startLat;
  final double startLng;

  const NavigationSimulationScreen({
    super.key,
    required this.tripId,
    required this.hospitalLat,
    required this.hospitalLng,
    required this.startLat,
    required this.startLng,
  });

  @override
  State<NavigationSimulationScreen> createState() =>
      _NavigationSimulationScreenState();
}

class _NavigationSimulationScreenState extends State<NavigationSimulationScreen>
    with TickerProviderStateMixin {
  GoogleMapController? _mapController;
  bool _mapReady = false;
  bool _disposed = false;
  bool _isTickInFlight = false;
  bool _showZoomControls = false;
  int _pulseFrameSkipCounter = 0;

  static const Duration _movementTick = Duration(milliseconds: 350);

  LatLng? _currentPosition;
  final List<LatLng> _routePoints = [];
  Timer? _movementTimer;
  int _routeIndex = 0;
  double _segmentProgress = 0.0;
  double _completedDistanceKm = 0.0;

  Duration _estimatedTimeRemaining = Duration.zero;
  double _totalDistanceKm = 0;
  double _distanceCoveredKm = 0;
  double _speedKmh = 42;
  double _progressValue = 0.0;

  late AnimationController _pulseAnimation;
  late Animation<double> _pulseAnimationValue;

  @override
  void initState() {
    super.initState();
    _initializeAnimations();
    _prepareRouteAndStart();
  }

  void _initializeAnimations() {
    _pulseAnimation = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);

    _pulseAnimationValue = Tween<double>(begin: 0.8, end: 1.2).animate(
      CurvedAnimation(parent: _pulseAnimation, curve: Curves.easeInOut),
    );

    // Keep pulse updates lightweight while still visibly animated.
    _pulseAnimation.addListener(() {
      if (!mounted || _disposed || !_mapReady) return;
      _pulseFrameSkipCounter = (_pulseFrameSkipCounter + 1) % 4;
      if (_pulseFrameSkipCounter != 0) return;
      setState(() {});
    });
  }

  @override
  void dispose() {
    _disposed = true;
    _movementTimer?.cancel();
    _mapController?.dispose();
    _pulseAnimation.dispose();
    super.dispose();
  }

  Future<void> _prepareRouteAndStart() async {
    final start = LatLng(widget.startLat, widget.startLng);
    final hospital = LatLng(widget.hospitalLat, widget.hospitalLng);

    _routePoints.clear();
    _routePoints.addAll(_generateRoute(start, hospital));

    if (_routePoints.length < 2) {
      _routePoints
        ..clear()
        ..add(start)
        ..add(hospital);
    }

    _routeIndex = 0;
    _currentPosition = _routePoints.first;
    _totalDistanceKm = _calculateDistance(
      start.latitude,
      start.longitude,
      hospital.latitude,
      hospital.longitude,
    );
    _completedDistanceKm = 0.0;
    _segmentProgress = 0.0;
    _distanceCoveredKm = 0;
    _progressValue = _totalDistanceKm <= 0 ? 1.0 : 0.0;
    _updateEtaFromRemainingDistance(_totalDistanceKm);

    if (mounted) setState(() {});

    // Push first point
    _pushGpsSafe(start.latitude, start.longitude);
    _startMovement();
  }

  List<LatLng> _generateRoute(LatLng start, LatLng end) {
    final directKm = _calculateDistance(
      start.latitude,
      start.longitude,
      end.latitude,
      end.longitude,
    );

    final steps = (directKm * 15).round().clamp(30, 150).toInt();
    final points = <LatLng>[];

    // Add some curve to make route look natural
    for (int i = 0; i <= steps; i++) {
      final t = i / steps;
      // Add slight curve using sine wave
      final offset = sin(t * pi) * 0.001; // Small lateral offset
      points.add(
        LatLng(
          start.latitude + (end.latitude - start.latitude) * t,
          start.longitude + (end.longitude - start.longitude) * t + offset,
        ),
      );
    }
    return points;
  }

  void _startMovement() {
    _movementTimer?.cancel();
    if (_routePoints.length < 2) return;

    _movementTimer = Timer.periodic(_movementTick, (timer) async {
      if (_isTickInFlight) return;
      _isTickInFlight = true;

      try {
        if (_disposed || !mounted) return;
        if (_routeIndex >= _routePoints.length - 1) {
          _handleDestinationReached();
          return;
        }

        final currentPoint = _routePoints[_routeIndex];
        final nextPoint = _routePoints[_routeIndex + 1];

        final segmentKm = _calculateDistance(
          currentPoint.latitude,
          currentPoint.longitude,
          nextPoint.latitude,
          nextPoint.longitude,
        );

        if (_segmentProgress == 0.0) {
          _speedKmh = 35 + Random().nextDouble() * 25; // 35-60 km/h
        }

        final tickHours = _movementTick.inMilliseconds / 3600000.0;
        final progressDelta = segmentKm <= 0
            ? 1.0
            : (_speedKmh * tickHours) / segmentKm;
        final nextProgress = (_segmentProgress + progressDelta).clamp(0.0, 1.0);
        final interpolatedPoint = _interpolateLatLng(
          currentPoint,
          nextPoint,
          nextProgress,
        );

        final coveredKm = _completedDistanceKm + (segmentKm * nextProgress);
        final safeCoveredKm = min(_totalDistanceKm, coveredKm);
        final remainingKm = max(0.0, _totalDistanceKm - safeCoveredKm);

        if (_disposed || !mounted) return;

        setState(() {
          _segmentProgress = nextProgress;
          _currentPosition = interpolatedPoint;
          _distanceCoveredKm = safeCoveredKm;
          _progressValue = _totalDistanceKm <= 0
              ? 1.0
              : (_distanceCoveredKm / _totalDistanceKm).clamp(0.0, 1.0);
          _updateEtaFromRemainingDistance(remainingKm);
        });

        if (_mapReady && !_disposed) {
          _mapController?.moveCamera(CameraUpdate.newLatLng(interpolatedPoint));
        }

        if (nextProgress >= 1.0) {
          _completedDistanceKm = min(
            _totalDistanceKm,
            _completedDistanceKm + segmentKm,
          );
          _segmentProgress = 0.0;
          _routeIndex++;
          await _pushGpsSafe(nextPoint.latitude, nextPoint.longitude);
        }
      } finally {
        _isTickInFlight = false;
      }
    });
  }

  LatLng _interpolateLatLng(LatLng start, LatLng end, double t) {
    final clampedT = t.clamp(0.0, 1.0);
    return LatLng(
      start.latitude + (end.latitude - start.latitude) * clampedT,
      start.longitude + (end.longitude - start.longitude) * clampedT,
    );
  }

  Future<void> _pushGpsSafe(double lat, double lng) async {
    try {
      await TripApi.pushGps(tripId: widget.tripId, lat: lat, lng: lng);
    } catch (_) {
      // Silent fail for simulation
    }
  }

  void _updateEtaFromRemainingDistance(double remainingKm) {
    if (remainingKm <= 0) {
      _estimatedTimeRemaining = Duration.zero;
      return;
    }

    final safeSpeed = _speedKmh.clamp(20.0, 80.0);
    final etaSeconds = ((remainingKm / safeSpeed) * 3600).ceil();
    _estimatedTimeRemaining = Duration(seconds: max(1, etaSeconds));
  }

  double _calculateDistance(
    double lat1,
    double lon1,
    double lat2,
    double lon2,
  ) {
    const r = 6371.0;
    final dLat = _degToRad(lat2 - lat1);
    final dLon = _degToRad(lon2 - lon1);

    final a =
        sin(dLat / 2) * sin(dLat / 2) +
        cos(_degToRad(lat1)) *
            cos(_degToRad(lat2)) *
            sin(dLon / 2) *
            sin(dLon / 2);

    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    return r * c;
  }

  double _degToRad(double deg) => deg * (pi / 180.0);

  void _handleDestinationReached() {
    if (_disposed) return;
    _movementTimer?.cancel();

    final dest = LatLng(widget.hospitalLat, widget.hospitalLng);
    _pushGpsSafe(dest.latitude, dest.longitude);

    if (_disposed || !mounted) return;

    setState(() {
      _currentPosition = dest;
      _distanceCoveredKm = _totalDistanceKm;
      _progressValue = 1.0;
      _estimatedTimeRemaining = Duration.zero;
    });

    showModalBottomSheet(
      context: context,
      isDismissible: false,
      enableDrag: false,
      backgroundColor: Colors.transparent,
      builder: (context) => Container(
        decoration: const BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.only(
            topLeft: Radius.circular(24),
            topRight: Radius.circular(24),
          ),
        ),
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 60,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.grey.shade300,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.green.shade50,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.check_circle,
                color: Colors.green.shade600,
                size: 48,
              ),
            ),
            const SizedBox(height: 20),
            const Text(
              'Destination Reached!',
              style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              'Ambulance has arrived at the hospital',
              style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
            ),
            const SizedBox(height: 24),
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: () {
                  Navigator.pop(context);
                  Navigator.pop(context);
                },
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green.shade600,
                  foregroundColor: Colors.white,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                  ),
                ),
                child: const Text(
                  'Complete Trip',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _formatDuration(Duration duration) {
    if (duration.inHours > 0) {
      return '${duration.inHours}h ${duration.inMinutes.remainder(60)}m';
    } else if (duration.inMinutes > 0) {
      return '${duration.inMinutes}m';
    } else {
      return '${duration.inSeconds}s';
    }
  }

  void _toggleZoomControls() {
    setState(() {
      _showZoomControls = !_showZoomControls;
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_currentPosition == null || _routePoints.isEmpty) {
      return Scaffold(
        backgroundColor: Colors.white,
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 80,
                height: 80,
                decoration: BoxDecoration(
                  color: Colors.red.shade50,
                  shape: BoxShape.circle,
                ),
                child: const Padding(
                  padding: EdgeInsets.all(20),
                  child: CircularProgressIndicator(
                    strokeWidth: 3,
                    valueColor: AlwaysStoppedAnimation<Color>(Colors.red),
                  ),
                ),
              ),
              const SizedBox(height: 24),
              const Text(
                'Preparing Route',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
              ),
              const SizedBox(height: 8),
              Text(
                'Calculating best path to hospital...',
                style: TextStyle(fontSize: 14, color: Colors.grey.shade600),
              ),
            ],
          ),
        ),
      );
    }

    final coveredCount = (_routeIndex + 1).clamp(1, _routePoints.length);
    final coveredRoute = List<LatLng>.from(
      _routePoints.sublist(0, coveredCount),
    );
    if (_currentPosition != null &&
        (coveredRoute.isEmpty || coveredRoute.last != _currentPosition)) {
      coveredRoute.add(_currentPosition!);
    }

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: Container(
          margin: const EdgeInsets.all(8),
          decoration: BoxDecoration(
            color: Colors.white,
            shape: BoxShape.circle,
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.1),
                blurRadius: 8,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: IconButton(
            icon: const Icon(Icons.arrow_back, color: Colors.black87),
            onPressed: () => Navigator.pop(context),
          ),
        ),
        actions: [
          Container(
            margin: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(20),
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withValues(alpha: 0.1),
                  blurRadius: 8,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
            child: Material(
              color: Colors.transparent,
              child: InkWell(
                onTap: _toggleZoomControls,
                borderRadius: BorderRadius.circular(20),
                child: Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 8,
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                        _showZoomControls ? Icons.zoom_out_map : Icons.map,
                        color: Colors.red.shade600,
                        size: 18,
                      ),
                      const SizedBox(width: 4),
                      Text(
                        _showZoomControls ? 'Hide Controls' : 'Show Controls',
                        style: TextStyle(
                          color: Colors.red.shade600,
                          fontWeight: FontWeight.w500,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
      body: Stack(
        children: [
          // Map
          GoogleMap(
            initialCameraPosition: CameraPosition(
              target: _currentPosition!,
              zoom: 15,
            ),
            onMapCreated: (controller) {
              _mapController = controller;
              _mapReady = true;
            },
            myLocationEnabled: false,
            myLocationButtonEnabled: false,
            zoomControlsEnabled: _showZoomControls,
            compassEnabled: true,
            mapToolbarEnabled: false,
            markers: {
              // Ambulance marker with animation
              Marker(
                markerId: const MarkerId('ambulance'),
                position: _currentPosition!,
                icon: BitmapDescriptor.defaultMarkerWithHue(
                  BitmapDescriptor.hueRed,
                ),
                anchor: const Offset(0.5, 0.5),
                rotation: _calculateBearing(),
              ),
              // Hospital marker
              Marker(
                markerId: const MarkerId('hospital'),
                position: LatLng(widget.hospitalLat, widget.hospitalLng),
                infoWindow: const InfoWindow(title: 'Hospital'),
                icon: BitmapDescriptor.defaultMarkerWithHue(
                  BitmapDescriptor.hueBlue,
                ),
              ),
            },
            polylines: {
              // Full route
              Polyline(
                polylineId: const PolylineId('route'),
                points: _routePoints,
                color: Colors.grey.shade300,
                width: 4,
              ),
              // Covered route
              Polyline(
                polylineId: const PolylineId('covered_route'),
                points: coveredRoute,
                color: Colors.green,
                width: 6,
              ),
            },
            circles: {
              Circle(
                circleId: const CircleId('ambulance_pulse'),
                center: _currentPosition!,
                radius: 48 * _pulseAnimationValue.value,
                fillColor: Colors.red.withValues(alpha: 0.14),
                strokeColor: Colors.red.withValues(alpha: 0.32),
                strokeWidth: 2,
              ),
            },
          ),

          // Zoom controls (optional)
          if (_showZoomControls)
            Positioned(
              right: 16,
              bottom: 160,
              child: Column(
                children: [
                  FloatingActionButton.small(
                    heroTag: 'zoom_in',
                    onPressed: () {
                      _mapController?.animateCamera(CameraUpdate.zoomIn());
                    },
                    backgroundColor: Colors.white,
                    foregroundColor: Colors.red.shade600,
                    elevation: 4,
                    child: const Icon(Icons.add),
                  ),
                  const SizedBox(height: 8),
                  FloatingActionButton.small(
                    heroTag: 'zoom_out',
                    onPressed: () {
                      _mapController?.animateCamera(CameraUpdate.zoomOut());
                    },
                    backgroundColor: Colors.white,
                    foregroundColor: Colors.red.shade600,
                    elevation: 4,
                    child: const Icon(Icons.remove),
                  ),
                ],
              ),
            ),

          // Top progress bar
          Positioned(
            top: 0,
            left: 0,
            right: 0,
            child: Container(
              height: 4,
              color: Colors.grey.shade200,
              child: FractionallySizedBox(
                alignment: Alignment.centerLeft,
                widthFactor: _progressValue,
                child: Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [Colors.orange, Colors.green.shade600],
                    ),
                  ),
                ),
              ),
            ),
          ),

          // Main stats card (Zomato/Swiggy style)
          Positioned(
            top: 90,
            left: 16,
            right: 16,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 20,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // ETA and speed
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        // ETA
                        Expanded(
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: Colors.orange.shade50,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  Icons.timer,
                                  color: Colors.orange.shade700,
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'ETA',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey.shade600,
                                    ),
                                  ),
                                  Text(
                                    _formatDuration(_estimatedTimeRemaining),
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),

                        // Speed
                        Expanded(
                          child: Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: Colors.blue.shade50,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: Icon(
                                  Icons.speed,
                                  color: Colors.blue.shade700,
                                  size: 20,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Speed',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey.shade600,
                                    ),
                                  ),
                                  Text(
                                    '${_speedKmh.toStringAsFixed(0)} km/h',
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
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

                  Divider(height: 1, color: Colors.grey.shade200),

                  // Distance info
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.green.shade50,
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Icon(
                            Icons.route,
                            color: Colors.green.shade700,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Distance Remaining',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey.shade600,
                                ),
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  Text(
                                    '${max(0, _totalDistanceKm - _distanceCoveredKm).toStringAsFixed(1)} km',
                                    style: const TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  const SizedBox(width: 8),
                                  Text(
                                    '| ${_distanceCoveredKm.toStringAsFixed(1)} km covered',
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: Colors.grey.shade600,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              LinearProgressIndicator(
                                value: _progressValue,
                                backgroundColor: Colors.grey.shade200,
                                valueColor: AlwaysStoppedAnimation<Color>(
                                  _progressValue > 0.8
                                      ? Colors.green
                                      : Colors.orange,
                                ),
                                minHeight: 6,
                                borderRadius: BorderRadius.circular(3),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Bottom pickup/drop info
          Positioned(
            left: 16,
            right: 16,
            bottom: 16,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 20,
                    offset: const Offset(0, 5),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // Pickup
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: Colors.green,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'PICKUP',
                                style: TextStyle(
                                  fontSize: 10,
                                  color: Colors.grey.shade500,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${widget.startLat.toStringAsFixed(5)}, ${widget.startLng.toStringAsFixed(5)}',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w500,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  Divider(height: 1, color: Colors.grey.shade200),

                  // Drop
                  Padding(
                    padding: const EdgeInsets.all(16),
                    child: Row(
                      children: [
                        Container(
                          width: 8,
                          height: 8,
                          decoration: const BoxDecoration(
                            color: Colors.red,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'DROP - HOSPITAL',
                                style: TextStyle(
                                  fontSize: 10,
                                  color: Colors.grey.shade500,
                                  letterSpacing: 0.5,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                '${widget.hospitalLat.toStringAsFixed(5)}, ${widget.hospitalLng.toStringAsFixed(5)}',
                                style: const TextStyle(
                                  fontSize: 13,
                                  fontWeight: FontWeight.w500,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  double _calculateBearing() {
    if (_currentPosition == null || _routeIndex >= _routePoints.length - 1) {
      return 0;
    }

    final current = _currentPosition!;
    final next = _routePoints[_routeIndex + 1];

    final lat1 = _degToRad(current.latitude);
    final lon1 = _degToRad(current.longitude);
    final lat2 = _degToRad(next.latitude);
    final lon2 = _degToRad(next.longitude);

    final dLon = lon2 - lon1;

    final y = sin(dLon) * cos(lat2);
    final x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon);
    var bearing = atan2(y, x);

    bearing = _radToDeg(bearing);
    return (bearing + 360) % 360;
  }

  double _radToDeg(double rad) => rad * (180.0 / pi);
}

