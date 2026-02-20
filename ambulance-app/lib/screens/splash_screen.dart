import 'package:ambulance_app/screens/home_screen.dart';
import 'package:flutter/material.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _introController;
  late final Animation<double> _logoFade;
  late final Animation<double> _logoScale;
  late final Animation<double> _haloScale;
  late final Animation<Offset> _textSlide;

  @override
  void initState() {
    super.initState();

    _introController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1700),
    );

    _logoFade = CurvedAnimation(
      parent: _introController,
      curve: const Interval(0.0, 0.55, curve: Curves.easeOut),
    );

    _logoScale = Tween<double>(begin: 0.82, end: 1.0).animate(
      CurvedAnimation(
        parent: _introController,
        curve: const Interval(0.0, 0.7, curve: Curves.easeOutBack),
      ),
    );

    _haloScale = Tween<double>(begin: 0.86, end: 1.08).animate(
      CurvedAnimation(
        parent: _introController,
        curve: const Interval(0.2, 0.9, curve: Curves.easeInOut),
      ),
    );

    _textSlide = Tween<Offset>(begin: const Offset(0, 0.24), end: Offset.zero)
        .animate(
          CurvedAnimation(
            parent: _introController,
            curve: const Interval(0.25, 0.95, curve: Curves.easeOutCubic),
          ),
        );

    _introController.forward();
    _openHomeAfterSplash();
  }

  Future<void> _openHomeAfterSplash() async {
    await Future<void>.delayed(const Duration(milliseconds: 1800));
    if (!mounted) return;

    Navigator.of(context).pushReplacement(
      PageRouteBuilder(
        transitionDuration: const Duration(milliseconds: 700),
        pageBuilder: (context, animation, secondaryAnimation) {
          return FadeTransition(
            opacity: CurvedAnimation(parent: animation, curve: Curves.easeOut),
            child: const HomeScreen(),
          );
        },
      ),
    );
  }

  @override
  void dispose() {
    _introController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    const splashBgTop = Color(0xFFF7FBFF);
    const splashBgMid = Color(0xFFEAF4FF);
    const splashBgBottom = Color(0xFFDDEEFF);

    return Scaffold(
      backgroundColor: splashBgTop,
      body: Stack(
        children: [
          Positioned.fill(
            child: DecoratedBox(
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [splashBgTop, splashBgMid, splashBgBottom],
                ),
              ),
            ),
          ),
          Positioned(
            top: -120,
            left: -80,
            child: Container(
              width: 290,
              height: 290,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFF55A8E6).withValues(alpha: 0.12),
              ),
            ),
          ),
          Positioned(
            bottom: -110,
            right: -70,
            child: Container(
              width: 260,
              height: 260,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: const Color(0xFF00B9EA).withValues(alpha: 0.1),
              ),
            ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 10),
              child: Stack(
                children: [
                  Align(
                    alignment: Alignment.center,
                    child: SlideTransition(
                      position: _textSlide,
                      child: FadeTransition(
                        opacity: _logoFade,
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            AnimatedBuilder(
                              animation: _introController,
                              builder: (context, child) {
                                return SizedBox(
                                  width: 210,
                                  height: 210,
                                  child: Stack(
                                    alignment: Alignment.center,
                                    children: [
                                      Transform.scale(
                                        scale: _haloScale.value,
                                        child: Container(
                                          width: 178,
                                          height: 178,
                                          decoration: BoxDecoration(
                                            shape: BoxShape.circle,
                                            color: const Color(0xFF71B5E9)
                                                .withValues(
                                                  alpha:
                                                      0.08 +
                                                      (_introController.value *
                                                          0.08),
                                                ),
                                          ),
                                        ),
                                      ),
                                      ScaleTransition(
                                        scale: _logoScale,
                                        child: Container(
                                          width: 148,
                                          height: 148,
                                          padding: const EdgeInsets.all(18),
                                          decoration: BoxDecoration(
                                            color: Colors.white,
                                            borderRadius: BorderRadius.circular(
                                              34,
                                            ),
                                            border: Border.all(
                                              color: const Color(0xFFD4E7F7),
                                              width: 1.3,
                                            ),
                                            boxShadow: [
                                              BoxShadow(
                                                color: const Color(
                                                  0xFF80B9E6,
                                                ).withValues(alpha: 0.34),
                                                blurRadius: 34,
                                                spreadRadius: 3,
                                                offset: const Offset(0, 16),
                                              ),
                                            ],
                                          ),
                                          child: ClipRRect(
                                            borderRadius: BorderRadius.circular(
                                              20,
                                            ),
                                            child: Image.asset(
                                              'assets/images/logo.png',
                                              fit: BoxFit.contain,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                            const SizedBox(height: 12),
                            const Text(
                              'BELLOR',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: Color(0xFF0E4F87),
                                fontSize: 42,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.6,
                                height: 1.0,
                              ),
                            ),
                            const SizedBox(height: 8),
                            Text(
                              'Emergency Medical Response',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                color: const Color(
                                  0xFF2A689A,
                                ).withValues(alpha: 0.92),
                                fontSize: 16,
                                fontWeight: FontWeight.w600,
                                letterSpacing: 0.3,
                              ),
                            ),
                            const SizedBox(height: 22),
                            Container(
                              width: 184,
                              height: 6,
                              decoration: BoxDecoration(
                                color: const Color(0xFFD2E7F8),
                                borderRadius: BorderRadius.circular(999),
                              ),
                              clipBehavior: Clip.antiAlias,
                              child: Align(
                                alignment: Alignment.centerLeft,
                                child: AnimatedBuilder(
                                  animation: _introController,
                                  builder: (context, child) {
                                    return FractionallySizedBox(
                                      widthFactor: _introController.value.clamp(
                                        0.0,
                                        1.0,
                                      ),
                                      child: Container(
                                        decoration: const BoxDecoration(
                                          gradient: LinearGradient(
                                            colors: [
                                              Color(0xFF1C7ED6),
                                              Color(0xFF1DB6E8),
                                            ],
                                          ),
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
                    ),
                  ),
                  Align(
                    alignment: Alignment.bottomCenter,
                    child: FadeTransition(
                      opacity: _logoFade,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'BELLOR PRIVATE LIMITED',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              color: const Color(
                                0xFF265B87,
                              ).withValues(alpha: 0.9),
                              fontSize: 13,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 1.0,
                            ),
                          ),
                          const SizedBox(height: 8),
                        ],
                      ),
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
