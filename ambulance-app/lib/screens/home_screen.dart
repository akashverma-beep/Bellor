import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:ambulance_app/screens/ambulance_login_screen.dart';
import 'package:ambulance_app/screens/ambulance_selection_screen.dar.dart';
import 'package:ambulance_app/services/auth_api.dart';
import 'package:ambulance_app/services/session.dart';

import 'package:ambulance_app/localization/language_controller.dart';
import 'package:ambulance_app/localization/language_scope.dart';
import 'package:ambulance_app/theme/theme_scope.dart';
import 'package:ambulance_app/widgets/app_text.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen>
    with SingleTickerProviderStateMixin {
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
  late final AnimationController _dashboardMotionController;

  // Bottom Navigation state
  int _selectedIndex = 0;
  bool _isLoggedIn = false;
  String _loggedInUserName = '';
  String _loggedInRole = '';
  String _loggedInUserId = '';
  String _loggedInUserPhone = '';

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
  static const String _aboutHindiFontFamily = 'Hind';
  static const List<String> _aboutHindiFontFallbacks = _hindiFontFallbacks;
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
  String get _title => 'BELLOR EMERGENCY SYSTEM';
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

  String _text({required String en, required String hi}) => _isHindi ? hi : en;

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
    _dashboardMotionController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 7),
    )..repeat();
    _loadLoginState();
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
    _dashboardMotionController.dispose();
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

  bool get _isAmbulanceStaffLoggedIn =>
      _isLoggedIn && _loggedInRole == 'AMBULANCE_STAFF';

  Future<void> _loadLoginState() async {
    final token = await AuthApi.getToken();
    final role = await AuthApi.getRole();
    final userName = await AuthApi.getUserName();
    final userId = await AuthApi.getUserId();
    final userPhone = await AuthApi.getUserPhone();

    if (!mounted) {
      return;
    }

    setState(() {
      _isLoggedIn = token != null && token.isNotEmpty;
      _loggedInRole = role ?? '';
      _loggedInUserName = userName ?? '';
      _loggedInUserId = userId ?? '';
      _loggedInUserPhone = userPhone ?? '';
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

  TextStyle _aboutHindiTextDefaults() {
    if (!_isHindi) {
      return TextStyle(color: _textPrimary);
    }

    return TextStyle(
      fontFamily: _aboutHindiFontFamily,
      color: _textPrimary,
      height: 1.32,
      letterSpacing: 0.0,
      leadingDistribution: TextLeadingDistribution.proportional,
    ).copyWith(fontFamilyFallback: _aboutHindiFontFallbacks);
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
    if (_selectedIndex == 2) {
      return _buildAccountScreen();
    }

    final IconData placeholderIcon = Icons.info_rounded;
    final String placeholderTitle = 'Info Screen';
    final String placeholderSubtitle = 'Info screen will be available soon';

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
    return DefaultTextStyle.merge(
      style: _homeHindiTextDefaults(),
      child: Stack(
        children: [
          _buildBackground(),
          SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            physics: const BouncingScrollPhysics(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildSettingsHeader(),
                const SizedBox(height: 18),
                ..._settingsSections.map(_buildSettingsSectionCard),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAccountScreen() {
    return DefaultTextStyle.merge(
      style: _homeHindiTextDefaults(),
      child: Stack(
        children: [
          _buildBackground(),
          SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 20, 20, 24),
            physics: const BouncingScrollPhysics(),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                _buildAccountHeaderCard(),
                const SizedBox(height: 16),
                if (_isLoggedIn) ...[
                  _buildAccountDetailsCard(),
                  const SizedBox(height: 14),
                  _buildLogoutButton(),
                ] else
                  _buildLoggedOutAccountCard(),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAccountHeaderCard() {
    final String name = _loggedInUserName.isEmpty
        ? _text(en: 'User', hi: 'उपयोगकर्ता')
        : _loggedInUserName;
    final String role = _loggedInRole.isEmpty
        ? _text(en: 'Guest', hi: 'अतिथि')
        : _loggedInRole;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: _headerGradient,
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: _shadowColor.withOpacity(_isDarkTheme ? 0.38 : 0.3),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 52,
            height: 52,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: Colors.white.withOpacity(0.2),
              border: Border.all(color: Colors.white.withOpacity(0.38)),
            ),
            child: const Icon(
              Icons.person_rounded,
              color: Colors.white,
              size: 28,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                AppText(
                  _text(en: 'Account', hi: 'अकाउंट'),
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                const SizedBox(height: 4),
                AppText(
                  name,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.94),
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 2),
                AppText(
                  role,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.84),
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAccountDetailsCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
      decoration: BoxDecoration(
        color: _surfaceCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _softBorder),
        boxShadow: [
          BoxShadow(
            color: _cardShadowColor,
            blurRadius: 14,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          _buildAccountFieldTile(
            icon: Icons.badge_outlined,
            label: _text(en: 'Full Name', hi: 'पूरा नाम'),
            value: _loggedInUserName.isEmpty ? '-' : _loggedInUserName,
          ),
          _buildAccountFieldTile(
            icon: Icons.phone_outlined,
            label: _text(en: 'Phone', hi: 'फ़ोन'),
            value: _loggedInUserPhone.isEmpty ? '-' : _loggedInUserPhone,
          ),
          _buildAccountFieldTile(
            icon: Icons.verified_user_outlined,
            label: _text(en: 'Role', hi: 'भूमिका'),
            value: _loggedInRole.isEmpty ? '-' : _loggedInRole,
          ),
          _buildAccountFieldTile(
            icon: Icons.fingerprint_outlined,
            label: _text(en: 'User ID', hi: 'यूज़र आईडी'),
            value: _loggedInUserId.isEmpty ? '-' : _loggedInUserId,
            showDivider: false,
          ),
        ],
      ),
    );
  }

  Widget _buildAccountFieldTile({
    required IconData icon,
    required String label,
    required String value,
    bool showDivider = true,
  }) {
    return Column(
      children: [
        Row(
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: _isDarkTheme
                    ? Colors.white.withOpacity(0.08)
                    : const Color(0xFFEFF6FF),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: _primaryBlue, size: 19),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AppText(
                    label,
                    style: TextStyle(
                      fontSize: 12,
                      color: _textSecondary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  AppText(
                    value,
                    style: TextStyle(
                      fontSize: 15,
                      color: _textPrimary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
        if (showDivider) ...[
          const SizedBox(height: 12),
          Divider(color: _softBorder, height: 1),
          const SizedBox(height: 12),
        ] else
          const SizedBox(height: 10),
      ],
    );
  }

  Widget _buildLoggedOutAccountCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(18, 20, 18, 18),
      decoration: BoxDecoration(
        color: _surfaceCard,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _softBorder),
        boxShadow: [
          BoxShadow(
            color: _cardShadowColor,
            blurRadius: 12,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppText(
            _text(en: 'You are not logged in', hi: 'आप लॉगिन नहीं हैं'),
            style: TextStyle(
              color: _textPrimary,
              fontSize: 16,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          AppText(
            _text(
              en: 'Login to access your account details and ambulance actions.',
              hi: 'अकाउंट विवरण और एम्बुलेंस विकल्प देखने के लिए लॉगिन करें।',
            ),
            style: TextStyle(
              color: _textSecondary,
              fontSize: 13,
              fontWeight: FontWeight.w500,
            ),
          ),
          const SizedBox(height: 14),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: _openLoginScreen,
              style: ElevatedButton.styleFrom(
                backgroundColor: _primaryBlue,
                foregroundColor: Colors.white,
                elevation: 0,
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                ),
              ),
              icon: const Icon(Icons.login_rounded, size: 18),
              label: AppText(
                _text(en: 'Login', hi: 'लॉगिन'),
                style: const TextStyle(fontWeight: FontWeight.w700),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLogoutButton() {
    return SizedBox(
      width: double.infinity,
      child: ElevatedButton.icon(
        onPressed: _confirmLogoutFromAccount,
        style: ElevatedButton.styleFrom(
          backgroundColor: _emergencyRed,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
        ),
        icon: const Icon(Icons.logout_rounded, size: 20),
        label: AppText(
          _text(en: 'Logout', hi: 'लॉगआउट'),
          style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700),
        ),
      ),
    );
  }

  Future<void> _confirmLogoutFromAccount() async {
    final bool? shouldLogout = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return Dialog(
          backgroundColor: Colors.transparent,
          elevation: 0,
          insetPadding: const EdgeInsets.symmetric(horizontal: 24),
          child: Container(
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 14),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: _isDarkTheme
                    ? <Color>[const Color(0xFF1B2232), const Color(0xFF101826)]
                    : <Color>[const Color(0xFFFFFFFF), const Color(0xFFFFF4F7)],
              ),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(
                color: _isDarkTheme
                    ? Colors.white.withOpacity(0.14)
                    : const Color(0xFFFFD0DA),
              ),
              boxShadow: [
                BoxShadow(
                  color: (_isDarkTheme ? Colors.black : const Color(0xFFC65F7A))
                      .withOpacity(_isDarkTheme ? 0.35 : 0.24),
                  blurRadius: 24,
                  offset: const Offset(0, 10),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _emergencyRed.withOpacity(0.14),
                        border: Border.all(
                          color: _emergencyRed.withOpacity(0.4),
                        ),
                      ),
                      child: Icon(
                        Icons.warning_amber_rounded,
                        color: _emergencyRed,
                        size: 24,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          AppText(
                            _text(en: 'Confirm Logout', hi: 'लॉगआउट की पुष्टि'),
                            style: TextStyle(
                              color: _textPrimary,
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          const SizedBox(height: 6),
                          AppText(
                            _text(
                              en: 'Are you sure you want to logout?',
                              hi: 'क्या आप वाकई लॉगआउट करना चाहते हैं?',
                            ),
                            style: TextStyle(
                              color: _textSecondary,
                              fontSize: 14,
                              fontWeight: FontWeight.w500,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 18),
                Row(
                  children: [
                    Expanded(
                      child: OutlinedButton(
                        onPressed: () => Navigator.of(dialogContext).pop(false),
                        style: OutlinedButton.styleFrom(
                          side: BorderSide(
                            color: _isDarkTheme
                                ? Colors.white.withOpacity(0.3)
                                : const Color(0xFFD3A2AF),
                          ),
                          foregroundColor: _textPrimary,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        child: AppText(
                          _text(en: 'Cancel', hi: 'रद्द करें'),
                          style: TextStyle(
                            color: _textPrimary,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () => Navigator.of(dialogContext).pop(true),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _emergencyRed,
                          foregroundColor: Colors.white,
                          elevation: 0,
                          padding: const EdgeInsets.symmetric(vertical: 12),
                          shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(12),
                          ),
                        ),
                        icon: const Icon(Icons.logout_rounded, size: 18),
                        label: AppText(
                          _text(en: 'Logout', hi: 'लॉगआउट'),
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );

    if (shouldLogout == true) {
      await _logoutFromAccount();
    }
  }

  Future<void> _logoutFromAccount() async {
    try {
      await AuthApi.logout();
      await Session.clear();
      if (!mounted) {
        return;
      }

      setState(() {
        _isLoggedIn = false;
        _loggedInRole = '';
        _loggedInUserName = '';
        _loggedInUserId = '';
        _loggedInUserPhone = '';
        _selectedIndex = 0;
      });

      _showSettingsMessage(
        _text(en: 'Logout successful', hi: 'सफलतापूर्वक लॉगआउट हुआ'),
      );
    } catch (_) {
      _showSettingsMessage(
        _text(
          en: 'Unable to logout, please try again',
          hi: 'लॉगआउट नहीं हो पाया, कृपया फिर कोशिश करें',
        ),
      );
    }
  }

  Widget _buildSettingsHeader() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 20),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: _headerGradient,
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: _shadowColor.withOpacity(_isDarkTheme ? 0.42 : 0.3),
            blurRadius: 18,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppText(
            _text(en: 'Setting', hi: 'सेटिंग'),
            style: const TextStyle(
              fontSize: 28,
              color: Colors.white,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }

  List<_SettingsSectionData> get _settingsSections => <_SettingsSectionData>[
    _SettingsSectionData(
      titleEn: 'APPEARANCE',
      titleHi: 'दिखावट',
      items: const <_SettingsItemData>[
        _SettingsItemData(
          icon: Icons.palette_outlined,
          titleEn: 'Mode',
          titleHi: 'मोड',
          action: _SettingsItemAction.openModeOptions,
        ),
        _SettingsItemData(
          icon: Icons.translate_rounded,
          titleEn: 'Language',
          titleHi: 'भाषा',
          action: _SettingsItemAction.openLanguageOptions,
        ),
      ],
    ),
    _SettingsSectionData(
      titleEn: 'HELP',
      titleHi: 'सहायता',
      items: const <_SettingsItemData>[
        _SettingsItemData(
          icon: Icons.info_outline_rounded,
          titleEn: 'About App',
          action: _SettingsItemAction.openAboutApp,
          titleHi: 'ऐप के बारे में',
        ),
        _SettingsItemData(
          icon: Icons.ondemand_video_outlined,
          titleEn: 'Videos',
          titleHi: 'वीडियो',
        ),
        _SettingsItemData(
          icon: Icons.menu_book_outlined,
          titleEn: 'App Guide',
          titleHi: 'ऐप गाइड',
          action: _SettingsItemAction.openAppGuide,
        ),
      ],
    ),
    _SettingsSectionData(
      titleEn: 'COMMUNICATION',
      titleHi: 'संपर्क',
      items: const <_SettingsItemData>[
        _SettingsItemData(
          icon: Icons.rate_review_outlined,
          titleEn: 'Feedback',
          titleHi: 'फीडबैक',
        ),
        _SettingsItemData(
          icon: Icons.call_outlined,
          titleEn: 'Contact',
          titleHi: 'संपर्क',
        ),
      ],
    ),
    _SettingsSectionData(
      titleEn: 'FOLLOW US',
      titleHi: 'हमें फॉलो करें',
      items: const <_SettingsItemData>[
        _SettingsItemData(
          icon: Icons.facebook_rounded,
          titleEn: 'Bellor on Facebook',
          titleHi: 'फेसबुक पर बेलोर',
          iconColor: Color(0xFF1877F2),
        ),
        _SettingsItemData(
          icon: Icons.flutter_dash_rounded,
          titleEn: 'Bellor on X',
          titleHi: 'एक्स पर बेलोर',
          iconColor: Color(0xFF1F2937),
        ),
        _SettingsItemData(
          icon: Icons.ondemand_video_rounded,
          titleEn: 'Bellor Channel on YouTube',
          titleHi: 'यूट्यूब पर बेलोर चैनल',
          iconColor: Color(0xFFFF0033),
        ),
        _SettingsItemData(
          icon: Icons.camera_alt_outlined,
          titleEn: 'Bellor on Instagram',
          titleHi: 'इंस्टाग्राम पर बेलोर',
          iconColor: Color(0xFFE1306C),
        ),
        _SettingsItemData(
          icon: Icons.work_outline_rounded,
          titleEn: 'Bellor on LinkedIn',
          titleHi: 'लिंक्डइन पर बेलोर',
          iconColor: Color(0xFF0A66C2),
        ),
      ],
    ),
    _SettingsSectionData(
      titleEn: 'GENERAL',
      titleHi: 'सामान्य',
      items: const <_SettingsItemData>[
        _SettingsItemData(
          icon: Icons.verified_user_outlined,
          titleEn: 'Resident Consent',
          titleHi: 'उपयोगकर्ता सहमति',
        ),
        _SettingsItemData(
          icon: Icons.shield_outlined,
          titleEn: 'Usage Guidelines',
          titleHi: 'उपयोग दिशा-निर्देश',
        ),
        _SettingsItemData(
          icon: Icons.task_alt_outlined,
          titleEn: 'Terms & Conditions',
          titleHi: 'नियम और शर्तें',
        ),
        _SettingsItemData(
          icon: Icons.privacy_tip_outlined,
          titleEn: 'Privacy Policy',
          titleHi: 'गोपनीयता नीति',
        ),
        _SettingsItemData(
          icon: Icons.share_outlined,
          titleEn: 'Share App',
          titleHi: 'ऐप साझा करें',
        ),
        _SettingsItemData(
          icon: Icons.settings_outlined,
          titleEn: 'Settings',
          titleHi: 'सेटिंग्स',
          action: _SettingsItemAction.openAppearance,
        ),
      ],
    ),
  ];

  Widget _buildSettingsSectionCard(_SettingsSectionData section) {
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: _surfaceCard.withOpacity(_isDarkTheme ? 0.64 : 0.96),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _softBorder),
        boxShadow: _isDarkTheme
            ? null
            : [
                BoxShadow(
                  color: _cardShadowColor.withOpacity(0.9),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                ),
              ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
            child: AppText(
              _text(en: section.titleEn, hi: section.titleHi),
              style: TextStyle(
                fontSize: 14,
                color: _textSecondary,
                fontWeight: FontWeight.w700,
                letterSpacing: _isHindi ? 0.0 : 1.0,
              ),
            ),
          ),
          ...List<Widget>.generate(section.items.length, (index) {
            final item = section.items[index];
            return Column(
              children: [
                _buildSettingsItemTile(item),
                if (index != section.items.length - 1)
                  Divider(
                    height: 1,
                    indent: 16,
                    endIndent: 16,
                    color: _softBorder.withOpacity(_isDarkTheme ? 0.4 : 0.85),
                  ),
              ],
            );
          }),
        ],
      ),
    );
  }

  Widget _buildSettingsItemTile(_SettingsItemData item) {
    final Color iconColor =
        item.iconColor ?? (_isDarkTheme ? _accentCyan : _primaryBlue);
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: () => _onSettingsItemTap(item),
        splashFactory: InkRipple.splashFactory,
        overlayColor: _settingsTapOverlay,
        borderRadius: BorderRadius.circular(12),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
          child: Row(
            children: [
              Icon(item.icon, size: 22, color: iconColor),
              const SizedBox(width: 14),
              Expanded(
                child: AppText(
                  _text(en: item.titleEn, hi: item.titleHi),
                  style: TextStyle(
                    fontSize: 18,
                    color: _textPrimary,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ),
              Icon(
                Icons.chevron_right_rounded,
                color: _textSecondary.withOpacity(0.8),
                size: 24,
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _onSettingsItemTap(_SettingsItemData item) {
    switch (item.action) {
      case _SettingsItemAction.openModeOptions:
        _openModeOptionsSheet();
        break;
      case _SettingsItemAction.openLanguageOptions:
        _openLanguageOptionsSheet();
        break;
      case _SettingsItemAction.openAppearance:
        _showSettingsMessage(
          _text(
            en: 'Appearance settings are available at the top of this page.',
            hi: 'दिखावट सेटिंग इसी पेज के ऊपर उपलब्ध है।',
          ),
        );
        break;
      case _SettingsItemAction.openAboutApp:
        _openAboutAppScreen();
        break;
      case _SettingsItemAction.openAppGuide:
        _openAppGuideScreen();
        break;
      case _SettingsItemAction.comingSoon:
        _showSettingsMessage(
          _text(
            en: '${item.titleEn} will be available soon.',
            hi: '${item.titleHi} जल्द उपलब्ध होगा।',
          ),
        );
        break;
    }
  }

  void _openAppGuideScreen() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) => _AppGuideScreen(
          isHindi: _isHindi,
          isDarkTheme: _isDarkTheme,
          primaryBlue: _primaryBlue,
        ),
      ),
    );
  }

  List<_AboutAppSectionData> get _aboutAppSections => <_AboutAppSectionData>[
    _AboutAppSectionData(
      icon: Icons.info_outline_rounded,
      titleEn: '1. App Overview',
      titleHi: '1. ऐप परिचय',
      summaryEn:
          'Bellor helps users access emergency medical transport quickly.',
      summaryHi:
          'बेलोर उपयोगकर्ताओं को आपातकालीन चिकित्सा परिवहन तक तेजी से पहुंच देता है।',
      detailsEn:
          'Bellor Emergency System is built to reduce response time and keep communication clear from request creation to hospital handover.',
      detailsHi:
          'बेलोर आपातकालीन सेवा तंत्र को इस तरह बनाया गया है कि अनुरोध बनने से लेकर अस्पताल हैंडओवर तक प्रतिक्रिया समय कम रहे और संचार स्पष्ट बना रहे।',
      pointsEn: <String>[
        'Single app for ambulance request, support details, and emergency communication.',
        'Designed for patients, attendants, and ambulance operations staff.',
        'Simple interface for urgent situations where every second matters.',
      ],
      pointsHi: <String>[
        'एम्बुलेंस अनुरोध, सहायता विवरण और आपातकालीन संचार के लिए एकीकृत ऐप।',
        'रोगियों, परिजनों और एम्बुलेंस संचालन स्टाफ के लिए उपयुक्त डिज़ाइन।',
        'आपात स्थिति में तेज निर्णय के लिए सरल और स्पष्ट इंटरफ़ेस।',
      ],
      initiallyExpanded: true,
    ),
    _AboutAppSectionData(
      icon: Icons.local_hospital_outlined,
      titleEn: '2. Core Services',
      titleHi: '2. मुख्य सेवाएं',
      summaryEn: 'Emergency ambulance, medical support, and 24x7 helpline.',
      summaryHi: 'आपात एम्बुलेंस, चिकित्सा सहायता और 24 घंटे, 7 दिन हेल्पलाइन।',
      detailsEn:
          'The home dashboard highlights the most important emergency services so users can reach help with minimal steps.',
      detailsHi:
          'होम डैशबोर्ड पर सबसे महत्वपूर्ण आपात सेवाओं को प्राथमिकता दी गई है, ताकि उपयोगकर्ता न्यूनतम चरणों में सहायता तक पहुंच सकें।',
      pointsEn: <String>[
        'Emergency Ambulance support for critical situations.',
        'Medical Support guidance for faster decision-making.',
        '24x7 helpline access for immediate coordination.',
      ],
      pointsHi: <String>[
        'गंभीर परिस्थितियों के लिए आपात एम्बुलेंस सहायता।',
        'तेजी से निर्णय लेने के लिए चिकित्सा मार्गदर्शन।',
        'तुरंत समन्वय के लिए 24 घंटे, 7 दिन हेल्पलाइन उपलब्धता।',
      ],
    ),
    _AboutAppSectionData(
      icon: Icons.route_rounded,
      titleEn: '3. Emergency Request Flow',
      titleHi: '3. आपात अनुरोध प्रक्रिया',
      summaryEn: 'Clear request-to-dispatch workflow for better response.',
      summaryHi: 'बेहतर प्रतिक्रिया के लिए स्पष्ट अनुरोध से प्रेषण प्रक्रिया।',
      detailsEn:
          'Bellor standardizes emergency handling so the user journey remains predictable and trackable.',
      detailsHi:
          'बेलोर आपातकालीन प्रबंधन को मानकीकृत करता है, ताकि उपयोगकर्ता की पूरी यात्रा पूर्वानुमेय और ट्रैक करने योग्य बनी रहे।',
      pointsEn: <String>[
        'Create request with patient and location details.',
        'Ambulance team receives assignment and prepares dispatch.',
        'Coordination continues until patient handover is completed.',
      ],
      pointsHi: <String>[
        'रोगी और स्थान विवरण के साथ अनुरोध दर्ज किया जाता है।',
        'एम्बुलेंस टीम को असाइनमेंट मिलता है और डिस्पैच की तैयारी होती है।',
        'रोगी हैंडओवर पूरा होने तक समन्वय जारी रहता है।',
      ],
    ),
    _AboutAppSectionData(
      icon: Icons.badge_outlined,
      titleEn: '4. Ambulance Staff Tools',
      titleHi: '4. एम्बुलेंस स्टाफ उपकरण',
      summaryEn: 'Dedicated staff login and operational access.',
      summaryHi: 'समर्पित स्टाफ लॉगिन और संचालन संबंधी एक्सेस।',
      detailsEn:
          'Bellor includes account and role-aware flows so authorized staff can quickly move from login to ambulance actions.',
      detailsHi:
          'बेलोर में अकाउंट और भूमिका-आधारित फ्लो शामिल हैं, जिससे अधिकृत स्टाफ लॉगिन के बाद तेजी से एम्बुलेंस ऑपरेशन शुरू कर सके।',
      pointsEn: <String>[
        'Secure login for ambulance staff accounts.',
        'Role-specific account information and quick actions.',
        'Faster navigation to operational ambulance screens.',
      ],
      pointsHi: <String>[
        'एम्बुलेंस स्टाफ अकाउंट के लिए सुरक्षित लॉगिन।',
        'भूमिका-विशिष्ट अकाउंट जानकारी और त्वरित कार्य विकल्प।',
        'संचालन स्क्रीन तक तेज और सरल नेविगेशन।',
      ],
    ),
    _AboutAppSectionData(
      icon: Icons.privacy_tip_outlined,
      titleEn: '5. Safety and Privacy',
      titleHi: '5. सुरक्षा और गोपनीयता',
      summaryEn: 'Essential data handling with responsible usage practices.',
      summaryHi: 'जिम्मेदार उपयोग के साथ आवश्यक डेटा प्रबंधन।',
      detailsEn:
          'The app is designed to use only important operational details required for emergency support and account functionality.',
      detailsHi:
          'यह ऐप आपात सहायता और अकाउंट कार्यक्षमता के लिए केवल जरूरी संचालन संबंधी जानकारी का उपयोग करने के उद्देश्य से बनाया गया है।',
      pointsEn: <String>[
        'User profile details are shown only in authenticated account flows.',
        'Session controls are available through login and logout actions.',
        'Users should avoid sharing sensitive credentials with anyone.',
      ],
      pointsHi: <String>[
        'उपयोगकर्ता प्रोफ़ाइल विवरण केवल प्रमाणित अकाउंट फ्लो में दिखाए जाते हैं।',
        'सेशन नियंत्रण लॉगिन और लॉगआउट क्रियाओं से संचालित होते हैं।',
        'संवेदनशील क्रेडेंशियल किसी के साथ साझा न करें।',
      ],
    ),
    _AboutAppSectionData(
      icon: Icons.support_agent_outlined,
      titleEn: '6. Support and Contact',
      titleHi: '6. सहायता और संपर्क',
      summaryEn: 'Help channels for emergencies, feedback, and assistance.',
      summaryHi: 'आपात स्थिति, फीडबैक और सहायता के लिए मदद चैनल।',
      detailsEn:
          'Bellor offers multiple communication paths so users can quickly reach the right support point.',
      detailsHi:
          'बेलोर कई संचार विकल्प उपलब्ध कराता है, ताकि उपयोगकर्ता सही सहायता बिंदु तक जल्दी पहुंच सकें।',
      pointsEn: <String>[
        'Emergency helpline: ${_helplineNumbers.join(' / ')}',
        'Email support: ${_supportEmails.join(', ')}',
        'Settings section includes app videos and app guidance options.',
      ],
      pointsHi: <String>[
        'आपातकालीन हेल्पलाइन: ${_helplineNumbers.join(' / ')}',
        'ईमेल सहायता: ${_supportEmails.join(', ')}',
        'सेटिंग्स अनुभाग में ऐप वीडियो और ऐप गाइड उपलब्ध हैं।',
      ],
    ),
    _AboutAppSectionData(
      icon: Icons.upcoming_outlined,
      titleEn: '7. Improvement Roadmap',
      titleHi: '7. सुधार रोडमैप',
      summaryEn: 'Continuous updates to improve reliability and coverage.',
      summaryHi: 'विश्वसनीयता और सेवा कवरेज बढ़ाने के लिए निरंतर अपडेट।',
      detailsEn:
          'The product direction focuses on stronger emergency workflows, clearer communication, and broader operational readiness.',
      detailsHi:
          'उत्पाद दिशा का फोकस मजबूत आपातकालीन वर्कफ़्लो, स्पष्ट संचार और बेहतर संचालन तैयारी पर है।',
      pointsEn: <String>[
        'Improved response coordination and user guidance.',
        'More informative help content and training resources.',
        'Better system stability with regular app enhancements.',
      ],
      pointsHi: <String>[
        'प्रतिक्रिया समन्वय और उपयोगकर्ता मार्गदर्शन को और बेहतर बनाना।',
        'अधिक उपयोगी सहायता सामग्री और प्रशिक्षण संसाधन प्रदान करना।',
        'नियमित सुधारों के साथ सिस्टम स्थिरता बढ़ाना।',
      ],
    ),
  ];

  void _openAboutAppScreen() {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) {
          return Scaffold(
            backgroundColor: _screenBg,
            appBar: AppBar(
              elevation: 0,
              backgroundColor: _surfaceCard.withOpacity(
                _isDarkTheme ? 0.95 : 1,
              ),
              foregroundColor: _textPrimary,
              title: AppText(
                _text(en: 'About Bellor', hi: 'बेलोर ऐप विवरण'),
                style: TextStyle(
                  color: _textPrimary,
                  fontWeight: _isHindi ? FontWeight.w600 : FontWeight.w700,
                  fontSize: _isHindi ? 20 : 20,
                  letterSpacing: _isHindi ? 0.0 : null,
                  height: _isHindi ? 1.26 : null,
                  fontFamily: _isHindi ? _aboutHindiFontFamily : null,
                  fontFamilyFallback: _isHindi
                      ? _aboutHindiFontFallbacks
                      : null,
                ),
              ),
            ),
            body: DefaultTextStyle.merge(
              style: _aboutHindiTextDefaults(),
              child: Stack(
                children: [
                  _buildBackground(),
                  SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(20, 16, 20, 24),
                    physics: const BouncingScrollPhysics(),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        _buildAboutAppIntroCard(),
                        const SizedBox(height: 14),
                        ..._aboutAppSections.map(_buildAboutAppSectionCard),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildAboutAppIntroCard() {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: _headerGradient,
        ),
        borderRadius: BorderRadius.circular(18),
        boxShadow: [
          BoxShadow(
            color: _shadowColor.withOpacity(_isDarkTheme ? 0.35 : 0.25),
            blurRadius: 16,
            offset: const Offset(0, 8),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          AppText(
            _text(
              en: 'BELLOR EMERGENCY SYSTEM',
              hi: 'बेलोर आपातकालीन सेवा तंत्र',
            ),
            style: TextStyle(
              fontSize: _isHindi ? 20 : 21,
              color: Colors.white,
              fontWeight: _isHindi ? FontWeight.w400 : FontWeight.w600,
              letterSpacing: 0.0,
              height: _isHindi ? 1.3 : 1.22,
              fontFamily: _isHindi ? 'Noto Sans Devanagari' : null,
              fontFamilyFallback: _isHindi
                  ? const <String>['Noto Sans Devanagari']
                  : null,
            ),
          ),
          const SizedBox(height: 8),
          AppText(
            _text(
              en: 'Fast, reliable and user-focused emergency support platform.',
              hi: 'तेज़, भरोसेमंद और उपयोगकर्ता-केंद्रित आपातकालीन सहायता प्लेटफ़ॉर्म।',
            ),
            style: TextStyle(
              color: Colors.white.withOpacity(0.92),
              fontSize: 13,
              fontWeight: _isHindi ? FontWeight.w500 : FontWeight.w500,
              height: _isHindi ? 1.36 : 1.32,
              letterSpacing: 0.0,
              fontFamily: _isHindi ? _aboutHindiFontFamily : null,
              fontFamilyFallback: _isHindi ? _aboutHindiFontFallbacks : null,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              _buildAboutAppTag(
                _text(
                  en: '24x7 Emergency Ready',
                  hi: '24 घंटे, 7 दिन आपात तैयारी',
                ),
              ),
              _buildAboutAppTag(
                _text(en: 'Staff + Public Flows', hi: 'स्टाफ और नागरिक प्रवाह'),
              ),
              _buildAboutAppTag(
                _text(en: 'Section-wise Help', hi: 'खंडवार सहायता'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAboutAppTag(String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.2),
        borderRadius: BorderRadius.circular(30),
        border: Border.all(color: Colors.white.withOpacity(0.32)),
      ),
      child: AppText(
        label,
        style: TextStyle(
          color: Colors.white,
          fontSize: 12,
          fontWeight: _isHindi ? FontWeight.w500 : FontWeight.w500,
          letterSpacing: 0.0,
          height: _isHindi ? 1.3 : 1.2,
          fontFamily: _isHindi ? _aboutHindiFontFamily : null,
          fontFamilyFallback: _isHindi ? _aboutHindiFontFallbacks : null,
        ),
      ),
    );
  }

  Widget _buildAboutAppSectionCard(_AboutAppSectionData section) {
    final String sectionTitle = _text(en: section.titleEn, hi: section.titleHi);
    final String sectionSummary = _text(
      en: section.summaryEn,
      hi: section.summaryHi,
    );
    final String sectionDetails = _text(
      en: section.detailsEn,
      hi: section.detailsHi,
    );
    final List<String> points = _isHindi ? section.pointsHi : section.pointsEn;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: _surfaceCard.withOpacity(_isDarkTheme ? 0.66 : 0.97),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _softBorder),
        boxShadow: _isDarkTheme
            ? null
            : [
                BoxShadow(
                  color: _cardShadowColor.withOpacity(0.9),
                  blurRadius: 12,
                  offset: const Offset(0, 5),
                ),
              ],
      ),
      child: Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          initiallyExpanded: section.initiallyExpanded,
          tilePadding: const EdgeInsets.fromLTRB(14, 8, 14, 8),
          childrenPadding: const EdgeInsets.fromLTRB(16, 6, 16, 16),
          iconColor: _primaryBlue,
          collapsedIconColor: _textSecondary.withOpacity(0.82),
          leading: Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: _isDarkTheme
                  ? Colors.white.withOpacity(0.08)
                  : const Color(0xFFEAF3FF),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(section.icon, size: 19, color: _primaryBlue),
          ),
          title: AppText(
            sectionTitle,
            style: TextStyle(
              color: _textPrimary,
              fontSize: _isHindi ? 17 : 16,
              fontWeight: _isHindi ? FontWeight.w600 : FontWeight.w600,
              height: _isHindi ? 1.24 : 1.2,
              letterSpacing: _isHindi ? 0.0 : null,
              fontFamily: _isHindi ? _aboutHindiFontFamily : null,
              fontFamilyFallback: _isHindi ? _aboutHindiFontFallbacks : null,
            ),
          ),
          subtitle: Padding(
            padding: const EdgeInsets.only(top: 2),
            child: AppText(
              sectionSummary,
              style: TextStyle(
                color: _textSecondary,
                fontSize: 13,
                fontWeight: _isHindi ? FontWeight.w500 : FontWeight.w500,
                height: _isHindi ? 1.34 : 1.3,
                letterSpacing: _isHindi ? 0.0 : null,
                fontFamily: _isHindi ? _aboutHindiFontFamily : null,
                fontFamilyFallback: _isHindi ? _aboutHindiFontFallbacks : null,
              ),
            ),
          ),
          children: [
            const SizedBox(height: 2),
            Align(
              alignment: Alignment.centerLeft,
              child: AppText(
                sectionDetails,
                style: TextStyle(
                  color: _textSecondary,
                  fontSize: 13,
                  height: _isHindi ? 1.34 : 1.32,
                  fontWeight: _isHindi ? FontWeight.w500 : FontWeight.w500,
                  letterSpacing: _isHindi ? 0.0 : null,
                  fontFamily: _isHindi ? _aboutHindiFontFamily : null,
                  fontFamilyFallback: _isHindi
                      ? _aboutHindiFontFallbacks
                      : null,
                ),
              ),
            ),
            const SizedBox(height: 10),
            ...points.map(_buildAboutAppPoint),
          ],
        ),
      ),
    );
  }

  Widget _buildAboutAppPoint(String point) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 6,
            height: 6,
            margin: const EdgeInsets.only(top: 6),
            decoration: BoxDecoration(
              color: _accentCyan,
              shape: BoxShape.circle,
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: AppText(
              point,
              style: TextStyle(
                color: _textPrimary,
                fontSize: 13,
                fontWeight: _isHindi ? FontWeight.w500 : FontWeight.w500,
                height: _isHindi ? 1.34 : 1.32,
                letterSpacing: _isHindi ? 0.0 : null,
                fontFamily: _isHindi ? _aboutHindiFontFamily : null,
                fontFamilyFallback: _isHindi ? _aboutHindiFontFallbacks : null,
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _openModeOptionsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return SafeArea(
          child: Container(
            margin: const EdgeInsets.fromLTRB(16, 0, 16, 14),
            decoration: BoxDecoration(
              color: _surfaceCard.withOpacity(_isDarkTheme ? 0.98 : 1.0),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: _softBorder),
              boxShadow: [
                BoxShadow(
                  color: _shadowColor.withOpacity(0.35),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
                  child: Row(
                    children: [
                      Icon(
                        Icons.palette_outlined,
                        color: _primaryBlue,
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      AppText(
                        _text(en: 'Mode', hi: 'मोड'),
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: _textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                Divider(height: 1, color: _softBorder),
                _buildBottomSheetOption(
                  label: _text(en: 'Light Mode', hi: 'लाइट मोड'),
                  isSelected: !_isDarkTheme,
                  onTap: () {
                    _applyModeSelection(
                      sheetContext: sheetContext,
                      mode: ThemeMode.light,
                      message: _text(
                        en: 'Light mode enabled',
                        hi: 'लाइट मोड चालू किया गया',
                      ),
                    );
                  },
                ),
                _buildBottomSheetOption(
                  label: _text(en: 'Dark Mode', hi: 'डार्क मोड'),
                  isSelected: _isDarkTheme,
                  onTap: () {
                    _applyModeSelection(
                      sheetContext: sheetContext,
                      mode: ThemeMode.dark,
                      message: _text(
                        en: 'Dark mode enabled',
                        hi: 'डार्क मोड चालू किया गया',
                      ),
                    );
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _applyModeSelection({
    required BuildContext sheetContext,
    required ThemeMode mode,
    required String message,
  }) async {
    Navigator.of(sheetContext).pop();

    // Let bottom-sheet closing animation finish before heavy theme rebuild.
    await Future<void>.delayed(const Duration(milliseconds: 220));
    if (!mounted) {
      return;
    }

    final bool modeChanged = context.appTheme.themeMode != mode;
    if (modeChanged) {
      await context.appTheme.setThemeMode(mode);
      // Keep snackbar animation separated from theme transition.
      await Future<void>.delayed(const Duration(milliseconds: 140));
    }

    if (!mounted) {
      return;
    }
    _showSettingsMessage(message, duration: const Duration(milliseconds: 800));
  }

  void _openLanguageOptionsSheet() {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return SafeArea(
          child: Container(
            margin: const EdgeInsets.fromLTRB(16, 0, 16, 14),
            decoration: BoxDecoration(
              color: _surfaceCard.withOpacity(_isDarkTheme ? 0.98 : 1.0),
              borderRadius: BorderRadius.circular(18),
              border: Border.all(color: _softBorder),
              boxShadow: [
                BoxShadow(
                  color: _shadowColor.withOpacity(0.35),
                  blurRadius: 20,
                  offset: const Offset(0, 8),
                ),
              ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 8),
                  child: Row(
                    children: [
                      Icon(
                        Icons.translate_rounded,
                        color: _primaryBlue,
                        size: 20,
                      ),
                      const SizedBox(width: 10),
                      AppText(
                        _text(en: 'Language', hi: 'भाषा'),
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: _textPrimary,
                        ),
                      ),
                    ],
                  ),
                ),
                Divider(height: 1, color: _softBorder),
                _buildBottomSheetOption(
                  label: 'English',
                  isSelected: !_isHindi,
                  onTap: () {
                    _applyLanguageSelection(
                      sheetContext: sheetContext,
                      locale: const Locale('en'),
                    );
                  },
                ),
                _buildBottomSheetOption(
                  label: 'हिंदी',
                  isSelected: _isHindi,
                  onTap: () {
                    _applyLanguageSelection(
                      sheetContext: sheetContext,
                      locale: const Locale('hi'),
                    );
                  },
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _applyLanguageSelection({
    required BuildContext sheetContext,
    required Locale locale,
  }) async {
    Navigator.of(sheetContext).pop();

    // Match mode flow: close sheet first, then apply language update.
    await Future<void>.delayed(const Duration(milliseconds: 220));
    if (!mounted) {
      return;
    }

    final bool languageChanged =
        _languageController.locale.languageCode != locale.languageCode;
    if (languageChanged) {
      await _languageController.setLanguage(locale);
      await Future<void>.delayed(const Duration(milliseconds: 140));
    }

    if (!mounted) {
      return;
    }
    _showSettingsMessage(
      locale.languageCode == 'hi'
          ? _text(
              en: 'Language switched to Hindi',
              hi: 'भाषा हिंदी में बदल दी गई',
            )
          : _text(
              en: 'Language switched to English',
              hi: 'भाषा अंग्रेज़ी में बदल दी गई',
            ),
      duration: const Duration(milliseconds: 800),
    );
  }

  Widget _buildBottomSheetOption({
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        splashFactory: InkRipple.splashFactory,
        overlayColor: _settingsTapOverlay,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          child: Row(
            children: [
              Expanded(
                child: AppText(
                  label,
                  style: TextStyle(
                    fontSize: 15,
                    color: _textPrimary,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Icon(
                isSelected
                    ? Icons.check_circle_rounded
                    : Icons.radio_button_unchecked_rounded,
                color: isSelected ? _primaryBlue : _textSecondary,
                size: 20,
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showSettingsMessage(
    String message, {
    Duration duration = const Duration(seconds: 2),
  }) {
    if (!mounted) {
      return;
    }
    ScaffoldMessenger.of(context)
      ..removeCurrentSnackBar()
      ..showSnackBar(
        SnackBar(
          content: AppText(message),
          behavior: SnackBarBehavior.floating,
          duration: duration,
        ),
      );
  }

  WidgetStateProperty<Color?> get _settingsTapOverlay {
    return WidgetStateProperty.resolveWith((states) {
      if (states.contains(WidgetState.pressed)) {
        return _isDarkTheme
            ? _primaryBlue.withValues(alpha: 0.2)
            : _primaryBlue.withValues(alpha: 0.1);
      }
      if (states.contains(WidgetState.hovered) ||
          states.contains(WidgetState.focused)) {
        return _isDarkTheme
            ? _primaryBlue.withValues(alpha: 0.14)
            : _primaryBlue.withValues(alpha: 0.08);
      }
      return Colors.transparent;
    });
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

  Future<void> _openLoginScreen() async {
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (context) => const AmbulanceLoginScreenV2()),
    );
    await _loadLoginState();
  }

  void _openAccountTabFromHeader() {
    _onItemTapped(2);
  }

  void _openAmbulanceSelectionFromHome() {
    if (!_isAmbulanceStaffLoggedIn) {
      _openLoginScreen();
      return;
    }

    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => AmbulanceSelectionScreen(
          staffName: _loggedInUserName.isEmpty ? 'Staff' : _loggedInUserName,
          staffRole: _loggedInRole,
        ),
      ),
    );
  }

  Widget _buildLoginButton() {
    return Container(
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
          onTap: _openLoginScreen,
          borderRadius: BorderRadius.circular(20),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 0),
            child: Center(
              child: AppText(
                _loginButtonText,
                style: const TextStyle(
                  fontSize: 14,
                  color: Color(0xFF0A2463),
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.0,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildAccountIconButton() {
    final bool isAccountTabSelected = _selectedIndex == 2;

    return Material(
      color: Colors.transparent,
      shape: const CircleBorder(),
      child: InkWell(
        onTap: _openAccountTabFromHeader,
        customBorder: const CircleBorder(),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeOutCubic,
          width: 40,
          height: 40,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.white.withOpacity(isAccountTabSelected ? 0.24 : 0.15),
            border: Border.all(
              color: Colors.white.withOpacity(
                isAccountTabSelected ? 0.55 : 0.3,
              ),
              width: 1,
            ),
          ),
          child: Icon(
            Icons.person_rounded,
            color: Colors.white,
            size: isAccountTabSelected ? 21 : 19,
          ),
        ),
      ),
    );
  }

  Widget _buildAmbulanceQuickActionButton() {
    const borderRadius = BorderRadius.all(Radius.circular(20));

    return AnimatedBuilder(
      animation: _dashboardMotionController,
      builder: (context, child) {
        final double motion = _dashboardMotionController.value;
        final double shimmerX = -1.2 + (motion * 2.4);

        return Container(
          width: double.infinity,
          decoration: BoxDecoration(
            gradient: const LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: <Color>[
                Color(0xFF0058B8),
                Color(0xFF0C85D8),
                Color(0xFF13AFE6),
              ],
              stops: <double>[0.0, 0.56, 1.0],
            ),
            borderRadius: borderRadius,
            border: Border.all(
              color: Colors.white.withOpacity(0.3),
              width: 1.1,
            ),
            boxShadow: [
              BoxShadow(
                color: const Color(0xFF0A75CF).withOpacity(0.38),
                blurRadius: 18,
                spreadRadius: 1.5,
                offset: const Offset(0, 10),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: borderRadius,
            child: Stack(
              children: [
                Positioned(
                  top: -36 + (motion * 16),
                  right: -26 + (motion * 18),
                  child: Container(
                    width: 116,
                    height: 116,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withOpacity(0.13),
                    ),
                  ),
                ),
                Positioned(
                  bottom: -54 + (motion * 14),
                  left: -28 + ((1 - motion) * 16),
                  child: Container(
                    width: 132,
                    height: 132,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withOpacity(0.08),
                    ),
                  ),
                ),
                Positioned.fill(
                  child: Align(
                    alignment: Alignment(shimmerX, 0),
                    child: Transform.rotate(
                      angle: -0.24,
                      child: Container(
                        width: 90,
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: <Color>[
                              Colors.transparent,
                              Colors.white.withOpacity(0.16),
                              Colors.transparent,
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                Material(
                  color: Colors.transparent,
                  child: InkWell(
                    onTap: _openAmbulanceSelectionFromHome,
                    child: child,
                  ),
                ),
              ],
            ),
          ),
        );
      },
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        child: Row(
          children: [
            Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: <Color>[
                    Colors.white.withOpacity(0.34),
                    Colors.white.withOpacity(0.16),
                  ],
                ),
                borderRadius: BorderRadius.circular(13),
                border: Border.all(color: Colors.white.withOpacity(0.4)),
              ),
              child: const Icon(
                Icons.local_hospital_rounded,
                color: Colors.white,
                size: 24,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AppText(
                    _text(en: 'Ambulance Dashboard', hi: 'एंबुलेंस डैशबोर्ड'),
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 17,
                      fontWeight: _isHindi ? FontWeight.w700 : FontWeight.w800,
                      letterSpacing: _isHindi ? 0.0 : 0.2,
                      fontFamily: _isHindi ? 'Hind' : null,
                      fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                    ),
                  ),
                  const SizedBox(height: 3),
                  AppText(
                    _text(
                      en: 'Tap to open ambulance selection',
                      hi: 'एंबुलेंस चयन खोलने के लिए टैप करें',
                    ),
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.92),
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      letterSpacing: _isHindi ? 0.0 : null,
                      fontFamily: _isHindi ? 'Hind' : null,
                      fontFamilyFallback: _isHindi ? _hindiFontFallbacks : null,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(width: 10),
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white.withOpacity(0.18),
                border: Border.all(color: Colors.white.withOpacity(0.35)),
              ),
              child: const Icon(
                Icons.arrow_forward_rounded,
                color: Colors.white,
                size: 21,
              ),
            ),
          ],
        ),
      ),
    );
  }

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

                    _isLoggedIn
                        ? _buildAccountIconButton()
                        : _buildLoginButton(),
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
          if (_isAmbulanceStaffLoggedIn) ...[
            _buildAmbulanceQuickActionButton(),
            const SizedBox(height: 18),
          ],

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

enum _SettingsItemAction {
  comingSoon,
  openAppearance,
  openModeOptions,
  openLanguageOptions,
  openAboutApp,
  openAppGuide,
}

class _SettingsSectionData {
  const _SettingsSectionData({
    required this.titleEn,
    required this.titleHi,
    required this.items,
  });

  final String titleEn;
  final String titleHi;
  final List<_SettingsItemData> items;
}

class _SettingsItemData {
  const _SettingsItemData({
    required this.icon,
    required this.titleEn,
    required this.titleHi,
    this.iconColor,
    this.action = _SettingsItemAction.comingSoon,
  });

  final IconData icon;
  final String titleEn;
  final String titleHi;
  final Color? iconColor;
  final _SettingsItemAction action;
}

class _AboutAppSectionData {
  const _AboutAppSectionData({
    required this.icon,
    required this.titleEn,
    required this.titleHi,
    required this.summaryEn,
    required this.summaryHi,
    required this.detailsEn,
    required this.detailsHi,
    required this.pointsEn,
    required this.pointsHi,
    this.initiallyExpanded = false,
  });

  final IconData icon;
  final String titleEn;
  final String titleHi;
  final String summaryEn;
  final String summaryHi;
  final String detailsEn;
  final String detailsHi;
  final List<String> pointsEn;
  final List<String> pointsHi;
  final bool initiallyExpanded;
}

class _AppGuideScreen extends StatefulWidget {
  const _AppGuideScreen({
    required this.isHindi,
    required this.isDarkTheme,
    required this.primaryBlue,
  });

  final bool isHindi;
  final bool isDarkTheme;
  final Color primaryBlue;

  @override
  State<_AppGuideScreen> createState() => _AppGuideScreenState();
}

class _AppGuideScreenState extends State<_AppGuideScreen>
    with SingleTickerProviderStateMixin {
  static const List<String> _guideHindiFontFallbacks = <String>[
    'Hind',
    'Noto Sans Devanagari',
    'Kohinoor Devanagari',
    'Lohit Devanagari',
    'Nirmala UI',
    'Mangal',
    'sans-serif',
  ];

  static const List<_AppGuideSlideData> _slides = <_AppGuideSlideData>[
    _AppGuideSlideData(
      icon: Icons.local_hospital_rounded,
      titleEn: 'Bellor Emergency System',
      titleHi: 'बेलोर आपातकालीन सिस्टम',
      bodyEn:
          'One unified app to request ambulance support quickly and stay informed until hospital handover.',
      bodyHi:
          'एम्बुलेंस सहायता का अनुरोध तेज़ी से करने और अस्पताल हैंडओवर तक हर चरण की जानकारी पाने के लिए एकीकृत ऐप।',
      gradients: <Color>[
        Color(0xFF0A47B8),
        Color(0xFF2A7EE2),
        Color(0xFF3CD4F3),
      ],
    ),
    _AppGuideSlideData(
      icon: Icons.sos_rounded,
      titleEn: 'Quick Emergency Request',
      titleHi: 'त्वरित आपात अनुरोध',
      bodyEn:
          'Share patient details and location in a few taps so the nearest team can respond without delay.',
      bodyHi:
          'कुछ ही टैप में रोगी विवरण और लोकेशन साझा करें, ताकि निकटतम टीम बिना देरी प्रतिक्रिया दे सके।',
      gradients: <Color>[
        Color(0xFF0D56C6),
        Color(0xFF1E7BDF),
        Color(0xFF53C9EA),
      ],
    ),
    _AppGuideSlideData(
      icon: Icons.local_shipping_outlined,
      titleEn: 'Live Dispatch Updates',
      titleHi: 'लाइव डिस्पैच अपडेट',
      bodyEn:
          'Track request acceptance, ambulance assignment, and status changes with clear real-time updates.',
      bodyHi:
          'अनुरोध स्वीकृति, एम्बुलेंस असाइनमेंट और स्थिति बदलाव को स्पष्ट रियल-टाइम अपडेट के साथ ट्रैक करें।',
      gradients: <Color>[
        Color(0xFF125BC2),
        Color(0xFF3A77E3),
        Color(0xFF5BB4F2),
      ],
    ),
    _AppGuideSlideData(
      icon: Icons.groups_rounded,
      titleEn: 'Staff + Public Workflows',
      titleHi: 'स्टाफ और पब्लिक वर्कफ्लो',
      bodyEn:
          'Built for patients, attendants, and operations staff with role-friendly screens and guided actions.',
      bodyHi:
          'रोगी, परिजन और संचालन स्टाफ के लिए उपयुक्त स्क्रीन और निर्देशित कार्रवाइयों के साथ तैयार वर्कफ्लो।',
      gradients: <Color>[
        Color(0xFF1A55C1),
        Color(0xFF5467D9),
        Color(0xFF5DA7EE),
      ],
    ),
    _AppGuideSlideData(
      icon: Icons.support_agent_rounded,
      titleEn: 'Help Section Support',
      titleHi: 'हेल्प सेक्शन सहायता',
      bodyEn:
          'From Settings > Help, open About App, Videos, and this guide anytime to onboard new users quickly.',
      bodyHi:
          'सेटिंग्स > सहायता में जाकर About App, Videos और यह गाइड कभी भी खोलें, ताकि नए उपयोगकर्ता जल्दी समझ सकें।',
      gradients: <Color>[
        Color(0xFF194EB2),
        Color(0xFF3D72CF),
        Color(0xFF48B5EA),
      ],
    ),
    _AppGuideSlideData(
      icon: Icons.verified_user_rounded,
      titleEn: 'Ready to Respond',
      titleHi: 'तुरंत सहायता के लिए तैयार',
      bodyEn:
          'Use Bellor confidently for faster coordination, better communication, and emergency-ready support.',
      bodyHi:
          'तेज़ समन्वय, बेहतर संचार और आपातकालीन तैयारी के लिए बेलोर का आत्मविश्वास से उपयोग करें।',
      gradients: <Color>[
        Color(0xFF2447BA),
        Color(0xFF7048CF),
        Color(0xFFEF8A73),
      ],
    ),
  ];

  late final PageController _pageController;
  late final AnimationController _pulseController;
  int _currentIndex = 0;

  bool get _isLastSlide => _currentIndex == _slides.length - 1;

  String _text({required String en, required String hi}) =>
      widget.isHindi ? hi : en;

  @override
  void initState() {
    super.initState();
    _pageController = PageController();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2200),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pageController.dispose();
    _pulseController.dispose();
    super.dispose();
  }

  void _goNext() {
    if (_isLastSlide) {
      Navigator.of(context).pop();
      return;
    }
    _pageController.nextPage(
      duration: const Duration(milliseconds: 320),
      curve: Curves.easeOutCubic,
    );
  }

  List<Color> _resolvedGradients(_AppGuideSlideData slide) {
    if (!widget.isDarkTheme) {
      return slide.gradients;
    }

    const Color darkBlend = Color(0xFF070D1C);
    return slide.gradients
        .map(
          (Color color) =>
              Color.alphaBlend(darkBlend.withValues(alpha: 0.44), color),
        )
        .toList(growable: false);
  }

  @override
  Widget build(BuildContext context) {
    final _AppGuideSlideData activeSlide = _slides[_currentIndex];
    final List<Color> activeGradients = _resolvedGradients(activeSlide);

    return Scaffold(
      body: AnimatedContainer(
        duration: const Duration(milliseconds: 450),
        curve: Curves.easeOutCubic,
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: activeGradients,
          ),
        ),
        child: SafeArea(
          child: Stack(
            children: [
              if (widget.isDarkTheme)
                Positioned.fill(
                  child: IgnorePointer(
                    child: DecoratedBox(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: <Color>[
                            Colors.black.withValues(alpha: 0.16),
                            Colors.transparent,
                            Colors.black.withValues(alpha: 0.22),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              _buildBackgroundGlow(),
              Column(
                children: [
                  Expanded(
                    child: PageView.builder(
                      controller: _pageController,
                      physics: const BouncingScrollPhysics(),
                      itemCount: _slides.length,
                      onPageChanged: (int index) {
                        setState(() {
                          _currentIndex = index;
                        });
                      },
                      itemBuilder: (context, index) {
                        return _buildSlide(_slides[index]);
                      },
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 24),
                    child: _buildIndicators(),
                  ),
                  const SizedBox(height: 14),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
                    child: _buildBottomControls(),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBackgroundGlow() {
    return IgnorePointer(
      child: Stack(
        children: [
          Positioned(
            top: -70,
            right: -60,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 450),
              width: 210,
              height: 210,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color:
                    (widget.isDarkTheme
                            ? const Color(0xFF9EC5FF)
                            : Colors.white)
                        .withValues(alpha: 0.12 + (_currentIndex % 3) * 0.02),
              ),
            ),
          ),
          Positioned(
            bottom: -90,
            left: -40,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 450),
              width: 240,
              height: 240,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color:
                    (widget.isDarkTheme
                            ? const Color(0xFF62C8FF)
                            : Colors.white)
                        .withValues(alpha: 0.08 + (_currentIndex % 2) * 0.02),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildSlide(_AppGuideSlideData slide) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(26, 16, 26, 8),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          AnimatedBuilder(
            animation: _pulseController,
            child: Container(
              width: 200,
              height: 200,
              decoration: BoxDecoration(
                color: widget.isDarkTheme
                    ? const Color(0xFF0B1E3C).withValues(alpha: 0.52)
                    : Colors.white.withValues(alpha: 0.15),
                borderRadius: BorderRadius.circular(34),
                border: Border.all(
                  color: widget.isDarkTheme
                      ? const Color(0xFF9EC8FF).withValues(alpha: 0.26)
                      : Colors.white.withValues(alpha: 0.28),
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withValues(
                      alpha: widget.isDarkTheme ? 0.35 : 0.16,
                    ),
                    blurRadius: 26,
                    offset: const Offset(0, 12),
                  ),
                ],
              ),
              child: Center(
                child: Container(
                  width: 128,
                  height: 128,
                  decoration: BoxDecoration(
                    color: widget.isDarkTheme
                        ? const Color(0xFF123260).withValues(alpha: 0.94)
                        : Colors.white.withValues(alpha: 0.9),
                    borderRadius: BorderRadius.circular(28),
                  ),
                  child: Icon(
                    slide.icon,
                    size: 64,
                    color: widget.isDarkTheme
                        ? const Color(0xFF95CDFF)
                        : widget.primaryBlue,
                  ),
                ),
              ),
            ),
            builder: (BuildContext context, Widget? child) {
              final double wave = math.sin(
                _pulseController.value * math.pi * 2,
              );
              final double scale = 1 + (wave.abs() * 0.045);
              return Transform.translate(
                offset: Offset(0, wave * -8),
                child: Transform.scale(scale: scale, child: child),
              );
            },
          ),
          const SizedBox(height: 34),
          AppText(
            _text(en: slide.titleEn, hi: slide.titleHi),
            textAlign: TextAlign.center,
            style: TextStyle(
              color: widget.isHindi ? null : const Color(0xFFFFFFFF),
              foreground: widget.isHindi
                  ? (Paint()
                      ..color = const Color(0xFFFFFFFF)
                      ..style = PaintingStyle.fill
                      ..isAntiAlias = true)
                  : null,
              fontSize: widget.isHindi ? 29 : 33,
              fontWeight: widget.isHindi ? FontWeight.w600 : FontWeight.w700,
              letterSpacing: 0,
              height: widget.isHindi ? 1.22 : 1.18,
              fontFamily: widget.isHindi ? 'Hind' : null,
              fontFamilyFallback: widget.isHindi
                  ? _guideHindiFontFallbacks
                  : null,
              leadingDistribution: widget.isHindi
                  ? TextLeadingDistribution.proportional
                  : TextLeadingDistribution.even,
            ),
          ),
          const SizedBox(height: 14),
          AppText(
            _text(en: slide.bodyEn, hi: slide.bodyHi),
            textAlign: TextAlign.center,
            strutStyle: widget.isHindi
                ? const StrutStyle(
                    fontFamily: 'Mukta',
                    fontFamilyFallback: <String>['Mukta'],
                    fontSize: 16,
                    height: 1.44,
                    leading: 0.0,
                    forceStrutHeight: true,
                  )
                : null,
            style: TextStyle(
              color: widget.isDarkTheme
                  ? const Color(0xFFF2F6FF)
                  : Colors.white,
              fontSize: widget.isHindi ? 16 : 17,
              fontWeight: widget.isHindi ? FontWeight.w500 : FontWeight.w400,
              letterSpacing: 0,
              height: widget.isHindi ? 1.44 : 1.35,
              fontFamily: widget.isHindi ? 'Mukta' : null,
              fontFamilyFallback: widget.isHindi
                  ? const <String>['Mukta']
                  : null,
              leadingDistribution: widget.isHindi
                  ? TextLeadingDistribution.proportional
                  : TextLeadingDistribution.even,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildIndicators() {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List<Widget>.generate(_slides.length, (int index) {
        final bool isActive = index == _currentIndex;
        return AnimatedContainer(
          duration: const Duration(milliseconds: 240),
          margin: const EdgeInsets.symmetric(horizontal: 4),
          width: isActive ? 20 : 8,
          height: 8,
          decoration: BoxDecoration(
            color: isActive
                ? (widget.isDarkTheme ? const Color(0xFFB2DAFF) : Colors.white)
                : Colors.white.withValues(
                    alpha: widget.isDarkTheme ? 0.34 : 0.42,
                  ),
            borderRadius: BorderRadius.circular(20),
          ),
        );
      }),
    );
  }

  Widget _buildBottomControls() {
    if (_isLastSlide) {
      return SizedBox(
        width: double.infinity,
        child: ElevatedButton(
          onPressed: _goNext,
          style: ElevatedButton.styleFrom(
            backgroundColor: widget.isDarkTheme
                ? const Color(0xFF4CC57D)
                : const Color(0xFF63D88A),
            foregroundColor: widget.isDarkTheme
                ? const Color(0xFF062214)
                : const Color(0xFF0D3A2A),
            elevation: 0,
            padding: const EdgeInsets.symmetric(vertical: 14),
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
          ),
          child: AppText(
            _text(en: 'Get Started', hi: 'शुरू करें'),
            style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          ),
        ),
      );
    }

    return Row(
      children: [
        Expanded(
          child: ElevatedButton(
            onPressed: () => Navigator.of(context).pop(),
            style: ElevatedButton.styleFrom(
              backgroundColor: widget.isDarkTheme
                  ? const Color(0xFF112A52) // Same as Next button in dark mode
                  : Colors.white, // Same as Next button in light mode
              foregroundColor: widget.isDarkTheme
                  ? const Color(0xFF99CDFF) // Same as Next button in dark mode
                  : widget.primaryBlue, // Same as Next button in light mode
              elevation: 0,
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: AppText(
              _text(en: 'Skip', hi: 'छोड़ें'),
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: ElevatedButton(
            onPressed: _goNext,
            style: ElevatedButton.styleFrom(
              backgroundColor: widget.isDarkTheme
                  ? const Color(0xFF112A52)
                  : Colors.white,
              foregroundColor: widget.isDarkTheme
                  ? const Color(0xFF99CDFF)
                  : widget.primaryBlue,
              elevation: 0,
              padding: const EdgeInsets.symmetric(vertical: 12),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
            child: AppText(
              _text(en: 'Next', hi: 'आगे'),
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
            ),
          ),
        ),
      ],
    );
  }
}

class _AppGuideSlideData {
  const _AppGuideSlideData({
    required this.icon,
    required this.titleEn,
    required this.titleHi,
    required this.bodyEn,
    required this.bodyHi,
    required this.gradients,
  });

  final IconData icon;
  final String titleEn;
  final String titleHi;
  final String bodyEn;
  final String bodyHi;
  final List<Color> gradients;
}
