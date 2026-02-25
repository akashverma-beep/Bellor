import 'package:socket_io_client/socket_io_client.dart' as socket_io;
import '../config/api_constants.dart';
import 'session.dart';

class SocketService {
  static socket_io.Socket? _socket;

  static Future<IO.Socket> connect({String? token}) async {
    final base = ApiConstants.baseUrl.replaceFirst(RegExp(r"^https?://"), "");
    final uri = "http://$base"; // ensure websocket connects to same host:port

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

    _socket ??= IO.io(uri, options);
    return _socket!;
  }

  static void disconnect() {
    _socket?.disconnect();
    _socket = null;
  }
}
