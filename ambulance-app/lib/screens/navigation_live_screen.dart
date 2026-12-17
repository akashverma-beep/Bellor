// lib/screens/navigation_live_screen.dart
import 'dart:async';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import '../services/realtime_service.dart';
import '../services/maps_api.dart';

class NavigationLiveScreen extends StatefulWidget {
  final String tripId;
  final double hospitalLat;
  final double hospitalLng;
  final double? initialLat;
  final double? initialLng;

  const NavigationLiveScreen({
    super.key,
    required this.tripId,
    required this.hospitalLat,
    required this.hospitalLng,
    this.initialLat,
    this.initialLng,
  });

  @override
  State<NavigationLiveScreen> createState() => _NavigationLiveScreenState();
}

class _NavigationLiveScreenState extends State<NavigationLiveScreen>
    with TickerProviderStateMixin {
  final _rt = RealtimeService();

  // Clean color palette
  static const Color _dark = Color(0xFF1A1E2B);
  static const Color _cardDark = Color(0xFF242834);
  static const Color _accentBlue = Color(0xFF3B82F6);
  static const Color _success = Color(0xFF10B981);
  static const Color _textMuted = Color(0xFF9CA3AF);

  GoogleMapController? _mapController;
  bool _disposed = false;
  bool _followCamera = true;
  final Set<Marker> _markers = {};
  final Set<Polyline> _polylines = {};

  LatLng? _ambulance;
  late final LatLng _hospital;

  double _bearing = 0;
  double _speedKmph = 0;
  double _remainingMeters = 0;
  double _progress = 0;

  String _etaText = "—";
  String _distanceText = "—";
  bool _loadingRoute = false;

  Timer? _routeRefreshTimer;
  Timer? _progressTimer;

  // Animations
  late AnimationController _pulseController;

  @override
  void initState() {
    super.initState();
    _hospital = LatLng(widget.hospitalLat, widget.hospitalLng);
    _pulseController = AnimationController(
      duration: const Duration(milliseconds: 1500),
      vsync: this,
    )..repeat(reverse: true);
    
    _seedInitialLocation();
    _startLiveTracking();
    _startPeriodicUpdates();

    _routeRefreshTimer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (_ambulance != null && mounted) _fetchRoute();
    });
  }

  @override
  void dispose() {
    _disposed = true;
    _routeRefreshTimer?.cancel();
    _progressTimer?.cancel();
    _rt.stop();
    _mapController?.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  void _seedInitialLocation() {
    if (widget.initialLat != null && widget.initialLng != null) {
      _ambulance = LatLng(widget.initialLat!, widget.initialLng!);
      _updateRemainingDistance();
    }
  }

  void _updateRemainingDistance() {
    if (_ambulance == null) return;
    _remainingMeters = Geolocator.distanceBetween(
      _ambulance!.latitude,
      _ambulance!.longitude,
      _hospital.latitude,
      _hospital.longitude,
    );
    _progress = (1 - (_remainingMeters / 5000)).clamp(0.0, 1.0); // Assuming ~5km trip
  }

  void _startPeriodicUpdates() {
    _progressTimer = Timer.periodic(const Duration(seconds: 2), (_) {
      if (mounted && !_disposed && _ambulance != null) {
        _updateRemainingDistance();
        setState(() {});
      }
    });
  }

  Future<void> _startLiveTracking() async {
    try {
      await _rt.startGpsStream(
        tripId: widget.tripId,
        onLocation: (lat, lng) {
          if (!mounted || _disposed) return;

          final newLocation = LatLng(lat, lng);
          final isFirstFix = _ambulance == null;

          if (_ambulance != null) {
            _bearing = _calculateBearing(_ambulance!, newLocation);
            _speedKmph = _calculateSpeed(_ambulance!, newLocation);
          }

          _ambulance = newLocation;
          _updateRemainingDistance();
          _updateMarkers();

          setState(() {});

          if (isFirstFix) {
            _fetchRoute();
            _centerMap();
          } else if (_followCamera) {
            _animateCamera();
          }
        },
        pushToServer: true,
      );
    } catch (e) {
      debugPrint('GPS Error: $e');
    }
  }

  void _updateMarkers() {
    _markers.clear();

    if (_ambulance != null) {
      _markers.add(
        Marker(
          markerId: const MarkerId("ambulance"),
          position: _ambulance!,
          icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueRed),
          rotation: _bearing,
          flat: true,
          anchor: const Offset(0.5, 0.5),
          zIndexInt: 2,
        ),
      );
    }

    _markers.add(
      Marker(
        markerId: const MarkerId("hospital"),
        position: _hospital,
        icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueAzure),
        zIndexInt: 1,
      ),
    );
  }

  void _centerMap() {
    if (_ambulance == null || _mapController == null) return;
    
    final bounds = LatLngBounds(
      southwest: LatLng(
        min(_ambulance!.latitude, _hospital.latitude),
        min(_ambulance!.longitude, _hospital.longitude),
      ),
      northeast: LatLng(
        max(_ambulance!.latitude, _hospital.latitude),
        max(_ambulance!.longitude, _hospital.longitude),
      ),
    );
    
    _mapController!.animateCamera(CameraUpdate.newLatLngBounds(bounds, 50));
  }

  void _animateCamera() {
    if (_mapController == null || _ambulance == null) return;
    
    _mapController!.animateCamera(
      CameraUpdate.newCameraPosition(
        CameraPosition(target: _ambulance!, zoom: 16, bearing: _bearing),
      ),
    );
  }

  double _calculateBearing(LatLng from, LatLng to) {
    final lat1 = from.latitude * pi / 180;
    final lon1 = from.longitude * pi / 180;
    final lat2 = to.latitude * pi / 180;
    final lon2 = to.longitude * pi / 180;

    final dLon = lon2 - lon1;
    final y = sin(dLon) * cos(lat2);
    final x = cos(lat1) * sin(lat2) - sin(lat1) * cos(lat2) * cos(dLon);
    final bearing = atan2(y, x) * 180 / pi;

    return (bearing + 360) % 360;
  }

  double _calculateSpeed(LatLng from, LatLng to) {
    final distance = Geolocator.distanceBetween(
      from.latitude, from.longitude, to.latitude, to.longitude,
    );
    // Assuming 2 seconds between updates
    return (distance / 2) * 3.6; // km/h
  }

  Future<void> _fetchRoute() async {
    if (_ambulance == null || _loadingRoute || _disposed) return;

    setState(() => _loadingRoute = true);

    try {
      final data = await MapsApi.getRoute(
        originLat: _ambulance!.latitude,
        originLng: _ambulance!.longitude,
        destLat: _hospital.latitude,
        destLng: _hospital.longitude,
      );

      final points = _decodePolyline(data["polyline"] ?? "");
      
      if (!_disposed && mounted) {
        setState(() {
          _distanceText = data["distanceText"] ?? "—";
          _etaText = data["durationInTrafficText"] ?? data["durationText"] ?? "—";

          _polylines.clear();
          if (points.isNotEmpty) {
            _polylines.add(
              Polyline(
                polylineId: const PolylineId("route"),
                points: points,
                color: _accentBlue,
                width: 5,
              ),
            );
          }
        });
      }
    } catch (e) {
      debugPrint('Route error: $e');
    } finally {
      if (mounted && !_disposed) {
        setState(() => _loadingRoute = false);
      }
    }
  }

  List<LatLng> _decodePolyline(String encoded) {
    if (encoded.isEmpty) return [];
    
    List<LatLng> points = [];
    int index = 0, lat = 0, lng = 0;

    while (index < encoded.length) {
      int b, shift = 0, result = 0;
      do {
        b = encoded.codeUnitAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lat += (result & 1) != 0 ? ~(result >> 1) : (result >> 1);

      shift = 0;
      result = 0;
      do {
        b = encoded.codeUnitAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      lng += (result & 1) != 0 ? ~(result >> 1) : (result >> 1);

      points.add(LatLng(lat / 1E5, lng / 1E5));
    }
    return points;
  }

  @override
  Widget build(BuildContext context) {
    if (_ambulance == null) {
      return _buildLoadingScreen();
    }

    return Scaffold(
      body: Stack(
        children: [
          // Fullscreen Map
          GoogleMap(
            initialCameraPosition: CameraPosition(
              target: _ambulance!,
              zoom: 15,
            ),
            onMapCreated: (controller) {
              _mapController = controller;
              _updateMarkers();
              _centerMap();
              if (_ambulance != null) _fetchRoute();
            },
            myLocationEnabled: false,
            myLocationButtonEnabled: false,
            zoomControlsEnabled: false,
            compassEnabled: false,
            trafficEnabled: true,
            buildingsEnabled: false,
            markers: _markers,
            polylines: _polylines,
            onCameraMoveStarted: () => setState(() => _followCamera = false),
          ),

          // Top Status Bar - Modern Style
          Positioned(
            top: MediaQuery.of(context).padding.top + 8,
            left: 16,
            right: 16,
            child: Row(
              children: [
                Container(
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.1),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: IconButton(
                    icon: Icon(Icons.arrow_back, color: Colors.grey[700]),
                    onPressed: () => Navigator.pop(context),
                    constraints: const BoxConstraints.tightFor(width: 40, height: 40),
                    padding: EdgeInsets.zero,
                  ),
                ),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(25),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withValues(alpha: 0.1),
                        blurRadius: 8,
                        offset: const Offset(0, 2),
                      ),
                    ],
                  ),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: _accentBlue.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Text('🚑', style: TextStyle(fontSize: 14)),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '${_speedKmph.round()} km/h',
                        style: TextStyle(
                          color: Colors.grey[800],
                          fontWeight: FontWeight.w600,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Quick Stats Overlay - Modern Style
          Positioned(
            top: MediaQuery.of(context).padding.top + 80,
            left: 16,
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: _accentBlue.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Text('⏱️', style: TextStyle(fontSize: 16)),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _etaText,
                            style: const TextStyle(
                              color: Colors.black87,
                              fontWeight: FontWeight.bold,
                              fontSize: 18,
                            ),
                          ),
                          Text(
                            'Estimated arrival',
                            style: TextStyle(color: Colors.grey[600], fontSize: 12),
                          ),
                        ],
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: Colors.orange.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Text('📍', style: TextStyle(fontSize: 16)),
                      ),
                      const SizedBox(width: 12),
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _distanceText,
                            style: const TextStyle(
                              color: Colors.black87,
                              fontWeight: FontWeight.w600,
                              fontSize: 16,
                            ),
                          ),
                          Text(
                            'Distance remaining',
                            style: TextStyle(color: Colors.grey[600], fontSize: 12),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),

          // Bottom Delivery-Style Card
          Positioned(
            left: 16,
            right: 16,
            bottom: MediaQuery.of(context).padding.bottom + 16,
            child: Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(20),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(alpha: 0.1),
                    blurRadius: 20,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Header with ambulance icon and status
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: _accentBlue.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: const Text('🚑', style: TextStyle(fontSize: 24)),
                      ),
                      const SizedBox(width: 16),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Ambulance on the way',
                              style: TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                                color: Colors.black87,
                              ),
                            ),
                            Text(
                              'Emergency Response Unit',
                              style: TextStyle(
                                fontSize: 14,
                                color: Colors.grey[600],
                              ),
                            ),
                          ],
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        decoration: BoxDecoration(
                          color: _success.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          'EN ROUTE',
                          style: TextStyle(
                            color: _success,
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Progress bar with ambulance emoji
                  Container(
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(
                      color: Colors.grey[50],
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            const Text('🏥', style: TextStyle(fontSize: 20)),
                            Expanded(
                              child: Stack(
                                children: [
                                  Container(
                                    height: 4,
                                    decoration: BoxDecoration(
                                      color: Colors.grey[200],
                                      borderRadius: BorderRadius.circular(2),
                                    ),
                                  ),
                                  FractionallySizedBox(
                                    widthFactor: _progress,
                                    child: Container(
                                      height: 4,
                                      decoration: BoxDecoration(
                                        color: _accentBlue,
                                        borderRadius: BorderRadius.circular(2),
                                      ),
                                    ),
                                  ),
                                  Positioned(
                                    left: (_progress * (MediaQuery.of(context).size.width - 120)) - 10,
                                    top: -8,
                                    child: Container(
                                      padding: const EdgeInsets.all(4),
                                      decoration: BoxDecoration(
                                        color: _accentBlue,
                                        shape: BoxShape.circle,
                                        boxShadow: [
                                          BoxShadow(
                                            color: _accentBlue.withValues(alpha: 0.3),
                                            blurRadius: 6,
                                          ),
                                        ],
                                      ),
                                      child: const Text('🚑', style: TextStyle(fontSize: 12)),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const Text('🏥', style: TextStyle(fontSize: 20)),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          '${(_progress * 100).round()}% to destination',
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  // ETA and Distance row
                  Row(
                    children: [
                      Expanded(
                        child: _buildDeliveryStat(
                          '⏱️',
                          _etaText,
                          'ETA',
                          _accentBlue,
                        ),
                      ),
                      Container(
                        width: 1,
                        height: 40,
                        color: Colors.grey[200],
                        margin: const EdgeInsets.symmetric(horizontal: 16),
                      ),
                      Expanded(
                        child: _buildDeliveryStat(
                          '📍',
                          _distanceText,
                          'Distance',
                          Colors.orange,
                        ),
                      ),
                      Container(
                        width: 1,
                        height: 40,
                        color: Colors.grey[200],
                        margin: const EdgeInsets.symmetric(horizontal: 16),
                      ),
                      Expanded(
                        child: _buildDeliveryStat(
                          '⚡',
                          '${_speedKmph.round()} km/h',
                          'Speed',
                          _success,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),

                  // Driver info
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: Colors.grey[50],
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: _accentBlue.withValues(alpha: 0.1),
                          child: const Text('👨‍⚕️', style: TextStyle(fontSize: 20)),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Emergency Driver',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 14,
                                  color: Colors.black87,
                                ),
                              ),
                              Text(
                                'Vehicle: ${widget.tripId}',
                                style: TextStyle(
                                  fontSize: 12,
                                  color: Colors.grey[600],
                                ),
                              ),
                            ],
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.phone, color: _accentBlue),
                          onPressed: () {
                            // TODO: Implement call functionality
                          },
                          padding: EdgeInsets.zero,
                          constraints: const BoxConstraints(),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Re-center Button (when not following)
          if (!_followCamera)
            Positioned(
              right: 16,
              bottom: 280,
              child: Container(
                decoration: BoxDecoration(
                  color: _accentBlue,
                  shape: BoxShape.circle,
                  boxShadow: [
                    BoxShadow(
                      color: _accentBlue.withValues(alpha: 0.3),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: IconButton(
                  icon: const Icon(Icons.my_location, color: Colors.white),
                  onPressed: () {
                    setState(() => _followCamera = true);
                    _animateCamera();
                  },
                  constraints: const BoxConstraints.tightFor(width: 56, height: 56),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildLoadingScreen() {
    return Scaffold(
      backgroundColor: _dark,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            ScaleTransition(
              scale: _pulseController,
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: _cardDark,
                  shape: BoxShape.circle,
                ),
                child: const Text('ðŸš‘', style: TextStyle(fontSize: 48)),
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Getting location...',
              style: TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w500,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Please wait',
              style: TextStyle(color: _textMuted, fontSize: 14),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDeliveryStat(String emoji, String value, String label, Color color) {
    return Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(emoji, style: const TextStyle(fontSize: 16)),
            const SizedBox(width: 4),
            Text(
              value,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
          ],
        ),
        const SizedBox(height: 4),
        Text(
          label,
          style: TextStyle(
            fontSize: 12,
            color: Colors.grey[600],
          ),
        ),
      ],
    );
  }
}
