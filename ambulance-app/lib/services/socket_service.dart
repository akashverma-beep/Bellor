import 'package:socket_io_client/socket_io_client.dart' as IO;
import '../config/api_constants.dart';

class SocketService {
  static IO.Socket? _socket;

  static IO.Socket connect() {
    final base = ApiConstants.baseUrl.replaceFirst(RegExp(r"^https?://"), "");
    final uri = "http://$base"; // ensure websocket connects to same host:port

    _socket ??= IO.io(
      uri,
      IO.OptionBuilder()
          .setTransports(['websocket'])
          .enableReconnection()
          .build(),
    );
    return _socket!;
  }

  static void disconnect() {
    _socket?.disconnect();
    _socket = null;
  }
}
