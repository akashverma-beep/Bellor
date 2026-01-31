import 'package:ambulance_app/screens/ambulance_login_screen.dart';
import 'package:ambulance_app/screens/patient_placeholder_screen.dart';
import 'package:flutter/material.dart';

void main() {
  runApp(const BellorApp());
}

class BellorApp extends StatelessWidget {
  const BellorApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BELLOR Emergency System',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0066CC),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
        fontFamily: 'Inter',
      ),
      debugShowCheckedModeBanner: false,
      home: const PatientPlaceholderScreen(name: "Rajesh Kumar", role: "Patient"),
    );
  }
}