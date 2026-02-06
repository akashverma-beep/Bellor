import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'condition_selection_screen.dart';
import 'hospital_selection_screen.dart';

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

  // Theme Colors
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static const Color _lightGray = Color(0xFFCCCCCC);
  static final Color _glassBorder = Colors.white.withOpacity(0.19);

  void _handleEmergencySelection(String type) {
    setState(() {
      _selectedEmergencyType = type;
    });

    Future.delayed(const Duration(milliseconds: 300), () {
      _navigateToNextScreen(type);
    });
  }

  void _navigateToNextScreen(String type) async {
    // Save emergency type to SharedPreferences
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('emergency_type', type);

    // Prepare data for API call (optional - for future use)
    final emergencyData = {
      'emergency_type': type,
      'ambulance_id': widget.selectedAmbulance['id'],
      'driver_id': widget.selectedDriver['id'],
      'staff_name': widget.staffName,
      'staff_role': widget.staffRole,
      'timestamp': DateTime.now().toIso8601String(),
    };

    print('Emergency Data: $emergencyData'); // Debug ke liye

    if (mounted) {
      if (type == 'RED') {
        // RED Emergency: ConditionSelectionScreen
        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => ConditionSelectionScreen(
              emergencyType: type,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
            ),
          ),
        );
      } else {
        // GREEN Emergency: Directly HospitalSelectionScreen
        // Create a default condition for GREEN emergencies
        final Map<String, dynamic> defaultCondition = {
          'name': 'General Emergency',
          'icon': Icons.medical_services,
          'severity': 'low',
          'description': 'Non-critical condition requiring medical attention',
          'color': _successGreen,
        };

        Navigator.push(
          context,
          MaterialPageRoute(
            builder: (context) => HospitalSelectionScreen(
              emergencyType: type,
              condition: defaultCondition,
              selectedAmbulance: widget.selectedAmbulance,
              selectedDriver: widget.selectedDriver,
              staffName: widget.staffName,
              staffRole: widget.staffRole,
            ),
          ),
        );
      }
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
              center: Alignment.center,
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
            boxShadow: isSelected
                ? [
              BoxShadow(
                color: color.withOpacity(0.6),
                blurRadius: 30,
                spreadRadius: 5,
              ),
              BoxShadow(
                color: color.withOpacity(0.4),
                blurRadius: 20,
                spreadRadius: 3,
              ),
            ]
                : isHovering
                ? [
              BoxShadow(
                color: color.withOpacity(0.4),
                blurRadius: 25,
                spreadRadius: 5,
                offset: const Offset(0, 8),
              ),
            ]
                : [
              BoxShadow(
                color: color.withOpacity(0.3),
                blurRadius: 20,
                spreadRadius: 3,
                offset: const Offset(0, 5),
              ),
            ],
            border: Border.all(
              color: isSelected
                  ? Colors.white.withOpacity(0.8)
                  : isHovering
                  ? Colors.white.withOpacity(0.6)
                  : color.withOpacity(0.5),
              width: isSelected ? 4 : isHovering ? 3 : 2,
            ),
          ),
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                // Emergency Icon
                Icon(
                  type == 'RED' ? Icons.emergency : Icons.medical_services,
                  color: Colors.white,
                  size: 60,
                  shadows: [
                    Shadow(
                      color: Colors.black.withOpacity(0.5),
                      blurRadius: 10,
                    ),
                  ],
                ),
                const SizedBox(height: 15),

                // Emergency Type Text
                Text(
                  type,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 40,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 2,
                    shadows: [
                      Shadow(
                        color: Colors.black.withOpacity(0.5),
                        blurRadius: 10,
                        offset: const Offset(2, 2),
                      ),
                    ],
                  ),
                ),

                // Selected indicator
                if (isSelected) ...[
                  const SizedBox(height: 10),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 15,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(15),
                      border: Border.all(color: Colors.white.withOpacity(0.8)),
                    ),
                    child: const Text(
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
    return Column(
      children: [
        // Main Title
        Text(
          'Emergency Level',
          style: TextStyle(
            color: _lightGray,
            fontSize: 32,
            fontWeight: FontWeight.w700,
            letterSpacing: 1,
          ),
        ),

        const SizedBox(height: 10),

        // Divider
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

        // Subtitle
        Text(
          'Select Emergency Type',
          style: TextStyle(
            color: Colors.white70,
            fontSize: 16,
            fontWeight: FontWeight.w500,
          ),
        ),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          // Background
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  _darkBg,
                  const Color(0xFF0D1B2A),
                  const Color(0xFF1B263B),
                ],
              ),
            ),
          ),

          // Main content
          Center(
            child: Container(
              width: 600,
              padding: const EdgeInsets.all(40),
              decoration: BoxDecoration(
                color: _cardBg.withOpacity(0.9),
                borderRadius: BorderRadius.circular(25),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.4),
                    blurRadius: 30,
                    spreadRadius: 5,
                    offset: const Offset(0, 15),
                  ),
                ],
                border: Border.all(
                  color: _glassBorder,
                  width: 1,
                ),
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  // Title
                  _buildTitle(),
                  const SizedBox(height: 40),

                  // RED Emergency Card
                  _buildEmergencyCard(
                    type: 'RED',
                    color: _emergencyRed,
                    isSelected: _selectedEmergencyType == 'RED',
                    isHovering: _isHoveringRed,
                    onTap: () => _handleEmergencySelection('RED'),
                  ),

                  const SizedBox(height: 30),

                  // GREEN Emergency Card
                  _buildEmergencyCard(
                    type: 'GREEN',
                    color: _successGreen,
                    isSelected: _selectedEmergencyType == 'GREEN',
                    isHovering: _isHoveringGreen,
                    onTap: () => _handleEmergencySelection('GREEN'),
                  ),

                  // Selected Status
                  if (_selectedEmergencyType != null) ...[
                    const SizedBox(height: 30),
                    Container(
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
                          Text(
                            '${_selectedEmergencyType!} Emergency Selected',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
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
          ),
        ],
      ),
    );
  }
}