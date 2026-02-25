import 'package:socket_io_client/socket_io_client.dart' as socket_io;
import '../config/api_constants.dart';

class SocketService {
  static socket_io.Socket? _socket;

  static socket_io.Socket connect() {
    final base = ApiConstants.baseUrl.replaceFirst(RegExp(r"^https?://"), "");
    final uri = "http://$base"; // ensure websocket connects to same host:port

    _socket ??= socket_io.io(
      uri,
      socket_io.OptionBuilder()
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
