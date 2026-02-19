import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ambulance_app/screens/ambulance_login_screen.dart';

import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/theme/theme_scope.dart';
import 'package:ambulance_app/widgets/app_text.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  // Language state
  late LanguageController _languageController;

  bool get _isHindi => _languageController.isHindi;

  // Carousel state
  final PageController _pageController = PageController();
  late final PageController _supportEmailPageController;
  late final PageController _helplinePageController;
  int _currentPage = 0;
  int _currentSupportEmailPage = 0;
  int _currentHelplinePage = 0;

  // Timer for auto-slide
  late Timer _timer;
  Timer? _supportEmailTimer;
  Timer? _helplineTimer;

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
  static const Color _lightBg = Color(0xFFF5FAFF);
  static const Color _lightCardBg = Color(0xFFFFFFFF);
  static const Color _lightTextPrimary = Color(0xFF123B61);
  static const Color _lightTextSecondary = Color(0xFF4F6F8E);
  static const Color _lightBorder = Color(0xFFCFE0F2);
  static const List<String> _hindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];
  static const int _supportEmailInitialLoop = 2000;
  static const int _helplineInitialLoop = 3000;
  static const List<String> _supportEmails = <String>[
    'aibellorinfo@gmail.com',
    'ambsevainfo@gmail.com',
  ];
  static const List<String> _helplineNumbers = <String>[
    '+91 9009110048',
    '+91 9009110155',
  ];

  // Text strings based on language
  String get _title => 'BELLOR Emergency Medical Services';
  String get _helplineText => 'Emergency Helpline No.';
  String get _languagesText => 'Languages Supported';
  String get _languages => 'English and Hindi';
  String get _loginButtonText => 'LOGIN';
  String get _section1Title => 'Services';
  String get _section2Title => 'Latest News';
  String get _section3Title => 'Health Calendar';
  String get _newsDate1 => 'Jan 20 2026';
  String get _newsTitle1 =>
      'Central Ambulance Services: New GPS tracking system implemented for all district ambulances.';
  String get _newsDate2 => 'Jan 18 2026';
  String get _newsTitle2 =>
      'Protocol updated for handling cardiac arrest cases with required documentation.';
  String get _pdfView => 'View';
  String get _calendarText => 'No events scheduled today';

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
  void didChangeDependencies() {
    super.didChangeDependencies();
    _languageController = context.language;
  }

  @override
  void initState() {
    super.initState();
    _currentSupportEmailPage = _supportEmailInitialLoop;
    _supportEmailPageController = PageController(
      initialPage: _supportEmailInitialLoop,
    );
    _currentHelplinePage = _helplineInitialLoop;
    _helplinePageController = PageController(initialPage: _helplineInitialLoop);

    // Start auto-slide timer
    _startAutoSlide();
    _startSupportEmailAutoSlide();
    _startHelplineAutoSlide();

    // Hide system UI overlays (optional)
    SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  }

  @override
  void dispose() {
    _pageController.dispose();
    _supportEmailPageController.dispose();
    _helplinePageController.dispose();
    _timer.cancel();
    _supportEmailTimer?.cancel();
    _helplineTimer?.cancel();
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

  void _startSupportEmailAutoSlide() {
    if (_supportEmails.length <= 1) {
      return;
    }

    _supportEmailTimer = Timer.periodic(const Duration(seconds: 3), (timer) {
      if (!_supportEmailPageController.hasClients) {
        return;
      }

      final nextPage = _currentSupportEmailPage + 1;
      _supportEmailPageController.animateToPage(
        nextPage,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOut,
      );
      _currentSupportEmailPage = nextPage;
    });
  }

  void _startHelplineAutoSlide() {
    if (_helplineNumbers.length <= 1) {
      return;
    }

    _helplineTimer = Timer.periodic(const Duration(seconds: 3), (timer) {
      if (!_helplinePageController.hasClients) {
        return;
      }

      final nextPage = _currentHelplinePage + 1;
      _helplinePageController.animateToPage(
        nextPage,
        duration: const Duration(milliseconds: 500),
        curve: Curves.easeInOut,
      );
      _currentHelplinePage = nextPage;
    });
  }

  void _onItemTapped(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  bool get _isDarkTheme => context.isDarkMode;

  Color get _screenBg => _isDarkTheme ? _darkBg : _lightBg;
  Color get _surfaceCard => _isDarkTheme ? _cardBg : _lightCardBg;
  Color get _textPrimary => _isDarkTheme ? Colors.white : _lightTextPrimary;
  Color get _textSecondary =>
      _isDarkTheme ? Colors.white.withOpacity(0.72) : _lightTextSecondary;
  Color get _softBorder =>
      _isDarkTheme ? Colors.white.withOpacity(0.1) : _lightBorder;
  Color get _glassWhite => _isDarkTheme
      ? Colors.white.withOpacity(0.08)
      : Colors.white.withOpacity(0.88);
  Color get _navBg =>
      _isDarkTheme ? _darkBg.withOpacity(0.95) : Colors.white.withOpacity(0.96);
  Color get _navIconColor => _isDarkTheme ? Colors.white : _lightTextPrimary;
  Color get _shadowColor => _isDarkTheme
      ? Colors.black.withOpacity(0.5)
      : const Color(0xFF7FA2C5).withOpacity(0.24);
  Color get _cardShadowColor => _isDarkTheme
      ? Colors.black.withOpacity(0.24)
      : const Color(0xFF8FB2D5).withOpacity(0.22);
  List<Color> get _headerGradient => _isDarkTheme
      ? const <Color>[Color(0xFF0A2463), Color(0xFF3E92CC), Color(0xFF1B3B6F)]
      : const <Color>[Color(0xFF2D6FB3), Color(0xFF5CA7E0), Color(0xFF86C8ED)];
  List<Color> get _pageGradient => _isDarkTheme
      ? <Color>[_darkBg, const Color(0xFF0D1B2A), const Color(0xFF1B263B)]
      : <Color>[
          const Color(0xFFF7FBFF),
          const Color(0xFFEAF4FF),
          const Color(0xFFDCEEFF),
        ];

  TextStyle _homeHindiTextDefaults() {
    if (!_isHindi) {
      return TextStyle(color: _textPrimary);
    }

    return TextStyle(
      fontFamily: 'Hind',
      color: _textPrimary,
      height: 1.36,
      letterSpacing: 0.0,
      leadingDistribution: TextLeadingDistribution.proportional,
    ).copyWith(fontFamilyFallback: _hindiFontFallbacks);
  }

  TextStyle _bottomNavLabelStyle({required bool isSelected}) {
    return TextStyle(
      color: isSelected ? _accentCyan : _textSecondary,
      fontSize: isSelected ? 11 : 10,
      fontWeight: isSelected ? FontWeight.w700 : FontWeight.w500,
      letterSpacing: _isHindi ? 0.0 : 0.2,
      height: _isHindi ? 1.32 : null,
      fontFamily: _isHindi ? 'Hind' : null,
      fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
      leadingDistribution: _isHindi
          ? TextLeadingDistribution.proportional
          : null,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _screenBg,
      body: SafeArea(
        bottom: false, // Don't add bottom padding to body
        child: _selectedIndex == 0
            ? _buildHomeScreen()
            : _buildPlaceholderScreen(),
      ),
      bottomNavigationBar: _buildBottomNavigationBar(),
    );
  }

  Widget _buildHomeScreen() {
    return DefaultTextStyle.merge(
      style: _homeHindiTextDefaults(),
      child: Stack(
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

                const SizedBox(
                  height: 20,
                ), // Reduced space for bottom navigation
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPlaceholderScreen() {
    if (_selectedIndex == 3) {
      return _buildSettingsScreen();
    }

    final bool isInfoTab = _selectedIndex == 1;
    final bool isAccountTab = _selectedIndex == 2;
    final IconData placeholderIcon = isInfoTab
        ? Icons.info_rounded
        : (isAccountTab ? Icons.person_rounded : Icons.settings_rounded);
    final String placeholderTitle = isInfoTab
        ? 'Info Screen'
        : (isAccountTab ? 'Account Screen' : 'Settings Screen');
    final String placeholderSubtitle = isInfoTab
        ? 'Info screen will be available soon'
        : (isAccountTab
              ? 'This screen will be available soon'
              : 'Settings will be available soon');

    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(placeholderIcon, size: 80, color: _accentCyan),
          const SizedBox(height: 20),
          AppText(
            placeholderTitle,
            style: TextStyle(
              fontSize: 24,
              color: _textPrimary,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 10),
          AppText(
            placeholderSubtitle,
            style: TextStyle(fontSize: 16, color: _textSecondary),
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
            child: AppText(
              'Back to Home',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.bold,
                color: _isDarkTheme ? Colors.white : _lightTextPrimary,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSettingsScreen() {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppText(
            'Appearance Settings',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w800,
              color: _textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          AppText(
            'Choose your preferred app mode',
            style: TextStyle(
              fontSize: 14,
              color: _textSecondary,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 20),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: _surfaceCard.withOpacity(_isDarkTheme ? 0.7 : 0.95),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _softBorder),
              boxShadow: [
                BoxShadow(
                  color: _shadowColor.withOpacity(0.4),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                ),
              ],
            ),
            child: Row(
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: _isDarkTheme
                          ? <Color>[
                              const Color(0xFF1E3A5F),
                              const Color(0xFF0F1E33),
                            ]
                          : <Color>[
                              const Color(0xFFFFE8A3),
                              const Color(0xFFFFB95E),
                            ],
                    ),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Icon(
                    _isDarkTheme
                        ? Icons.dark_mode_rounded
                        : Icons.light_mode_rounded,
                    color: _isDarkTheme
                        ? Colors.white
                        : const Color(0xFF6B4A00),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AppText(
                        _isDarkTheme ? 'Dark Mode' : 'Light Mode',
                        style: TextStyle(
                          fontSize: 16,
                          color: _textPrimary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      AppText(
                        _isDarkTheme
                            ? 'Comfortable for low-light use'
                            : 'Bright and clean daytime look',
                        style: TextStyle(
                          fontSize: 13,
                          color: _textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                    ],
                  ),
                ),
                Switch(
                  value: _isDarkTheme,
                  activeThumbColor: Colors.white,
                  activeTrackColor: _primaryBlue,
                  inactiveThumbColor: Colors.white,
                  inactiveTrackColor: const Color(0xFFB6CBDD),
                  onChanged: (isDark) {
                    context.appTheme.setThemeMode(
                      isDark ? ThemeMode.dark : ThemeMode.light,
                    );
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: _buildThemeQuickButton(
                  icon: Icons.dark_mode_rounded,
                  label: 'Dark',
                  isSelected: _isDarkTheme,
                  onTap: () => context.appTheme.setThemeMode(ThemeMode.dark),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _buildThemeQuickButton(
                  icon: Icons.light_mode_rounded,
                  label: 'Light',
                  isSelected: !_isDarkTheme,
                  onTap: () => context.appTheme.setThemeMode(ThemeMode.light),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildThemeQuickButton({
    required IconData icon,
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: BoxDecoration(
          color: isSelected
              ? _primaryBlue.withOpacity(_isDarkTheme ? 0.23 : 0.15)
              : _surfaceCard.withOpacity(_isDarkTheme ? 0.62 : 0.9),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: isSelected ? _primaryBlue.withOpacity(0.7) : _softBorder,
          ),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 18,
              color: isSelected ? _primaryBlue : _textSecondary,
            ),
            const SizedBox(width: 8),
            AppText(
              label,
              style: TextStyle(
                fontSize: 14,
                fontWeight: FontWeight.w700,
                color: isSelected ? _primaryBlue : _textPrimary,
              ),
            ),
          ],
        ),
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
          color: _navBg,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: _softBorder, width: 1),
          boxShadow: [
            BoxShadow(
              color: _shadowColor,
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
              label: 'Home',
              isSelected: _selectedIndex == 0,
            ),

            // Account Button
            _buildBottomNavItem(
              index: 1,
              icon: Icons.info_rounded,
              label: 'Info',
              isSelected: _selectedIndex == 1,
            ),

            // Account Button
            _buildBottomNavItem(
              index: 2,
              icon: Icons.person_rounded,
              label: 'Account',
              isSelected: _selectedIndex == 2,
            ),

            // Settings Button
            _buildBottomNavItem(
              index: 3,
              icon: Icons.settings_rounded,
              label: 'Settings',
              isSelected: _selectedIndex == 3,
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
                          colors: [Colors.transparent, Colors.transparent],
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
                    color: isSelected
                        ? Colors.white
                        : _navIconColor.withOpacity(0.8),
                    size: isSelected ? 24 : 22,
                  ),
                ),
              ),

              const SizedBox(height: 4),

              // Label with smooth animation
              AnimatedDefaultTextStyle(
                duration: const Duration(milliseconds: 200),
                style: _bottomNavLabelStyle(isSelected: isSelected),
                textAlign: TextAlign.center,
                child: AppText(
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
          colors: _headerGradient,
        ),
        borderRadius: const BorderRadius.only(
          bottomLeft: Radius.circular(30),
          bottomRight: Radius.circular(30),
        ),
        boxShadow: [
          BoxShadow(
            color:
                (_isDarkTheme
                        ? const Color(0xFF3E92CC)
                        : const Color(0xFF4F9FD9))
                    .withOpacity(0.45),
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
                    AppText(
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
                        _languageController.toggleLanguage();
                      },
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 15,
                          vertical: 8,
                        ),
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
                            Icon(Icons.language, color: Colors.white, size: 16),
                            const SizedBox(width: 6),
                            AppText(
                              _isHindi
                                  ? '\u0939\u093f\u0902\u0926\u0940'
                                  : 'ENG',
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
                                builder: (context) =>
                                    const AmbulanceLoginScreenV2(),
                              ),
                            );
                          },
                          borderRadius: BorderRadius.circular(20),
                          child: Padding(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 20,
                              vertical: 0,
                            ),
                            child: Center(
                              child: AppText(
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
              border: Border.all(color: _softBorder),
              boxShadow: _isDarkTheme
                  ? null
                  : [
                      BoxShadow(
                        color: _cardShadowColor,
                        blurRadius: 14,
                        offset: const Offset(0, 6),
                      ),
                    ],
            ),
            child: Row(
              children: [
                Icon(Icons.email_outlined, color: _accentCyan, size: 20),
                const SizedBox(width: 12),
                Expanded(
                  child: SizedBox(
                    height: 24,
                    child: PageView.builder(
                      controller: _supportEmailPageController,
                      onPageChanged: (index) {
                        _currentSupportEmailPage = index;
                      },
                      physics: const BouncingScrollPhysics(),
                      itemBuilder: (context, index) {
                        final email =
                            _supportEmails[index % _supportEmails.length];
                        return Align(
                          alignment: Alignment.centerLeft,
                          child: AppText(
                            email,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(
                              fontSize: 16,
                              color: _textPrimary,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        );
                      },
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
              border: Border.all(color: _emergencyRed.withOpacity(0.3)),
              boxShadow: _isDarkTheme
                  ? null
                  : [
                      BoxShadow(
                        color: const Color(0xFFEAA0B3).withOpacity(0.3),
                        blurRadius: 14,
                        offset: const Offset(0, 6),
                      ),
                    ],
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: [_emergencyRed, Colors.redAccent],
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: _emergencyRed.withOpacity(0.4),
                        blurRadius: 8,
                        spreadRadius: 2,
                      ),
                    ],
                  ),
                  child: const Icon(Icons.phone, color: Colors.white, size: 20),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      AppText(
                        _helplineText,
                        style: TextStyle(
                          fontSize: 14,
                          color: _textSecondary,
                          fontWeight: FontWeight.w500,
                        ),
                      ),
                      const SizedBox(height: 4),
                      // Single line phone number with adjusted font size
                      SizedBox(
                        height: 28,
                        child: PageView.builder(
                          controller: _helplinePageController,
                          onPageChanged: (index) {
                            _currentHelplinePage = index;
                          },
                          physics: const BouncingScrollPhysics(),
                          itemBuilder: (context, index) {
                            final helpline =
                                _helplineNumbers[index %
                                    _helplineNumbers.length];
                            return Align(
                              alignment: Alignment.centerLeft,
                              child: AppText(
                                helpline,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 20,
                                  color: _textPrimary,
                                  fontWeight: FontWeight.bold,
                                  letterSpacing: 0.5,
                                  height: 1.1,
                                ),
                              ),
                            );
                          },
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
            color: _softBorder,
            margin: const EdgeInsets.symmetric(vertical: 8),
          ),
        ],
      ),
    );
  }

  Widget _buildBackground() {
    return Stack(
      children: [
        Container(
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _pageGradient,
            ),
          ),
        ),
        Positioned(
          top: -120,
          right: -60,
          child: Container(
            width: 260,
            height: 260,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkTheme ? _accentCyan : _primaryBlue).withOpacity(
                _isDarkTheme ? 0.08 : 0.11,
              ),
            ),
          ),
        ),
        Positioned(
          top: 220,
          left: -90,
          child: Container(
            width: 210,
            height: 210,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkTheme ? _primaryBlue : _accentCyan).withOpacity(
                _isDarkTheme ? 0.08 : 0.1,
              ),
            ),
          ),
        ),
        Positioned(
          bottom: -120,
          right: -20,
          child: Container(
            width: 230,
            height: 230,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: (_isDarkTheme ? _emergencyRed : const Color(0xFF8FB9E3))
                  .withOpacity(_isDarkTheme ? 0.06 : 0.1),
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildServicesCarousel() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section Title
          AppText(
            '1. ${context.tr(_section1Title)}',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: _textPrimary,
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
                              : _textSecondary.withOpacity(0.28),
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
            color: _softBorder,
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
        border: Border.all(color: item.color.withOpacity(0.3), width: 1),
        boxShadow: [
          BoxShadow(
            color: _isDarkTheme
                ? Colors.black.withOpacity(0.2)
                : item.color.withOpacity(0.2),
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
                  color: _isDarkTheme ? Colors.white : const Color(0xFF12385F),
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
                  AppText(
                    item.title,
                    style: TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: _textPrimary,
                    ),
                  ),
                  const SizedBox(height: 8),
                  AppText(
                    'Available 24/7',
                    style: TextStyle(fontSize: 14, color: _textSecondary),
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
                        AppText(
                          'Learn More',
                          style: TextStyle(
                            color: _textPrimary,
                            fontSize: 14,
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                        const SizedBox(width: 6),
                        Icon(
                          Icons.arrow_forward,
                          color: _textPrimary,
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
          AppText(
            '2. ${context.tr(_section2Title)}',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: _textPrimary,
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
            color: _softBorder,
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
        color: _surfaceCard.withOpacity(_isDarkTheme ? 0.5 : 0.92),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _softBorder),
        boxShadow: _isDarkTheme
            ? null
            : [
                BoxShadow(
                  color: _cardShadowColor,
                  blurRadius: 14,
                  offset: const Offset(0, 6),
                ),
              ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Date
          AppText(
            date,
            style: TextStyle(
              fontSize: 14,
              color: _accentCyan,
              fontWeight: FontWeight.w600,
            ),
          ),

          const SizedBox(height: 8),

          // Title
          AppText(
            title,
            style: TextStyle(fontSize: 16, color: _textPrimary, height: 1.4),
          ),

          const SizedBox(height: 12),

          // PDF Button
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(
              color: _primaryBlue.withOpacity(0.2),
              borderRadius: BorderRadius.circular(8),
              border: Border.all(color: _primaryBlue.withOpacity(0.4)),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.picture_as_pdf, color: _accentCyan, size: 18),
                const SizedBox(width: 8),
                AppText(
                  'PDF ($fileSize)',
                  style: TextStyle(color: _textPrimary, fontSize: 14),
                ),
                const SizedBox(width: 12),
                AppText(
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
          AppText(
            '3. ${context.tr(_section3Title)}',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.bold,
              color: _textPrimary,
            ),
          ),

          const SizedBox(height: 20),

          // Calendar Content
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: _surfaceCard.withOpacity(_isDarkTheme ? 0.5 : 0.92),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _softBorder),
              boxShadow: _isDarkTheme
                  ? null
                  : [
                      BoxShadow(
                        color: _cardShadowColor,
                        blurRadius: 14,
                        offset: const Offset(0, 6),
                      ),
                    ],
            ),
            child: Column(
              children: [
                Icon(
                  Icons.calendar_today,
                  color: _textSecondary.withOpacity(0.6),
                  size: 40,
                ),
                const SizedBox(height: 12),
                AppText(
                  _calendarText,
                  style: TextStyle(fontSize: 16, color: _textSecondary),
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

  ServiceItem({required this.title, required this.icon, required this.color});
}
