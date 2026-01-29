import 'package:flutter/material.dart';

class PatientPlaceholderScreen extends StatelessWidget {
  final String name;
  final String role;

  const PatientPlaceholderScreen({
    super.key,
    required this.name,
    required this.role,
  });

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("Patient Home")),
      body: Center(
        child: Text(
          "Welcome $name\nRole: $role\n\nPatient screen not built yet.",
          textAlign: TextAlign.center,
        ),
      ),
    );
  }
}
