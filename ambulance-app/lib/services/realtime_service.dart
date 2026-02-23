// lib/services/realtime_service.dart
import 'dart:async';
import 'package:geolocator/geolocator.dart';
import 'trip_api.dart';

class RealtimeService {
  StreamSubscription<Position>? _sub;

  Future<void> startGpsStream({
    required String tripId,
    required void Function(double lat, double lng) onLocation,
    bool pushToServer = true,
  }) async {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      throw Exception("Location services are disabled");
    }

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied ||
        permission == LocationPermission.deniedForever) {
      throw Exception("Location permission denied");
    }

    final current = await Geolocator.getCurrentPosition(
      desiredAccuracy: LocationAccuracy.high,
    );
    onLocation(current.latitude, current.longitude);
    if (pushToServer) {
      try {
        await TripApi.pushGps(
          tripId: tripId,
          lat: current.latitude,
          lng: current.longitude,
        );
      } catch (_) {}
    }

    _sub?.cancel();
    _sub =
        Geolocator.getPositionStream(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.high,
            distanceFilter: 8, // 8 meters
          ),
        ).listen(
          (pos) async {
            onLocation(pos.latitude, pos.longitude);

            if (pushToServer) {
              try {
                await TripApi.pushGps(
                  tripId: tripId,
                  lat: pos.latitude,
                  lng: pos.longitude,
                );
              } catch (_) {}
            }
          },
          onError: (error) {
            // Keep stream resilient; caller can restart if needed.
          },
        );
  }

  Future<void> stop() async {
    await _sub?.cancel();
    _sub = null;
  }
}
