import 'package:socket_io_client/socket_io_client.dart' as socket_io;
import '../config/api_constants.dart';
import 'session.dart';

class SocketService {
  static socket_io.Socket? _socket;

  static Future<socket_io.Socket> connect({String? token}) async {
    if (_socket != null) return _socket!;

    // Build socket origin that matches API protocol to avoid mixed-content blocks.
    final parsed = Uri.tryParse(ApiConstants.baseUrl);
    if (parsed == null) {
      throw Exception("Invalid API_BASE_URL for sockets");
    }

    final scheme = (parsed.scheme.isEmpty ? "https" : parsed.scheme).toLowerCase();
    final socketScheme = scheme == "https" ? "https" : "http"; // socket.io will upgrade to wss/ws
    final host = parsed.host.isNotEmpty ? parsed.host : parsed.path;
    final port = parsed.hasPort ? parsed.port : null;

    final uri = Uri(
      scheme: socketScheme,
      host: host,
      port: port,
    ).toString();

    final resolvedToken = token ?? await Session.token();

    final options = <String, dynamic>{
      'transports': ['websocket'],
      'autoConnect': true,
      'reconnection': true,
    };

    if (resolvedToken != null && resolvedToken.isNotEmpty) {
      options['auth'] = {'token': resolvedToken};
      options['extraHeaders'] = {'Authorization': 'Bearer $resolvedToken'};
    }

    _socket = socket_io.io(uri, options);
    return _socket!;
  }

  static void disconnect() {
    _socket?.disconnect();
    _socket = null;
  }
}
