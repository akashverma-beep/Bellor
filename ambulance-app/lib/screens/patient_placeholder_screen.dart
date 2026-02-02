import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'dart:io';

class PatientPlaceholderScreen extends StatefulWidget {
  final String name;
  final String role;

  const PatientPlaceholderScreen({
    super.key,
    required this.name,
    required this.role,
  });

  @override
  State<PatientPlaceholderScreen> createState() => _PatientPlaceholderScreenState();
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
  int _currentTabIndex = 0;

  File? _profileImage;
  bool _hasProfileImage = false;
  final ImagePicker _picker = ImagePicker();
  String _selectedGenderForEdit = 'Male';


  // Theme Colors (Matching ambulance app)
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _warningAmber = Color(0xFFFFAA33);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static final Color _glassWhite = Colors.white.withOpacity(0.08);
  static final Color _glassBorder = Colors.white.withOpacity(0.19);

  // Sample patient data
  final Map<String, dynamic> _patientData = {
    'name': 'Rajesh Kumar',
    'age': '45 years',
    'gender': 'Male',
    'hospital': 'City General Hospital',
    'admissionTime': '2026-01-25 14:30',
    'status': 'Under Treatment',
    'condition': 'Heart Attack',
    'severity': 'RED Emergency',
  };

  // Recent updates
  final List<Map<String, dynamic>> _recentUpdates = [
    {'time': '14:30', 'event': 'Patient admitted to Emergency'},
    {'time': '14:45', 'event': 'Initial examination completed'},
    {'time': '15:00', 'event': 'Moved to ICU for observation'},
    {'time': '15:30', 'event': 'Cardiologist consultation ongoing'},
  ];

  // Vitals data
  final Map<String, dynamic> _vitalsData = {
    'lastUpdated': 'Updated 5 mins ago',
    'bloodPressure': '140/90 mmHg',
    'oxygen': '95% SpO2',
    'heartRate': '88 bpm',
    'temperature': '98.6°F',
  };

  // Billing data
  final Map<String, dynamic> _billingData = {
    'admissionCharges': '₹5,000',
    'treatmentCharges': '₹15,000',
    'icuCharges': '₹8,000',
    'medicineCharges': '₹3,000',
    'totalAmount': '₹31,000',
    'paid': '₹5,000',
    'pending': '₹26,000',
    'paymentStatus': 'Partial Payment',
  };

  // Hospital data
  final Map<String, dynamic> _hospitalData = {
    'name': 'City General Hospital',
    'department': 'Emergency & Cardiology',
    'address': '123 Main Street, New Delhi',
    'contact': '+91 11 2345 6789',
  };


  // Keep only ONE _pickImageFromSource method - delete any others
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
      print('Error picking image: $e');

