import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';
import '../services/auth_api.dart';
import '../services/relative_api.dart';

import 'package:ambulance_app/widgets/app_text.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/utils/role_formatter.dart';

class PatientPlaceholderScreen extends StatefulWidget {
  final String name;
  final String role;

  const PatientPlaceholderScreen({
    super.key,
    required this.name,
    required this.role,
  });

  @override
  State<PatientPlaceholderScreen> createState() =>
      _PatientPlaceholderScreenState();
}

class _PatientPlaceholderScreenState extends State<PatientPlaceholderScreen>
    with TickerProviderStateMixin {
  // Animation Controllers
  late AnimationController _fadeController;
  late AnimationController _slideController;

  // Animations
  late Animation<double> _fadeInAnimation;
  late Animation<Offset> _slideUpAnimation;

  // Tab controller
  late TabController _tabController;

  // Current selected tab

  // API Data State - ONLY API DATA
  Map<String, dynamic>? _patientData;
  Map<String, dynamic>? _hospitalData;
  bool _loadingDash = true;
  String? _dashError;

  File? _profileImage;
  bool _hasProfileImage = false;

  // Theme Colors (Matching ambulance app)
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _warningAmber = Color(0xFFFF3366);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static final Color _glassWhite = Colors.white.withValues(alpha: 0.08);
  static final Color _glassBorder = Colors.white.withValues(alpha: 0.19);

  // Recent updates - API data nahi hai to empty rahega
  final List<Map<String, dynamic>> _recentUpdates = [];

  // Vitals data - Coming soon (backend me nahi hai)
  final Map<String, dynamic> _vitalsData = {
    'lastUpdated': 'Coming Soon',
    'bloodPressure': 'N/A',
    'oxygen': 'N/A',
    'heartRate': 'N/A',
    'temperature': 'N/A',
  };

  // Billing data - Coming soon (backend me nahi hai)
  final Map<String, dynamic> _billingData = {
    'admissionCharges': 'N/A',
    'treatmentCharges': 'N/A',
    'icuCharges': 'N/A',
    'medicineCharges': 'N/A',
    'totalAmount': 'N/A',
    'paid': 'N/A',
    'pending': 'N/A',
    'paymentStatus': 'Coming Soon',
  };

  Future<void> _loadRelativeDashboard() async {
    try {
      setState(() {
        _loadingDash = true;
        _dashError = null;
      });

      final token = await AuthApi.getToken();
      if (token == null) {
        throw Exception("Token missing, please login again");
      }

      final data = await RelativeApi.getDashboard(token);

      setState(() {
        _patientData = data["patient"] != null
            ? Map<String, dynamic>.from(data["patient"])
            : null;
        _hospitalData = data["hospital"] != null
            ? Map<String, dynamic>.from(data["hospital"])
            : null;
        _loadingDash = false;
      });
    } catch (e) {
      setState(() {
        _dashError = e.toString();
        _loadingDash = false;
      });
    }
  }

  Future<void> _pickImageFromSource(ImageSource source) async {
    try {
      final XFile? pickedFile = await ImagePicker().pickImage(
        source: source,
        maxWidth: 800,
        maxHeight: 800,
        imageQuality: 85,
      );

      if (pickedFile != null) {
        setState(() {
          _profileImage = File(pickedFile.path);
          _hasProfileImage = true;
        });
        _showSnackBar('Profile picture updated!', _successGreen);
      }
    } catch (e) {
      String errorMessage = 'Could not access image. ';

      if (e.toString().contains('permission')) {
        errorMessage += 'Please check app permissions in settings.';
      } else if (e.toString().contains('channel')) {
        errorMessage += 'App needs to be restarted.';
      } else {
        errorMessage += 'Please try again.';
      }

      _showSnackBar(errorMessage, _emergencyRed);
    }
  }

  Future<void> _pickProfileImage() async {
    showModalBottomSheet(
      context: context,
      backgroundColor: _cardBg,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Padding(
                padding: const EdgeInsets.all(16),
                child: AppText(
                  'Change Profile Picture',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
              Divider(color: _glassBorder),

              // Gallery Option
              ListTile(
                leading: Icon(Icons.photo_library, color: _accentCyan),
                title: AppText(
                  'Choose from Gallery',
                  style: TextStyle(color: Colors.white),
                ),
                onTap: () async {
                  Navigator.pop(context);
                  await _pickImageFromSource(ImageSource.gallery);
                },
              ),

              // Camera Option
              ListTile(
                leading: Icon(Icons.camera_alt, color: _accentCyan),
                title: AppText(
                  'Take a Photo',
                  style: TextStyle(color: Colors.white),
                ),
                onTap: () async {
                  Navigator.pop(context);
                  await _pickImageFromSource(ImageSource.camera);
                },
              ),

              // Remove Photo Option (if exists)
              if (_hasProfileImage && _profileImage != null)
                ListTile(
                  leading: Icon(Icons.delete, color: _emergencyRed),
                  title: AppText(
                    'Remove Photo',
                    style: TextStyle(color: _emergencyRed),
                  ),
                  onTap: () {
                    Navigator.pop(context);
                    setState(() {
                      _profileImage = null;
                      _hasProfileImage = false;
                    });
                    _showSnackBar('Profile picture removed', _warningAmber);
                  },
                ),

              Divider(color: _glassBorder),

              // Cancel Button
              Padding(
                padding: const EdgeInsets.all(8.0),
                child: SizedBox(
                  width: double.infinity,
                  child: TextButton(
                    onPressed: () => Navigator.pop(context),
                    style: TextButton.styleFrom(
                      backgroundColor: _glassWhite,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: AppText(
                      'CANCEL',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.8),
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ),
        );
      },
    );
  }

  void _showEditPatientDialog() {
    if (_patientData == null) return;

    // ✅ FIXED: Use .toString() to convert int to string
    TextEditingController nameController = TextEditingController(
      text: _patientData!['name']?.toString() ?? '',
    );

    TextEditingController ageController = TextEditingController(
      text: _patientData!['age']?.toString() ?? '',
    );

    // ✅ FIXED: Convert backend gender to proper format
    String backendGender = _patientData!['gender']?.toString() ?? '';
    String tempGender = _formatGenderFromBackend(backendGender);
    DateTime? _;

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setDialogState) {
          return _buildEditDialogContent(
            nameController,
            ageController,
            tempGender,
            null,
            () => setDialogState(() {}),
            (newValue) => tempGender = newValue,
          );
        },
      ),
    );
  }

  // Helper method to convert backend gender to proper format
  String _formatGenderFromBackend(String backendGender) {
    if (backendGender.isEmpty) return 'Male';

    // Convert to lowercase for easy comparison
    String lowerGender = backendGender.toLowerCase().trim();

    // Handle various backend formats
    if (lowerGender == 'male' || lowerGender == 'm' || lowerGender == 'males') {
      return 'Male';
    } else if (lowerGender == 'female' ||
        lowerGender == 'f' ||
        lowerGender == 'females') {
      return 'Female';
    } else if (lowerGender == 'other' ||
        lowerGender == 'o' ||
        lowerGender == 'others') {
      return 'Other';
    }

    // Default fallback
    return 'Male';
  }

  // Helper method for dropdown value matching
  String _getGenderValue(String gender) {
    if (gender.isEmpty) return 'Male';

    // Simple mapping for dropdown
    if (gender == 'Male') return 'Male';
    if (gender == 'Female') return 'Female';
    if (gender == 'Other') return 'Other';

    return 'Male';
  }

  // Separate method for dialog content to avoid duplication
  Widget _buildEditDialogContent(
    TextEditingController nameController,
    TextEditingController ageController,
    String selectedGender,
    DateTime? selectedDate,
    VoidCallback updateDialog,
    Function(String) onGenderChanged,
  ) {
    return Dialog(
      backgroundColor: _cardBg,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: _glassBorder, width: 1),
        ),
        child: SingleChildScrollView(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: LinearGradient(
                              colors: [
                                _primaryBlue.withValues(alpha: 0.9),
                                _secondaryBlue.withValues(alpha: 0.7),
                              ],
                            ),
                          ),
                          child: Icon(
                            Icons.edit_rounded,
                            color: Colors.white,
                            size: 24,
                          ),
                        ),
                        const SizedBox(width: 12),
                        AppText(
                          'Edit Patient',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 20,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ],
                    ),
                    IconButton(
                      onPressed: () => Navigator.pop(context),
                      icon: Icon(
                        Icons.close_rounded,
                        color: Colors.white.withValues(alpha: 0.7),
                        size: 24,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 8),
                AppText(
                  'Update patient information below',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontSize: 14,
                  ),
                ),

                const SizedBox(height: 24),

                // Name Field
                _buildEditField(
                  label: 'Patient Name',
                  controller: nameController,
                  icon: Icons.person_outline,
                ),
                const SizedBox(height: 16),

                // Age/Date of Birth Field
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Date of Birth',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.9),
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: () async {
                        final DateTime? pickedDate = await showDatePicker(
                          context: context,
                          initialDate:
                              selectedDate ??
                              DateTime.now().subtract(
                                const Duration(days: 365 * 45),
                              ),
                          firstDate: DateTime(1900),
                          lastDate: DateTime.now(),
                          builder: (context, child) {
                            return Theme(
                              data: ThemeData.dark().copyWith(
                                colorScheme: ColorScheme.dark(
                                  primary: _primaryBlue,
                                  onPrimary: Colors.white,
                                  surface: _cardBg,
                                  onSurface: Colors.white,
                                ), dialogTheme: DialogThemeData(backgroundColor: _cardBg),
                              ),
                              child: child!,
                            );
                          },
                        );

                        if (pickedDate != null && pickedDate != selectedDate) {
                          selectedDate = pickedDate;
                          final now = DateTime.now();
                          int years = now.year - pickedDate.year;
                          int months = now.month - pickedDate.month;
                          int days = now.day - pickedDate.day;

                          if (days < 0) {
                            months--;
                            days += DateTime(
                              pickedDate.year,
                              pickedDate.month + 1,
                              0,
                            ).day;
                          }
                          if (months < 0) {
                            years--;
                            months += 12;
                          }

                          String ageText = '$years years';
                          if (years == 0) {
                            ageText = '$months months';
                            if (months == 0) {
                              ageText = '$days days';
                            }
                          }

                          ageController.text = ageText;
                          updateDialog();
                        }
                      },
                      child: Container(
                        height: 50,
                        decoration: BoxDecoration(
                          color: _glassWhite,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: _glassBorder, width: 1),
                        ),
                        child: Row(
                          children: [
                            const SizedBox(width: 12),
                            Icon(
                              Icons.calendar_today,
                              color: Colors.white.withValues(alpha: 0.7),
                              size: 20,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: AppText(
                                ageController.text.isEmpty
                                    ? 'Select Date of Birth'
                                    : '${_calculateDOBFromAge(ageController.text)} (${ageController.text})',
                                style: TextStyle(
                                  color: ageController.text.isEmpty
                                      ? Colors.white.withValues(alpha: 0.5)
                                      : Colors.white,
                                  fontSize: 14,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Icon(
                              Icons.arrow_drop_down,
                              color: Colors.white.withValues(alpha: 0.7),
                              size: 24,
                            ),
                            const SizedBox(width: 12),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // ✅ FIXED: Gender Dropdown
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Gender',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.9),
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16),
                      decoration: BoxDecoration(
                        color: _glassWhite,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: _glassBorder, width: 1),
                      ),
                      child: DropdownButtonHideUnderline(
                        child: DropdownButton<String>(
                          // ✅ FIXED: Use helper method for proper value
                          value: _getGenderValue(selectedGender),
                          icon: Icon(
                            Icons.arrow_drop_down,
                            color: Colors.white.withValues(alpha: 0.8),
                          ),
                          isExpanded: true,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                          ),
                          dropdownColor: _cardBg,
                          onChanged: (String? newValue) {
                            if (newValue != null) {
                              onGenderChanged(newValue);
                              updateDialog();
                            }
                          },
                          // ✅ FIXED: Clean items list without duplicates
                          items: const [
                            DropdownMenuItem<String>(
                              value: 'Male',
                              child: AppText('Male'),
                            ),
                            DropdownMenuItem<String>(
                              value: 'Female',
                              child: AppText('Female'),
                            ),
                            DropdownMenuItem<String>(
                              value: 'Other',
                              child: AppText('Other'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Admission Time (Read-only)
                _buildEditField(
                  label: 'Admission Time',
                  controller: TextEditingController(
                    text: _patientData?['admissionTime']?.toString() ?? '',
                  ),
                  icon: Icons.access_time,
                  readOnly: true,
                ),

                const SizedBox(height: 32),

                // Action Buttons
                Row(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Flexible(
                      child: TextButton(
                        onPressed: () => Navigator.pop(context),
                        child: AppText(
                          'CANCEL',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.7),
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Flexible(
                      child: Container(
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [_primaryBlue, _secondaryBlue],
                          ),
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: _primaryBlue.withValues(alpha: 0.4),
                              blurRadius: 8,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Material(
                          color: Colors.transparent,
                          child: InkWell(
                            onTap: () {
                              Navigator.pop(context);
                              _showSnackBar(
                                '✓ Patient details updated successfully',
                                _successGreen,
                              );
                            },
                            borderRadius: BorderRadius.circular(12),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 20,
                                vertical: 10,
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    Icons.check_circle_outline,
                                    color: Colors.white,
                                    size: 16,
                                  ),
                                  const SizedBox(width: 6),
                                  Flexible(
                                    child: AppText(
                                      'SAVE',
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 12,
                                        fontWeight: FontWeight.bold,
                                      ),
                                      maxLines: 1,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // Helper method to calculate approximate DOB from age string
  String _calculateDOBFromAge(String ageText) {
    try {
      final now = DateTime.now();
      if (ageText.contains('years')) {
        int years = int.parse(ageText.split(' ')[0]);
        return '${now.year - years}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
      } else if (ageText.contains('months')) {
        int months = int.parse(ageText.split(' ')[0]);
        DateTime dob = DateTime(now.year, now.month - months, now.day);
        return '${dob.year}-${dob.month.toString().padLeft(2, '0')}-${dob.day.toString().padLeft(2, '0')}';
      } else if (ageText.contains('days')) {
        int days = int.parse(ageText.split(' ')[0]);
        DateTime dob = now.subtract(Duration(days: days));
        return '${dob.year}-${dob.month.toString().padLeft(2, '0')}-${dob.day.toString().padLeft(2, '0')}';
      }
    } catch (e) {
      // Silent fail
    }
    return 'Unknown';
  }

  // Helper method for edit fields
  Widget _buildEditField({
    required String label,
    required TextEditingController controller,
    required IconData icon,
    bool readOnly = false,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        AppText(
          label,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.9),
            fontSize: 14,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        Container(
          height: 50,
          decoration: BoxDecoration(
            color: _glassWhite,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            children: [
              const SizedBox(width: 12),
              Icon(icon, color: Colors.white.withValues(alpha: 0.7), size: 20),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: controller,
                  style: TextStyle(color: Colors.white, fontSize: 14),
                  decoration: InputDecoration(
                    border: InputBorder.none,
                    hintText: context.tr('Enter $label'),
                    hintStyle: const TextStyle(color: Color(0xFFE3E8F0)),
                  ),
                  readOnly: readOnly,
                ),
              ),
              const SizedBox(width: 12),
            ],
          ),
        ),
      ],
    );
  }

  // Also add this snackbar helper method if not already present
  void _showSnackBar(String message, Color _) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: AppText(message, style: const TextStyle(color: Colors.white)),
        backgroundColor: _warningAmber,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }

  @override
  void initState() {
    super.initState();

    // Initialize tab controller
    _tabController = TabController(length: 4, vsync: this);
    _tabController.addListener(() {
      setState(() {});
    });

    // Animation controllers
    _fadeController = AnimationController(
      duration: const Duration(milliseconds: 800),
      vsync: this,
    );

    _slideController = AnimationController(
      duration: const Duration(milliseconds: 1000),
      vsync: this,
    );

    // Define animations
    _fadeInAnimation = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(parent: _fadeController, curve: Curves.easeOutCubic),
    );

    _slideUpAnimation =
        Tween<Offset>(begin: const Offset(0, 0.1), end: Offset.zero).animate(
          CurvedAnimation(parent: _slideController, curve: Curves.easeOutBack),
        );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
    });

    // Load data
    WidgetsBinding.instance.addPostFrameCallback((_) async {
      await _loadRelativeDashboard();
    });
  }

  @override
  void dispose() {
    _fadeController.dispose();
    _slideController.dispose();
    _tabController.dispose();
    super.dispose();
  }

  Widget _buildHeader() {
    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: [
                _primaryBlue.withValues(alpha: 0.2),
                _accentCyan.withValues(alpha: 0.1),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            children: [
              // DP (Profile Picture) with edit option
              GestureDetector(
                onTap: _pickProfileImage,
                child: Stack(
                  children: [
                    Container(
                      width: 60,
                      height: 60,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: _hasProfileImage && _profileImage != null
                            ? null
                            : LinearGradient(
                                colors: [
                                  _primaryBlue.withValues(alpha: 0.9),
                                  _secondaryBlue.withValues(alpha: 0.7),
                                ],
                              ),
                        border: Border.all(
                          color: _accentCyan.withValues(alpha: 0.6),
                          width: 2,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _primaryBlue.withValues(alpha: 0.4),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: _hasProfileImage && _profileImage != null
                          ? ClipRRect(
                              borderRadius: BorderRadius.circular(30),
                              child: Image.file(
                                _profileImage!,
                                fit: BoxFit.cover,
                                width: 60,
                                height: 60,
                                errorBuilder: (context, error, stackTrace) {
                                  return Icon(
                                    Icons.person,
                                    color: Colors.white,
                                    size: 30,
                                  );
                                },
                              ),
                            )
                          : Icon(Icons.person, color: Colors.white, size: 30),
                    ),
                    // Edit icon overlay
                    Positioned(
                      right: 0,
                      bottom: 0,
                      child: Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: _primaryBlue,
                          border: Border.all(color: Colors.white, width: 2),
                        ),
                        child: Icon(
                          Icons.edit_rounded,
                          color: Colors.white,
                          size: 12,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    AppText(
                      formatRole(widget.role),
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 1,
                      ),
                    ),
                    const SizedBox(height: 4),
                    AppText(
                      widget.name,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    AppText(
                      'Viewing: ${_patientData?['name']?.toString() ?? 'Loading...'}',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 11,
                      ),
                    ),
                  ],
                ),
              ),
              // Red Emergency Button/Logo
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  color: _emergencyRed.withValues(alpha: 0.2),
                  border: Border.all(color: _emergencyRed, width: 1.5),
                ),
                child: const Icon(
                  Icons.emergency,
                  color: Colors.white,
                  size: 24,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildPatientInfo() {
    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          decoration: BoxDecoration(
            color: _cardBg.withValues(alpha: 0.8),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // First Row: Patient name and RED EMERGENCY badge
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // ✅ FIXED: Use .toString()
                        AppText(
                          _patientData?['name']?.toString() ?? 'Loading...',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        // ✅ FIXED: Use .toString()
                        AppText(
                          _hospitalData?['name']?.toString() ?? 'Loading...',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.8),
                            fontSize: 14,
                          ),
                        ),
                      ],
                    ),
                  ),
                  // RED EMERGENCY badge
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: _emergencyRed.withValues(alpha: 0.2),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: _emergencyRed, width: 1.5),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.emergency,
                          color: _emergencyRed,
                          size: 14,
                        ),
                        const SizedBox(width: 6),
                        // ✅ FIXED: Use .toString()
                        AppText(
                          () {
                            final severity =
                                _patientData?['severity']?.toString().trim() ??
                                '';
                            final normalized = severity.toUpperCase();
                            if (normalized == 'RED') {
                              return context.isHindi
                                  ? 'गंभीर'
                                  : 'CRITICAL';
                            }
                            if (normalized == 'GREEN') {
                              return context.isHindi
                                  ? 'सामान्य'
                                  : 'NORMAL';
                            }
                            return severity.isEmpty ? 'EMERGENCY' : severity;
                          }(),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),

              // ✅ FIXED: Second Row: Condition with Gender and Age, and MAP button aligned
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  // Condition with Gender and Age
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        AppText(
                          // ✅ FIXED: Use .toString()
                          _patientData?['condition']?.toString() ??
                              'Under Treatment',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.9),
                            fontSize: 16,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 4),
                        AppText(
                          // ✅ FIXED: Use formatted gender
                          '${_formatGenderFromBackend(_patientData?['gender']?.toString() ?? '')}, ${_patientData?['age']?.toString() ?? ''} years',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.7),
                            fontSize: 12,
                          ),
                        ),
                      ],
                    ),
                  ),

                  // MAP Button (aligned with condition text)
                  Material(
                    color: Colors.transparent,
                    borderRadius: BorderRadius.circular(20),
                    child: InkWell(
                      onTap: () {
                        // Add map navigation logic here
                      },
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        height: 32,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              _primaryBlue.withValues(alpha: 0.9),
                              _secondaryBlue.withValues(alpha: 0.7),
                            ],
                          ),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: _accentCyan.withValues(alpha: 0.6),
                            width: 1,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: _primaryBlue.withValues(alpha: 0.3),
                              blurRadius: 8,
                              offset: const Offset(0, 3),
                            ),
                          ],
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(
                              Icons.map_rounded,
                              color: Colors.white,
                              size: 14,
                            ),
                            const SizedBox(width: 6),
                            AppText(
                              'MAP',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.bold,
                                letterSpacing: 1,
                              ),
                            ),
                            const SizedBox(width: 2),
                            Icon(
                              Icons.arrow_forward_ios_rounded,
                              color: Colors.white.withValues(alpha: 0.9),
                              size: 10,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildTabBar() {
    return SlideTransition(
      position: _slideUpAnimation,
      child: FadeTransition(
        opacity: _fadeInAnimation,
        child: Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(
            color: _glassWhite,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: TabBar(
            controller: _tabController,
            indicator: BoxDecoration(
              gradient: LinearGradient(colors: [_primaryBlue, _secondaryBlue]),
              borderRadius: BorderRadius.circular(12),
            ),
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white70,
            labelStyle: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
            ),
            unselectedLabelStyle: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
            ),
            isScrollable: false,
            indicatorSize: TabBarIndicatorSize.tab,
            tabs: const [
              Tab(text: 'Overview', height: 40),
              Tab(text: 'Vitals', height: 40),
              Tab(text: 'Billing', height: 40),
              Tab(text: 'Hospital', height: 40),
            ],
            onTap: (index) {
              setState(() {});
            },
          ),
        ),
      ),
    );
  }

  Widget _buildOverviewTab() {
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Patient Details Card with Edit button
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Title with Edit button - Improved alignment
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.center,
                  children: [
                    const AppText(
                      'Patient Details',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    // Edit Button - More prominent
                    Material(
                      color: Colors.transparent,
                      borderRadius: BorderRadius.circular(12),
                      child: InkWell(
                        onTap: () {
                          if (_patientData != null) {
                            _showEditPatientDialog();
                          }
                        },
                        borderRadius: BorderRadius.circular(12),
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 14,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            gradient: LinearGradient(
                              colors: [
                                _primaryBlue.withValues(alpha: 0.8),
                                _secondaryBlue.withValues(alpha: 0.6),
                              ],
                            ),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: _accentCyan.withValues(alpha: 0.4),
                              width: 1,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: _primaryBlue.withValues(alpha: 0.3),
                                blurRadius: 8,
                                offset: const Offset(0, 3),
                              ),
                            ],
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                Icons.edit_rounded,
                                color: Colors.white,
                                size: 16,
                              ),
                              const SizedBox(width: 6),
                              AppText(
                                'EDIT',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 13,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.5,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                // ✅ FIXED: All fields use .toString()
                _buildDetailRow(
                  'Name:',
                  _patientData?['name']?.toString() ?? 'Loading...',
                ),
                _buildDetailRow(
                  'Age:',
                  _patientData?['age']?.toString() ?? 'Loading...',
                ),
                // ✅ FIXED: Use formatted gender
                _buildDetailRow(
                  'Gender:',
                  _formatGenderFromBackend(
                    _patientData?['gender']?.toString() ?? '',
                  ),
                ),
                _buildDetailRow(
                  'Admission Time:',
                  _patientData?['admissionTime']?.toString() ?? 'Loading...',
                ),
                _buildDetailRow(
                  'Status:',
                  _patientData?['status']?.toString() ?? 'Loading...',
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Recent Updates Card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const AppText(
                  'Recent Updates',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                if (_recentUpdates.isEmpty)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: _primaryBlue.withValues(alpha: 0.2),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: AppText(
                            'No updates',
                            style: const TextStyle(
                              color: _accentCyan,
                              fontSize: 12,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: AppText(
                            'No recent updates available',
                            style: const TextStyle(
                              color: Colors.white70,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      ],
                    ),
                  )
                else
                  ..._recentUpdates.map((update) {
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: _primaryBlue.withValues(alpha: 0.2),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: AppText(
                              update['time']!,
                              style: const TextStyle(
                                color: _accentCyan,
                                fontSize: 12,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: AppText(
                              update['event']!,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 14,
                              ),
                            ),
                          ),
                        ],
                      ),
                    );
                  }),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVitalsTab() {
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Last Updated Info
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Row(
              children: [
                Icon(Icons.update, color: _accentCyan, size: 20),
                const SizedBox(width: 8),
                AppText(
                  _vitalsData['lastUpdated']!,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Vitals Grid
          GridView.count(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisCount: 2,
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            childAspectRatio: 1.4,
            children: [
              _buildVitalCard(
                'Blood Pressure',
                _vitalsData['bloodPressure']!,
                Icons.monitor_heart,
                _emergencyRed,
              ),
              _buildVitalCard(
                'Oxygen',
                _vitalsData['oxygen']!,
                Icons.air,
                _successGreen,
              ),
              _buildVitalCard(
                'Heart Rate',
                _vitalsData['heartRate']!,
                Icons.favorite,
                _emergencyRed,
                subtitle: 'Beats per minute',
              ),
              _buildVitalCard(
                'Temperature',
                _vitalsData['temperature']!,
                Icons.thermostat,
                _warningAmber,
                subtitle: 'Fahrenheit',
              ),
            ],
          ),

          const SizedBox(height: 20),

          // Monitoring Info
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.4),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: _glassBorder.withValues(alpha: 0.5),
                width: 1,
              ),
            ),
            child: AppText(
              'Vitals monitoring will be available soon',
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.7),
                fontSize: 12,
                fontStyle: FontStyle.italic,
              ),
              textAlign: TextAlign.center,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBillingTab() {
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Billing Details Card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const AppText(
                  'Billing Details',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                _buildBillingRow(
                  'Admission Charges:',
                  _billingData['admissionCharges']!,
                ),
                _buildBillingRow(
                  'Treatment Charges:',
                  _billingData['treatmentCharges']!,
                ),
                _buildBillingRow('ICU Charges:', _billingData['icuCharges']!),
                _buildBillingRow(
                  'Medicine Charges:',
                  _billingData['medicineCharges']!,
                ),

                const SizedBox(height: 20),
                Divider(color: _glassBorder),
                const SizedBox(height: 16),

                _buildBillingRow(
                  'Total Amount:',
                  _billingData['totalAmount']!,
                  isTotal: true,
                  color: _accentCyan,
                ),
                _buildBillingRow(
                  'Paid:',
                  _billingData['paid']!,
                  isTotal: true,
                  color: _successGreen,
                ),
                _buildBillingRow(
                  'Pending:',
                  _billingData['pending']!,
                  isTotal: true,
                  color: _emergencyRed,
                ),

                const SizedBox(height: 20),

                // Payment Status
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: _warningAmber.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _warningAmber, width: 1),
                  ),
                  child: AppText(
                    _billingData['paymentStatus']!,
                    style: const TextStyle(
                      color: _warningAmber,
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                    textAlign: TextAlign.center,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHospitalTab() {
    return SingleChildScrollView(
      physics: const BouncingScrollPhysics(),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Hospital Information Card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withValues(alpha: 0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const AppText(
                  'Hospital Information',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 24),

                // Hospital Name
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Hospital Name',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    // ✅ FIXED: Use .toString()
                    AppText(
                      _hospitalData?['name']?.toString() ?? 'Loading...',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Department
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Department',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    // ✅ FIXED: Use .toString()
                    AppText(
                      _hospitalData?['department']?.toString() ?? 'Loading...',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Address
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Address',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    // ✅ FIXED: Use .toString()
                    AppText(
                      _hospitalData?['address']?.toString() ?? 'Loading...',
                      style: const TextStyle(color: Colors.white, fontSize: 16),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Contact
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppText(
                      'Contact Number',
                      style: TextStyle(
                        color: Colors.white.withValues(alpha: 0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    // ✅ FIXED: Use .toString()
                    AppText(
                      _hospitalData?['contact']?.toString() ?? 'Loading...',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 32),

                // Action Buttons
                Row(
                  children: [
                    Expanded(
                      child: _buildActionButton(
                        'Open in Maps',
                        Icons.map,
                        _primaryBlue,
                        onTap: () {
                          // Open maps action
                        },
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _buildActionButton(
                        'Call Hospital',
                        Icons.phone,
                        _successGreen,
                        onTap: () {
                          // Call hospital action
                        },
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 120,
            child: AppText(
              label,
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.7),
                fontSize: 14,
              ),
            ),
          ),
          Expanded(
            child: AppText(
              value,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 14,
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildVitalCard(
    String title,
    String value,
    IconData icon,
    Color color, {
    String? subtitle,
  }) {
    return Container(
      padding: const EdgeInsets.all(8),
      decoration: BoxDecoration(
        color: _cardBg.withValues(alpha: 0.6),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _glassBorder, width: 1),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.center,
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: color.withValues(alpha: 0.1),
              border: Border.all(color: color.withValues(alpha: 0.3), width: 1.5),
            ),
            child: Icon(icon, color: color, size: 18),
          ),
          const SizedBox(height: 6),
          Flexible(
            child: AppText(
              title,
              style: TextStyle(
                color: Colors.white.withValues(alpha: 0.8),
                fontSize: 10,
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(height: 4),
          Flexible(
            child: AppText(
              value,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 14,
                fontWeight: FontWeight.bold,
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 2),
            Flexible(
              child: AppText(
                subtitle,
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.6),
                  fontSize: 8,
                ),
                textAlign: TextAlign.center,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _buildBillingRow(
    String label,
    String value, {
    bool isTotal = false,
    Color? color,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          AppText(
            label,
            style: TextStyle(
              color: Colors.white.withValues(alpha: isTotal ? 0.9 : 0.7),
              fontSize: isTotal ? 16 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          AppText(
            value,
            style: TextStyle(
              color: color ?? (isTotal ? _accentCyan : Colors.white),
              fontSize: isTotal ? 18 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.w500,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButton(
    String text,
    IconData icon,
    Color color, {
    VoidCallback? onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.1),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: color.withValues(alpha: 0.3), width: 1),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, color: color, size: 18),
              const SizedBox(width: 6),
              Flexible(
                child: AppText(
                  text,
                  style: TextStyle(
                    color: color,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final pageGradient = isDark
        ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
        : <Color>[
            const Color(0xFF2D6FAE),
            const Color(0xFF4F90CB),
            const Color(0xFF78B3E2),
          ];

    // Show loading indicator
    if (_loadingDash) {
      return Scaffold(
        body: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: pageGradient,
            ),
          ),
          child: Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                CircularProgressIndicator(color: _accentCyan),
                const SizedBox(height: 20),
                AppText(
                  'Loading Patient Data...',
                  style: TextStyle(color: Colors.white, fontSize: 16),
                ),
              ],
            ),
          ),
        ),
      );
    }

    // Show error if any
    if (_dashError != null) {
      return Scaffold(
        body: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: pageGradient,
            ),
          ),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.error_outline, color: _emergencyRed, size: 60),
                  const SizedBox(height: 20),
                  AppText(
                    'Error Loading Data',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 10),
                  AppText(
                    _dashError!,
                    style: TextStyle(color: Colors.white70, fontSize: 14),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton(
                    onPressed: _loadRelativeDashboard,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _primaryBlue,
                    ),
                    child: AppText(
                      'Retry',
                      style: TextStyle(color: Colors.white),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    // Show "No Data" message if API returns empty
    if (_patientData == null) {
      return Scaffold(
        body: Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: pageGradient,
            ),
          ),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.person_off, color: _accentCyan, size: 60),
                  const SizedBox(height: 20),
                  AppText(
                    'No Patient Data Available',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 10),
                  AppText(
                    'No patient is currently assigned to you.',
                    style: TextStyle(color: Colors.white70, fontSize: 14),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 20),
                  ElevatedButton(
                    onPressed: _loadRelativeDashboard,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: _primaryBlue,
                    ),
                    child: AppText(
                      'Refresh',
                      style: TextStyle(color: Colors.white),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    // Main content when data is loaded
    return Scaffold(
      body: Stack(
        children: [
          // Background
          Container(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: pageGradient,
              ),
            ),
          ),

          // Main content
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                16, 16, 16,
                16 + MediaQuery.of(context).padding.bottom,
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Header
                  _buildHeader(),
                  const SizedBox(height: 20),

                  // Patient Info
                  _buildPatientInfo(),
                  const SizedBox(height: 20),

                  // Tab Bar
                  _buildTabBar(),
                  const SizedBox(height: 20),

                  // Tab Content
                  Expanded(
                    child: TabBarView(
                      controller: _tabController,
                      children: [
                        _buildOverviewTab(),
                        _buildVitalsTab(),
                        _buildBillingTab(),
                        _buildHospitalTab(),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

