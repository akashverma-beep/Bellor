import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ambulance_app/screens/ambulance_login_screen.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  // Language state
  bool _isHindi = false;

  // Carousel state
  final PageController _pageController = PageController();
  int _currentPage = 0;

  // Timer for auto-slide
  late Timer _timer;

  // Bottom Navigation state
  int _selectedIndex = 0;

  // BELLOR Theme Colors
  static const Color _primaryBlue = Color(0xFF0066CC);
  static const Color _secondaryBlue = Color(0xFF0099FF);
  static const Color _accentCyan = Color(0xFF00D4FF);
  static const Color _emergencyRed = Color(0xFFFF3366);
  static const Color _successGreen = Color(0xFF00CC88);
  static const Color _darkBg = Color(0xFF0A192F);
  static const Color _cardBg = Color(0xFF112240);
  static final Color _glassWhite = Colors.white.withOpacity(0.08);

  // Text strings based on language
  String get _title => _isHindi ? 'बेल्लोर आपातकालीन चिकित्सा सेवाएं' : 'BELLOR Emergency Medical Services';
  String get _helplineText => _isHindi ? 'इमरजेंसी हेल्पलाइन नंबर' : 'Emergency Helpline No.';
  String get _helplineNumber => '+91 9009110048';
  String get _supportEmail => 'ambsevainfo@gmail.com';
  String get _languagesText => _isHindi ? 'समर्थित भाषाएं' : 'Languages Supported';
  String get _languages => _isHindi ? 'अंग्रेजी और हिंदी' : 'English and Hindi';
  String get _loginButtonText => _isHindi ? 'लॉगिन' : 'LOGIN';
  String get _section1Title => _isHindi ? 'सेवाएं' : 'Services';
  String get _section2Title => _isHindi ? 'नवीनतम समाचार' : 'Latest News';
  String get _section3Title => _isHindi ? 'स्वास्थ्य कैलेंडर' : 'Health Calendar';
  String get _newsDate1 => _isHindi ? '20 जनवरी 2026' : 'Jan 20 2026';
  String get _newsTitle1 => _isHindi ?
  'केंद्रीय एम्बुलेस सेवाएं: सभी जिला एम्बुलेस के लिए नई बीपीएस ट्रैकिंग प्रणाली शाम की गई।' :
  'Central Ambulance Services: New GPS tracking system implemented for all district ambulances.';
  String get _newsDate2 => _isHindi ? '18 जनवरी 2026' : 'Jan 18 2026';
  String get _newsTitle2 => _isHindi ?
  'इंदिरा गति रूकने के मामलों के लिए आवश्यकता पत्रिके का प्रोटोकॉल अपडेट किया गया।' :
  'Protocol updated for handling cardiac arrest cases with required documentation.';
  String get _pdfView => _isHindi ? 'देखें' : 'View';
  String get _calendarText => _isHindi ? 'आज कोई इवेंट शेड्यूल नहीं है' : 'No events scheduled today';

  // Service Items for carousel
  final List<ServiceItem> _serviceItems = [
    ServiceItem(
      title: 'Emergency Ambulance',
      icon: Icons.local_hospital,
      color: _emergencyRed,
    ),
    ServiceItem(
      title: 'Medical Support',
      icon: Icons.medical_services,
      color: _primaryBlue,
    ),
    ServiceItem(
      title: '24/7 Helpline',
      icon: Icons.support_agent,
      color: _successGreen,
    ),
  ];

  @override
  void initState() {
    super.initState();
    // Start auto-slide timer
    _startAutoSlide();

    // Hide system UI overlays (optional)
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  }

  @override
  void dispose() {
    _pageController.dispose();
    _timer.cancel();
    super.dispose();
  }

  void _startAutoSlide() {
    _timer = Timer.periodic(const Duration(seconds: 3), (timer) {
      if (_pageController.hasClients) {
        int nextPage;

        if (_currentPage < _serviceItems.length - 1) {
          nextPage = _currentPage + 1;
        } else {
          nextPage = 0; // Directly go to first page
        }

        // Use jumpToPage for instant transition when going from last to first
        if (_currentPage == _serviceItems.length - 1 && nextPage == 0) {
          _pageController.jumpToPage(0);
        } else {
          _pageController.animateToPage(
            nextPage,
            duration: const Duration(milliseconds: 500),
            curve: Curves.easeInOut,
          );
        }

        _currentPage = nextPage;
      }
    });
  }

  void _onItemTapped(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _darkBg,
      body: SafeArea(
        bottom: false, // Don't add bottom padding to body
        child: _selectedIndex == 0 ? _buildHomeScreen() : _buildPlaceholderScreen(),
      ),
      bottomNavigationBar: _buildBottomNavigationBar(),
    );
  }

  Widget _buildHomeScreen() {
    return Stack(
      children: [
        // Background
        _buildBackground(),

        SingleChildScrollView(
          physics: const BouncingScrollPhysics(),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Header with Logo and Buttons
              _buildTopHeader(),

              // Main Content
              _buildContentSection(),

              // Services Carousel Section
              _buildServicesCarousel(),

              // Latest News Section
              _buildNewsSection(),

              // Health Calendar Section
              _buildCalendarSection(),

              const SizedBox(height: 20), // Reduced space for bottom navigation
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildPlaceholderScreen() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            _selectedIndex == 1 ? Icons.person : Icons.settings,
            size: 80,
            color: _accentCyan,
          ),
          const SizedBox(height: 20),
          Text(
            _selectedIndex == 1
                ? (_isHindi ? 'खाता स्क्रीन' : 'Account Screen')
                : (_isHindi ? 'सेटिंग स्क्रीन' : 'Settings Screen'),
            style: const TextStyle(
              fontSize: 24,
              color: Colors.white,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            _selectedIndex == 1
                ? (_isHindi ? 'यह स्क्रीन जल्द ही आएगी' : 'This screen will be available soon')
                : (_isHindi ? 'सेटिंग्स जल्द ही आएंगी' : 'Settings will be available soon'),
            style: TextStyle(
              fontSize: 16,
              color: Colors.white.withOpacity(0.7),
            ),
          ),
          const SizedBox(height: 30),
          ElevatedButton(
            onPressed: () {
              setState(() {
                _selectedIndex = 0;
              });
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: _primaryBlue,
              padding: const EdgeInsets.symmetric(horizontal: 30, vertical: 15),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: Text(
              _isHindi ? 'होम पर वापस जाएं' : 'Back to Home',
              style: const TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: Colors.white,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBottomNavigationBar() {
    return SafeArea(
      top: false,
      minimum: const EdgeInsets.only(bottom: 10), // Minimum bottom padding
      child: Container(
        height: 72, // Optimal height for navigation bar
        margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: _darkBg.withOpacity(0.95),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: Colors.white.withOpacity(0.1),
            width: 1,
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.5),
              blurRadius: 20,
              spreadRadius: 2,
              offset: const Offset(0, 4),
            ),
            BoxShadow(
              color: _primaryBlue.withOpacity(0.1),
              blurRadius: 10,
              spreadRadius: 1,
              offset: const Offset(0, 0),
            ),
          ],
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceEvenly,
          children: [
            // Home Button
            _buildBottomNavItem(
              index: 0,
              icon: Icons.home_rounded,
              label: _isHindi ? 'होम' : 'Home',
              isSelected: _selectedIndex == 0,
            ),

            // Account Button
            _buildBottomNavItem(
              index: 1,
              icon: Icons.person_rounded,
              label: _isHindi ? 'खाता' : 'Account',
              isSelected: _selectedIndex == 1,
            ),

            // Settings Button
            _buildBottomNavItem(
              index: 2,
              icon: Icons.settings_rounded,
              label: _isHindi ? 'सेटिंग' : 'Settings',
              isSelected: _selectedIndex == 2,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildBottomNavItem({
    required int index,
    required IconData icon,
    required String label,
    required bool isSelected,
  }) {
    return Expanded(
      child: GestureDetector(
        onTap: () => _onItemTapped(index),
        child: Container(
          color: Colors.transparent,
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            mainAxisSize: MainAxisSize.min,
            children: [
              // Icon with animated background
              AnimatedContainer(
                duration: const Duration(milliseconds: 300),
                curve: Curves.easeInOut,
                width: isSelected ? 44 : 36,
                height: isSelected ? 44 : 36,
                decoration: BoxDecoration(
                  gradient: isSelected
                      ? LinearGradient(
                    begin: Alignment.topLeft,
                    end: Alignment.bottomRight,
                    colors: [
                      _primaryBlue.withOpacity(0.8),
                      _secondaryBlue.withOpacity(0.6),
                    ],
                  )
                      : LinearGradient(
                    colors: [
                      Colors.transparent,
                      Colors.transparent,
                    ],
                  ),
                  borderRadius: BorderRadius.circular(12),
                  boxShadow: isSelected
                      ? [
                    BoxShadow(
                      color: _primaryBlue.withOpacity(0.3),
                      blurRadius: 8,
                      spreadRadius: 2,
                      offset: const Offset(0, 2),
                    ),
                  ]
                      : null,
                ),
                child: Center(
                  child: Icon(
                    icon,
                    color: isSelected ? Colors.white : Colors.white.withOpacity(0.7),
                    size: isSelected ? 24 : 22,
                  ),
                ),
              ),

              const SizedBox(height: 4),

              // Label with smooth animation
              AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 200),
                style: TextStyle(
                  color: isSelected ? _accentCyan : Colors.white.withOpacity(0.7),
                  fontSize: isSelected ? 11 : 10,
                  fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
                  letterSpacing: 0.2,
                ),
                textAlign: TextAlign.center,
                child: Text(
                  label,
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

  // Rest of the code remains the same...
  // _buildTopHeader(), _buildContentSection(), _buildServicesCarousel(), etc.
  // ... (All other methods remain unchanged from previous code)

  Widget _buildTopHeader() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            const Color(0xFF0A2463), // Navy blue
            const Color(0xFF3E92CC), // Light blue
            const Color(0xFF1B3B6F), // Dark blue
          ],
        ),
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(30),
          bottomRight: Radius.circular(30),
        ),
        boxShadow: [
          BoxShadow(
            color: const Color(0xFF3E92CC).withOpacity(0.5),
            blurRadius: 25,
            spreadRadius: 8,
            offset: const Offset(0, 15),
          ),
        ],
      ),
      child: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // Single Row: Logo + Language + Login
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                // Left: Logo with BELLOR
                Row(
                  children: [
                    // Logo Container
                    Container(
                      width: 50,
                      height: 50,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(12),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.white.withOpacity(0.5),
                            blurRadius: 10,
                            offset: const Offset(0, 5),
                          ),
                        ],
                      ),
                      child: Center(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: Image.asset(
                            'assets/images/logo.png',
                            width: 40,
                            height: 40,
                            fit: BoxFit.contain,
                            errorBuilder: (context, error, stackTrace) {
                              return Icon(
                                Icons.local_hospital,
                                color: const Color(0xFF0A2463),
                                size: 28,
                              );
                            },
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Text(
                      'BELLOR',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1.5,
                        shadows: [
                          Shadow(
                            color: Colors.black.withOpacity(0.3),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                // Right: Language + Login
                Row(
                  children: [
                    // Language Button
                    GestureDetector(
                      onTap: () {
                        setState(() {
                          _isHindi = !_isHindi;
                        });
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 8),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: Colors.white.withOpacity(0.3),
                            width: 1,
                          ),
                        ),
                        child: Row(
                          children: [
                            Icon(
                              Icons.language,
                              color: Colors.white,
                              size: 16,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              _isHindi ? 'हिंदी' : 'ENG',
                              style: TextStyle(
                                color: Colors.white,
                                fontSize: 14,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                    const SizedBox(width: 10),

                    // Login Button
                    Container(
                      height: 40,
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(20),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.white.withOpacity(0.4),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          ),
                        ],
                      ),
                      child: Material(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(20),
                        child: InkWell(
                          onTap: () {
                            Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (context) => const AmbulanceLoginScreenV2(),
                              ),
                            );
                          },
                          borderRadius: BorderRadius.circular(20),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 0),
                            child: Center(
                              child: Text(
                                _loginButtonText,
                                style: TextStyle(
                                  fontSize: 14,
                                  color: const Color(0xFF0A2463),
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: 1.0,
                                ),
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

            const SizedBox(height: 25),
          ],
        ),
      ),
    );
  }

  Widget _buildContentSection() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Email Box
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: _glassWhite,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: Colors.white.withOpacity(0.1),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  Icons.email_outlined,
                  color: _accentCyan,
                  size: 20,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    _supportEmail,
                    style: TextStyle(
                      fontSize: 16,
                      color: Colors.white,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Helpline Number
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                colors: [
                  _emergencyRed.withOpacity(0.15),
                  _emergencyRed.withOpacity(0.05),
                ],
              ),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: _emergencyRed.withOpacity(0.3),
              ),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: [
                        _emergencyRed,
                        Colors.redAccent,
                      ],
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: _emergencyRed.withOpacity(0.4),
                        blurRadius: 8,
                        spreadRadius: 2,
                      ),
                    ],
                  ),
                  child: const Icon(
                    Icons.phone,
                    color: Colors.white,
                    size: 20,
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _helplineText,
                        style: TextStyle(
                          fontSize: 14,
                          color: Colors.white.withOpacity(0.8),
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 4),
                      // Single line phone number with adjusted font size
                      Text(
                        _helplineNumber,
                        style: const TextStyle(
                          fontSize: 20, // Reduced from 28 to 20
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                          letterSpacing: 0.5, // Reduced from 2 to 0.5
                          height: 1.1,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Divider
          Container(
            height: 1,
            color: Colors.white.withOpacity(0.1),
            margin: const EdgeInsets.symmetric(vertical: 8),
          ),
        ],
      ),
    );
  }

  Widget _buildBackground() {
    return Container(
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
    );
  }

  Widget _buildServicesCarousel() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Title
          Text(
            '1. $_section1Title',
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),

          const SizedBox(height: 16),

          // Carousel Container
          SizedBox(
            height: 180,
            child: Stack(
              children: [
                // Use PageView instead of PageView.builder for smoother transitions
                PageView(
                  controller: _pageController,
                  onPageChanged: (index) {
                    setState(() {
                      _currentPage = index;
                    });
                  },
                  physics: const BouncingScrollPhysics(),
                  children: _serviceItems.map((item) {
                    return _buildServiceCard(item);
                  }).toList(),
                ),

                // Indicators at bottom
                Positioned(
                  bottom: 10,
                  left: 0,
                  right: 0,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                      _serviceItems.length,
                          (index) => Container(
                        width: 8,
                        height: 8,
                        margin: const EdgeInsets.symmetric(horizontal: 4),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: _currentPage == index
                              ? _accentCyan
                              : Colors.white.withOpacity(0.3),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          // Divider
          Container(
            height: 1,
            color: Colors.white.withOpacity(0.1),
            margin: const EdgeInsets.symmetric(vertical: 8),
          ),
        ],
      ),
    );
  }

  Widget _buildServiceCard(ServiceItem item) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 4),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [
            item.color.withOpacity(0.2),
            item.color.withOpacity(0.1),
            Colors.transparent,
          ],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: item.color.withOpacity(0.3),
          width: 1,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.2),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(20),
        child: Row(
          children: [
            // Icon Container (Left side)
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    item.color.withOpacity(0.3),
                    item.color.withOpacity(0.1),
                  ],
                ),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: item.color.withOpacity(0.5),
                  width: 2,
                ),
              ),
              child: Center(
                child: Icon(
                  item.icon,
                  color: Colors.white,
                  size: 40,
                ),
              ),
            ),

            const SizedBox(width: 20),

            // Text Content
            Expanded(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.title,
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    _isHindi ? '24/7 सेवा उपलब्ध' : 'Available 24/7',
                    style: TextStyle(
                      fontSize: 14,
                      color: Colors.white.withOpacity(0.8),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 8,
                    ),
                    decoration: BoxDecoration(
                      color: item.color.withOpacity(0.2),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          _isHindi ? 'अधिक जानें' : 'Learn More',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Icon(
                          Icons.arrow_forward,
                          color: Colors.white,
                          size: 16,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildNewsSection() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Title
          Text(
            '2. $_section2Title',
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),

          const SizedBox(height: 20),

          // News Item 1
          _buildNewsItem(
            date: _newsDate1,
            title: _newsTitle1,
            fileSize: '4.19 MB',
          ),

          const SizedBox(height: 20),

          // News Item 2
          _buildNewsItem(
            date: _newsDate2,
            title: _newsTitle2,
            fileSize: '2.4 MB',
          ),

          const SizedBox(height: 24),

          // Divider
          Container(
            height: 1,
            color: Colors.white.withOpacity(0.1),
            margin: const EdgeInsets.symmetric(vertical: 8),
          ),
        ],
      ),
    );
  }

  Widget _buildNewsItem({
    required String date,
    required String title,
    required String fileSize,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: _cardBg.withOpacity(0.5),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: Colors.white.withOpacity(0.1),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Date
          Text(
            date,
            style: TextStyle(
              fontSize: 14,
              color: _accentCyan,
              fontWeight: FontWeight.w600,
            ),
          ),

          const SizedBox(height: 8),

          // Title
          Text(
            title,
            style: const TextStyle(
              fontSize: 16,
              color: Colors.white,
              height: 1.4,
            ),
          ),

          const SizedBox(height: 12),

          // PDF Button
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              color: _primaryBlue.withOpacity(0.2),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(
                color: _primaryBlue.withOpacity(0.4),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(
                  Icons.picture_as_pdf,
                  color: _accentCyan,
                  size: 18,
                ),
                const SizedBox(width: 8),
                Text(
                  'PDF ($fileSize)',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                  ),
                ),
                const SizedBox(width: 12),
                Text(
                  _pdfView,
                  style: TextStyle(
                    color: _accentCyan,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCalendarSection() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Title
          Text(
            '3. $_section3Title',
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: Colors.white,
            ),
          ),

          const SizedBox(height: 20),

          // Calendar Content
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _cardBg.withOpacity(0.5),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(
                color: Colors.white.withOpacity(0.1),
              ),
            ),
            child: Column(
              children: [
                Icon(
                  Icons.calendar_today,
                  color: Colors.white.withOpacity(0.3),
                  size: 40,
                ),
                const SizedBox(height: 12),
                Text(
                  _calendarText,
                  style: TextStyle(
                    fontSize: 16,
                    color: Colors.white.withOpacity(0.7),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// Service Item Model
class ServiceItem {
  final String title;
  final IconData icon;
  final Color color;

  ServiceItem({
    required this.title,
    required this.icon,
    required this.color,
  });
}