      // Handle different types of errors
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

// Make sure _pickProfileImage method exists and is properly defined
  Future<void> _pickProfileImage() async {
    // Show bottom sheet with options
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
                child: Text(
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
                title: Text(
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
                title: Text(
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
                  title: Text(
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
                    child: Text(
                      'CANCEL',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.8),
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


// Fallback method using network image for testing
  void _useFallbackImage() {
    // For testing purposes only - remove in production
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: _cardBg,
        title: Text(
          'Testing Mode',
          style: TextStyle(color: Colors.white),
        ),
        content: Text(
          'Using demo image for testing. In production, this would be your actual photo.',
          style: TextStyle(color: Colors.white.withOpacity(0.8)),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: Text('CANCEL', style: TextStyle(color: Colors.white.withOpacity(0.7))),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(context);
              // Use a network image as fallback
              setState(() {
                // Convert network image to file for demo
                // In real app, you would download and save the image
                _hasProfileImage = true;
                // We'll simulate it with a message
              });
              _showSnackBar('Using demo image for testing', _warningAmber);
            },
            child: Text('USE DEMO', style: TextStyle(color: _accentCyan)),
          ),
        ],
      ),
    );
  }

  void _showEditPatientDialog() {
    TextEditingController nameController = TextEditingController(text: _patientData['name']);
    TextEditingController ageController = TextEditingController(text: _patientData['age']);

    // Dialog ke liye local variable jo change track karega
    String tempGender = _patientData['gender']!;
    DateTime? tempDate;

    showDialog(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, setDialogState) {
          return _buildEditDialogContent(
            nameController,
            ageController,
            tempGender,
            null,
                () => setDialogState(() {}), // updateDialog callback
                (newValue) => tempGender = newValue, // onGenderChanged callback
          );
        },
      ),
    );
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
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(24),
      ),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(24),
          border: Border.all(
            color: _glassBorder,
            width: 1,
          ),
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
                                _primaryBlue.withOpacity(0.9),
                                _secondaryBlue.withOpacity(0.7),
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
                        Text(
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
                        color: Colors.white.withOpacity(0.7),
                        size: 24,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 8),
                Text(
                  'Update patient information below',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.8),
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
                    Text(
                      'Date of Birth',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.9),
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: () async {
                        final DateTime? pickedDate = await showDatePicker(
                          context: context,
                          initialDate: selectedDate ?? DateTime.now().subtract(const Duration(days: 365 * 45)), // Default 45 years ago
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
                                ),
                                dialogBackgroundColor: _cardBg,
                              ),
                              child: child!,
                            );
                          },
                        );

                        if (pickedDate != null && pickedDate != selectedDate) {
                          selectedDate = pickedDate;
                          // Calculate age
                          final now = DateTime.now();
                          int years = now.year - pickedDate.year;
                          int months = now.month - pickedDate.month;
                          int days = now.day - pickedDate.day;

                          if (days < 0) {
                            months--;
                            days += DateTime(pickedDate.year, pickedDate.month + 1, 0).day;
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
                          updateDialog(); // Update the dialog with new date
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
                              color: Colors.white.withOpacity(0.7),
                              size: 20,
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Text(
                                ageController.text.isEmpty
                                    ? 'Select Date of Birth'
                                    : '${_calculateDOBFromAge(ageController.text)} (${ageController.text})',
                                style: TextStyle(
                                  color: ageController.text.isEmpty
                                      ? Colors.white.withOpacity(0.5)
                                      : Colors.white,
                                  fontSize: 14,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Icon(
                              Icons.arrow_drop_down,
                              color: Colors.white.withOpacity(0.7),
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

                // Gender Dropdown
                // Gender Dropdown
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Gender',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.9),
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
                          value: selectedGender,
                          icon: Icon(Icons.arrow_drop_down, color: Colors.white.withOpacity(0.8)),
                          isExpanded: true,
                          style: const TextStyle(color: Colors.white, fontSize: 14),
                          dropdownColor: _cardBg,
                          onChanged: (String? newValue) {
                            if (newValue != null) {
                              onGenderChanged(newValue); // <--- Ye value update karega
                              updateDialog();
                              setState(() {
                                selectedGender = newValue;
                              });
                              // Ye aapka callback hai jo dialog rebuild karta hai
                              updateDialog();
                            }
                          },
                          items: <String>['Male', 'Female', 'Other']
                              .map<DropdownMenuItem<String>>((String value) {
                            return DropdownMenuItem<String>(
                              value: value,
                              child: Text(value),
                            );
                          }).toList(),
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Admission Time (Read-only)
                _buildEditField(
                  label: 'Admission Time',
                  controller: TextEditingController(text: _patientData['admissionTime']),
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
                        child: Text(
                          'CANCEL',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.7),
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
                              color: _primaryBlue.withOpacity(0.4),
                              blurRadius: 8,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: Material(
                          color: Colors.transparent,
                          child: InkWell(
                            onTap: () {
                              // Update patient data
                              setState(() {
                                _patientData['name'] = nameController.text;
                                _patientData['age'] = ageController.text;
                                _patientData['gender'] = selectedGender;
                              });
                              Navigator.pop(context);
                              _showSnackBar('✓ Patient details updated successfully', _successGreen);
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
                                    child: Text(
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
      print('Error calculating DOB: $e');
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
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.9),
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
              Icon(
                icon,
                color: Colors.white.withOpacity(0.7),
                size: 20,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextField(
                  controller: controller,
                  style: TextStyle(color: Colors.white, fontSize: 14),
                  decoration: InputDecoration(
                    border: InputBorder.none,
                    hintText: 'Enter $label',
                    hintStyle: TextStyle(color: Colors.white.withOpacity(0.5)),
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
  void _showSnackBar(String message, Color color) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          message,
          style: const TextStyle(color: Colors.white),
        ),
        backgroundColor: color,
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(12),
        ),
      ),
    );
  }

  @override
  void initState() {
    super.initState();

    // Initialize tab controller
    _tabController = TabController(length: 4, vsync: this);
    _tabController.addListener(() {
      setState(() {
        _currentTabIndex = _tabController.index;
      });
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
      CurvedAnimation(
        parent: _fadeController,
        curve: Curves.easeOutCubic,
      ),
    );

    _slideUpAnimation = Tween<Offset>(
      begin: const Offset(0, 0.1),
      end: Offset.zero,
    ).animate(
      CurvedAnimation(
        parent: _slideController,
        curve: Curves.easeOutBack,
      ),
    );

    // Start animations
    Future.delayed(const Duration(milliseconds: 300), () {
      _fadeController.forward();
      _slideController.forward();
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
                _primaryBlue.withOpacity(0.2),
                _accentCyan.withOpacity(0.1),
              ],
            ),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: _glassBorder, width: 1),
          ),
          child: Row(
            children: [
              // DP (Profile Picture) with edit option
              // In _buildHeader() method, replace the GestureDetector with:
              // In _buildHeader() method, the DP section:
              // In _buildHeader() method, the DP section:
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
                            _primaryBlue.withOpacity(0.9),
                            _secondaryBlue.withOpacity(0.7),
                          ],
                        ),
                        border: Border.all(
                          color: _accentCyan.withOpacity(0.6),
                          width: 2,
                        ),
                        boxShadow: [
                          BoxShadow(
                            color: _primaryBlue.withOpacity(0.4),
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
                          : Icon(
                        Icons.person,
                        color: Colors.white,
                        size: 30,
                      ),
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
                    Text(
                      widget.role.toUpperCase(),
                      style: const TextStyle(
                        color: Colors.white70,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 1,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      widget.name,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Viewing: ${_patientData['name']}',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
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
                  color: _emergencyRed.withOpacity(0.2),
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
            color: _cardBg.withOpacity(0.8),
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
                        Text(
                          _patientData['name']!,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          _patientData['hospital']!,
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.8),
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
                      color: _emergencyRed.withOpacity(0.2),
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
                        Text(
                          _patientData['severity']!,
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

              // Second Row: Condition and MAP button aligned
              const SizedBox(height: 12),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                crossAxisAlignment: CrossAxisAlignment.center,
                children: [
                  // Heart Attack Condition
                  Expanded(
                    child: Text(
                      _patientData['condition']!,
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.9),
                        fontSize: 16,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),

                  // MAP Button (aligned with condition text)
                  Material(
                    color: Colors.transparent,
                    borderRadius: BorderRadius.circular(20),
                    child: InkWell(
                      onTap: () {
                        // Add map navigation logic here
                        print('Map button pressed');
                      },
                      borderRadius: BorderRadius.circular(20),
                      child: Container(
                        height: 32,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              _primaryBlue.withOpacity(0.9),
                              _secondaryBlue.withOpacity(0.7),
                            ],
                          ),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: _accentCyan.withOpacity(0.6),
                            width: 1,
                          ),
                          boxShadow: [
                            BoxShadow(
                              color: _primaryBlue.withOpacity(0.3),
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
                            Text(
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
                              color: Colors.white.withOpacity(0.9),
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
              gradient: LinearGradient(
                colors: [_primaryBlue, _secondaryBlue],
              ),
              borderRadius: BorderRadius.circular(12),
            ),
            labelColor: Colors.white,
            unselectedLabelColor: Colors.white70,
            labelStyle: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.bold,
            ),
            unselectedLabelStyle: const TextStyle(
              fontSize: 12, // Changed from 13 to 12 for consistency
              fontWeight: FontWeight.w500,
            ),
            // This makes all tabs equal width
            isScrollable: false, // Important! This makes tabs distribute equally
            indicatorSize: TabBarIndicatorSize.tab, // Indicator matches tab size
            tabs: const [
              Tab(
                text: 'Overview',
                height: 40, // Fixed height for consistency
              ),
              Tab(
                text: 'Vitals',
                height: 40,
              ),
              Tab(
                text: 'Billing',
                height: 40,
              ),
              Tab(
                text: 'Hospital',
                height: 40,
              ),
            ],
            onTap: (index) {
              setState(() {
                _currentTabIndex = index;
              });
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
              color: _cardBg.withOpacity(0.6),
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
                    const Text(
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
                          print('Edit patient details clicked');
                          _showEditPatientDialog();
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
                                _primaryBlue.withOpacity(0.8),
                                _secondaryBlue.withOpacity(0.6),
                              ],
                            ),
                            borderRadius: BorderRadius.circular(12),
                            border: Border.all(
                              color: _accentCyan.withOpacity(0.4),
                              width: 1,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: _primaryBlue.withOpacity(0.3),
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
                              Text(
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
                _buildDetailRow('Name:', _patientData['name']!),
                _buildDetailRow('Age:', _patientData['age']!),
                _buildDetailRow('Gender:', _patientData['gender']!),
                _buildDetailRow('Admission Time:', _patientData['admissionTime']!),
                _buildDetailRow('Status:', _patientData['status']!),
              ],
            ),
          ),
          const SizedBox(height: 20),

          // Recent Updates Card
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withOpacity(0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Recent Updates',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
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
                            color: _primaryBlue.withOpacity(0.2),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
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
                          child: Text(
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
                }).toList(),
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
              color: _cardBg.withOpacity(0.6),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.update,
                  color: _accentCyan,
                  size: 20,
                ),
                const SizedBox(width: 8),
                Text(
                  _vitalsData['lastUpdated']!,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.8),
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
              color: _cardBg.withOpacity(0.4),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _glassBorder.withOpacity(0.5), width: 1),
            ),
            child: Text(
              'Vitals are monitored and updated by hospital staff',
              style: TextStyle(
                color: Colors.white.withOpacity(0.7),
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
              color: _cardBg.withOpacity(0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Billing Details',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 16),
                _buildBillingRow('Admission Charges:', _billingData['admissionCharges']!),
                _buildBillingRow('Treatment Charges:', _billingData['treatmentCharges']!),
                _buildBillingRow('ICU Charges:', _billingData['icuCharges']!),
                _buildBillingRow('Medicine Charges:', _billingData['medicineCharges']!),

                const SizedBox(height: 20),
                Divider(color: _glassBorder),
                const SizedBox(height: 16),

                _buildBillingRow('Total Amount:', _billingData['totalAmount']!,
                  isTotal: true,
                  color: _accentCyan,
                ),
                _buildBillingRow('Paid:', _billingData['paid']!,
                  isTotal: true,
                  color: _successGreen,
                ),
                _buildBillingRow('Pending:', _billingData['pending']!,
                  isTotal: true,
                  color: _emergencyRed,
                ),

                const SizedBox(height: 20),

                // Payment Status
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: _warningAmber.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _warningAmber, width: 1),
                  ),
                  child: Text(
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
              color: _cardBg.withOpacity(0.6),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: _glassBorder, width: 1),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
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
                    Text(
                      'Hospital Name',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _hospitalData['name']!,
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
                    Text(
                      'Department',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _hospitalData['department']!,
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
                    Text(
                      'Address',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _hospitalData['address']!,
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 20),

                // Contact
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Contact Number',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.7),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      _hospitalData['contact']!,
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
            child: Text(
              label,
              style: TextStyle(
                color: Colors.white.withOpacity(0.7),
                fontSize: 14,
              ),
            ),
          ),
          Expanded(
            child: Text(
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

  Widget _buildVitalCard(String title, String value, IconData icon, Color color, {String? subtitle}) {
    return Container(
      padding: const EdgeInsets.all(8), // Further reduced
      decoration: BoxDecoration(
        color: _cardBg.withOpacity(0.6),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _glassBorder, width: 1),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        crossAxisAlignment: CrossAxisAlignment.center,
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            padding: const EdgeInsets.all(8), // Further reduced
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: color.withOpacity(0.1),
              border: Border.all(color: color.withOpacity(0.3), width: 1.5), // Reduced
            ),
            child: Icon(
              icon,
              color: color,
              size: 18, // Further reduced
            ),
          ),
          const SizedBox(height: 6),
          Flexible(
            child: Text(
              title,
              style: TextStyle(
                color: Colors.white.withOpacity(0.8),
                fontSize: 10, // Further reduced
              ),
              textAlign: TextAlign.center,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(height: 4),
          Flexible( // Add Flexible here too
            child: Text(
              value,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 14, // Further reduced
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
              child: Text(
                subtitle,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.6),
                  fontSize: 8, // Further reduced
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

  Widget _buildBillingRow(String label, String value, {bool isTotal = false, Color? color}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withOpacity(isTotal ? 0.9 : 0.7),
              fontSize: isTotal ? 16 : 14,
              fontWeight: isTotal ? FontWeight.bold : FontWeight.normal,
            ),
          ),
          Text(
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

  Widget _buildActionButton(String text, IconData icon, Color color, {VoidCallback? onTap}) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10), // Reduced
          decoration: BoxDecoration(
            color: color.withOpacity(0.1),
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: color.withOpacity(0.3), width: 1),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min, // Add this
            children: [
              Icon(
                icon,
                color: color,
                size: 18, // Reduced
              ),
              const SizedBox(width: 6), // Reduced
              Flexible( // Wrap text in Flexible
                child: Text(
                  text,
                  style: TextStyle(
                    color: color,
                    fontSize: 12, // Reduced from 14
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
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(16),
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