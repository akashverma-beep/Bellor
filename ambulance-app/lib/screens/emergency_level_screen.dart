import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'condition_selection_screen.dart';
import 'hospital_selection_screen.dart';

import 'package:ambulance_app/widgets/app_text.dart';

class EmergencyLevelScreen extends StatefulWidget {
  final Map<String, dynamic> selectedAmbulance;
  final Map<String, dynamic> selectedDriver;
  final String staffName;
  final String staffRole;

  const EmergencyLevelScreen({
    super.key,
    required this.selectedAmbulance,
    required this.selectedDriver,
    required this.staffName,
    required this.staffRole,
  });

  @override
  State<EmergencyLevelScreen> createState() => _EmergencyLevelScreenState();
}

class _EmergencyLevelScreenState extends State<EmergencyLevelScreen> {
  String? _selectedEmergencyType;
  bool _isHoveringRed = false;
  bool _isHoveringGreen = false;

  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static const Color _lightGray = Color(0xFFCCCCCC);
  static const List<String> _hindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];
  static final Color _glassBorder = Colors.white.withOpacity(0.19);

  String _emergencyDisplayLabel(String type) {
    final isHindi = Localizations.localeOf(context).languageCode == 'hi';
    if (type == 'RED') {
      return isHindi ? 'गंभीर' : 'CRITICAL';
    }
    return isHindi ? 'सामान्य' : 'NORMAL';
  }

  String _selectedEmergencyText(String type) {
    final isHindi = Localizations.localeOf(context).languageCode == 'hi';
    final label = _emergencyDisplayLabel(type);
    return isHindi ? '$label आपातकाल चुना गया' : '$label EMERGENCY SELECTED';
  }

  void _handleEmergencySelection(String type) {
    setState(() => _selectedEmergencyType = type);

    Future.delayed(const Duration(milliseconds: 200), () {
      _navigateToNextScreen(type);
    });
  }

  Future<void> _navigateToNextScreen(String type) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('emergency_type', type);

    // ignore: avoid_print
    print(
      'Emergency Data: {emergency_type: $type, ambulance_id: ${widget.selectedAmbulance['id']}, driver_id: ${widget.selectedDriver['id']}}',
    );

    if (!mounted) return;

    if (type == 'RED') {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ConditionSelectionScreen(
            emergencyType: "RED",
            selectedAmbulance: widget.selectedAmbulance,
            selectedDriver: widget.selectedDriver,
            staffName: widget.staffName,
            staffRole: widget.staffRole,
          ),
        ),
      );
      return;
    }

    // ✅ GREEN: FIRST Hospital Selection
    final Map<String, dynamic> dummyConditionForHeaderOnly = {
      'id': 'green_flow',
      'name': 'Green Flow',
      'icon': Icons.local_hospital,
      'color': _successGreen,
    };

    final selectedHospital = await Navigator.push<Map<String, dynamic>>(
      context,
      MaterialPageRoute(
        builder: (_) => HospitalSelectionScreen(
          emergencyType: "GREEN",
          condition: dummyConditionForHeaderOnly,
          selectedAmbulance: widget.selectedAmbulance,
          selectedDriver: widget.selectedDriver,
          staffName: widget.staffName,
          staffRole: widget.staffRole,
          patientData: null,
        ),
      ),
    );

    if (!mounted) return;

    // ✅ hospital selected -> now ConditionSelectionScreen (patient + condition)
    if (selectedHospital != null) {
      Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => ConditionSelectionScreen(
            emergencyType: "GREEN",
            selectedAmbulance: widget.selectedAmbulance,
            selectedDriver: widget.selectedDriver,
            staffName: widget.staffName,
            staffRole: widget.staffRole,
            selectedHospital: selectedHospital,
          ),
        ),
      );
    }
  }

  Widget _buildEmergencyCard({
    required String type,
    required Color color,
    required bool isSelected,
    required bool isHovering,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: MouseRegion(
        onEnter: (_) => setState(() {
          if (type == 'RED') {
            _isHoveringRed = true;
          } else {
            _isHoveringGreen = true;
          }
        }),
        onExit: (_) => setState(() {
          if (type == 'RED') {
            _isHoveringRed = false;
          } else {
            _isHoveringGreen = false;
          }
        }),
        child: Container(
          width: 220,
          height: 220,
          margin: const EdgeInsets.symmetric(vertical: 20),
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            gradient: RadialGradient(
              radius: 0.8,
              colors: isSelected
                  ? [
                      color.withOpacity(0.9),
                      color.withOpacity(0.6),
                      color.withOpacity(0.3),
                    ]
                  : isHovering
                  ? [
                      color.withOpacity(0.8),
                      color.withOpacity(0.5),
                      color.withOpacity(0.2),
                    ]
                  : [
                      color.withOpacity(0.7),
                      color.withOpacity(0.4),
                      color.withOpacity(0.1),
                    ],
            ),
            boxShadow: [
              BoxShadow(
                color: color.withOpacity(isSelected ? 0.6 : 0.35),
                blurRadius: isSelected ? 30 : 22,
                spreadRadius: isSelected ? 6 : 3,
                offset: const Offset(0, 10),
              ),
            ],
            border: Border.all(
              color: isSelected
                  ? Colors.white.withOpacity(0.85)
                  : Colors.white.withOpacity(0.35),
              width: isSelected ? 4 : 2,
            ),
          ),
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  type == 'RED' ? Icons.emergency : Icons.medical_services,
                  color: Colors.white,
                  size: 60,
                ),
                const SizedBox(height: 12),
                AppText(
                  _emergencyDisplayLabel(type),
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 32,
                    fontWeight: FontWeight.w800,
                    letterSpacing: Localizations.localeOf(context).languageCode ==
                            'hi'
                        ? 0.0
                        : 2,
                  ),
                ),
                if (isSelected) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.16),
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: Colors.white.withOpacity(0.7)),
                    ),
                    child: const AppText(
                      'SELECTED',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                        letterSpacing: 1,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildTitle() {
    final isHindi = Localizations.localeOf(context).languageCode == 'hi';

    return Column(
      children: [
        AppText(
          'Emergency Level',
          style: TextStyle(
            color: _lightGray,
            fontSize: 32,
            fontWeight: FontWeight.w700,
            letterSpacing: 1,
          ),
        ),
        const SizedBox(height: 10),
        Container(
          width: 200,
          height: 2,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                _emergencyRed.withOpacity(0.5),
                _successGreen.withOpacity(0.5),
              ],
            ),
          ),
        ),
        const SizedBox(height: 10),
        AppText(
          'Select Emergency Type',
          strutStyle: isHindi
              ? const StrutStyle(
                  fontFamily: 'Hind',
                  fontFamilyFallback: _hindiFontFallbacks,
                  height: 1.4,
                  leading: 0.12,
                  forceStrutHeight: false,
                )
              : null,
          style: TextStyle(
            color: isHindi ? Colors.white : Colors.white70,
            fontSize: isHindi ? 17 : 16,
            fontWeight: isHindi ? FontWeight.w600 : FontWeight.w500,
            fontFamily: isHindi ? 'Hind' : null,
            fontFamilyFallback: isHindi ? _hindiFontFallbacks : null,
            height: isHindi ? 1.4 : null,
            letterSpacing: isHindi ? 0.0 : null,
            leadingDistribution: isHindi
                ? TextLeadingDistribution.proportional
                : null,
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)],
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            // Top spacing
            const SizedBox(height: 40),

            // Title section
            _buildTitle(),

            // Main content with flexible space
            Expanded(
              child: Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    // RED Emergency Card
                    _buildEmergencyCard(
                      type: 'RED',
                      color: _emergencyRed,
                      isSelected: _selectedEmergencyType == 'RED',
                      isHovering: _isHoveringRed,
                      onTap: () => _handleEmergencySelection('RED'),
                    ),

                    const SizedBox(height: 40),

                    // GREEN Emergency Card
                    _buildEmergencyCard(
                      type: 'GREEN',
                      color: _successGreen,
                      isSelected: _selectedEmergencyType == 'GREEN',
                      isHovering: _isHoveringGreen,
                      onTap: () => _handleEmergencySelection('GREEN'),
                    ),
                  ],
                ),
              ),
            ),

            // Selected Status (at bottom)
            if (_selectedEmergencyType != null) ...[
              Container(
                margin: const EdgeInsets.only(bottom: 40),
                padding: const EdgeInsets.symmetric(
                  horizontal: 20,
                  vertical: 12,
                ),
                decoration: BoxDecoration(
                  color: _selectedEmergencyType == 'RED'
                      ? _emergencyRed.withOpacity(0.1)
                      : _successGreen.withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: _selectedEmergencyType == 'RED'
                        ? _emergencyRed
                        : _successGreen,
                    width: 1,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.check_circle,
                      color: _selectedEmergencyType == 'RED'
                          ? _emergencyRed
                          : _successGreen,
                      size: 18,
                    ),
                    const SizedBox(width: 10),
                    AppText(
                      _selectedEmergencyText(_selectedEmergencyType!),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    const SizedBox(width: 10),
                    SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: _selectedEmergencyType == 'RED'
                            ? _emergencyRed
                            : _successGreen,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
