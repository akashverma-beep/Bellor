import 'package:ambulance_app/l10n/app_localizations.dart';

class AppLocalizer {
  AppLocalizer._();

  static final RegExp _devanagariPattern = RegExp(r'[\u0900-\u097F]');
  static final RegExp _pathLikePattern = RegExp(
    r'^(?:package:|assets/|\.{0,2}/|[A-Za-z]:\\)',
  );
  static final RegExp _emailPattern = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  static final List<_PatternRule> _patternRules = <_PatternRule>[
    _PatternRule(
      RegExp(r'^welcome,\s*(.+)!$', caseSensitive: false),
      (match, l10n) => l10n.welcomeWithName(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^role:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.roleWithValue(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^driver:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.driverWithValue(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^eta:\s*(.+)\s*min$', caseSensitive: false),
      (match, l10n) => l10n.etaInMinutes(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(\d+)\s+hospitals found$', caseSensitive: false),
      (match, l10n) => l10n.hospitalsFoundCount(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^remaining:\s*(.+)\s*km$', caseSensitive: false),
      (match, l10n) => l10n.remainingDistanceKm(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^traveled:\s*(.+)\s*km$', caseSensitive: false),
      (match, l10n) => l10n.traveledDistanceKm(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^viewing:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.viewingValue(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^failed to load data:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.failedToLoadDataWithError(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^failed to update status:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.failedToUpdateStatusWithError(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^status update failed:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.statusUpdateFailedWithError(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^trip create failed:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.tripCreateFailedWithError(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+years$', caseSensitive: false),
      (match, l10n) => l10n.valueWithYears(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+days$', caseSensitive: false),
      (match, l10n) => l10n.valueWithDays(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+mins?$', caseSensitive: false),
      (match, l10n) => l10n.valueWithMinutes(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+km$', caseSensitive: false),
      (match, l10n) => l10n.valueWithKm(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^pdf\s*\((.+)\)$', caseSensitive: false),
      (match, l10n) => l10n.pdfWithSize(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+emergency selected$', caseSensitive: false),
      (match, l10n) =>
          l10n.emergencySelectedLabel(_translateInline(match.group(1)!, l10n)),
    ),
    _PatternRule(
      RegExp(r'^(.+)\s+emergency$', caseSensitive: false),
      (match, l10n) =>
          l10n.emergencyTypeLabel(_translateInline(match.group(1)!, l10n)),
    ),
    _PatternRule(
      RegExp(r'^(\d+)\s+required fields? missing$', caseSensitive: false),
      (match, l10n) => l10n.requiredFieldsMissingLabel(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^\+(\d+)\s+more$', caseSensitive: false),
      (match, l10n) => l10n.moreItemsLabel(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^enter your\s+(.+)$', caseSensitive: false),
      (match, l10n) =>
          l10n.enterYourField(_translateInline(match.group(1)!, l10n)),
    ),
    _PatternRule(
      RegExp(r'^enter\s+(.+)$', caseSensitive: false),
      (match, l10n) =>
          l10n.enterFieldValue(_translateInline(match.group(1)!, l10n)),
    ),
    _PatternRule(
      RegExp(r'^access not allowed for role:\s*(.+)$', caseSensitive: false),
      (match, l10n) => l10n.accessNotAllowedForRole(match.group(1)!),
    ),
    _PatternRule(
      RegExp(r'^(.+)%\s+complete$', caseSensitive: false),
      (match, l10n) => l10n.percentCompleteLabel(match.group(1)!),
    ),
  ];

  static String translate(
    String input, {
    required bool isHindi,
    required AppLocalizations l10n,
  }) {
    if (!isHindi || input.isEmpty) {
      return input;
    }

    if (_devanagariPattern.hasMatch(input)) {
      return input;
    }

    final trimmed = input.trim();
    if (trimmed.isEmpty) {
      return input;
    }

    if (_pathLikePattern.hasMatch(trimmed) || _emailPattern.hasMatch(trimmed)) {
      return input;
    }

    final exact = _resolveExact(trimmed.toLowerCase(), l10n);
    if (exact != null) {
      return _preservePadding(input, exact);
    }

    for (final rule in _patternRules) {
      final match = rule.pattern.firstMatch(trimmed);
      if (match != null) {
        return _preservePadding(input, rule.replace(match, l10n));
      }
    }

    return input;
  }

  static String _translateInline(String value, AppLocalizations l10n) {
    final exact = _resolveExact(value.trim().toLowerCase(), l10n);
    return exact ?? value;
  }

  static String? _resolveExact(String input, AppLocalizations l10n) {
    switch (input) {
      case '10-digit mobile number for tracking':
        return l10n.text10DigitMobileNumberForTracking;
      case 'access granted':
        return l10n.accessGranted;
      case 'access not allowed for role: \\\$role':
        return l10n.accessNotAllowedForRoleRole;
      case 'account':
        return l10n.account;
      case 'account screen':
        return l10n.accountScreen;
      case 'active trip':
        return l10n.activeTrip;
      case 'admission charges:':
        return l10n.admissionCharges;
      case 'admission time':
        return l10n.admissionTime;
      case 'admission time:':
        return l10n.admissionTime2;
      case 'age in years':
        return l10n.ageInYears;
      case 'age:':
        return l10n.age;
      case 'ambulance':
        return l10n.ambulance;
      case 'red':
        return 'गंभीर';
      case 'green':
        return 'सामान्य';
      case 'app needs to be restarted.':
        return l10n.appNeedsToBeRestarted;
      case 'available 24/7':
        return l10n.available247;
      case 'back to home':
        return l10n.backToHome;
      case 'beats per minute':
        return l10n.beatsPerMinute;
      case 'bellor emergency medical services':
        return l10n.bellorEmergencyMedicalServices;
      case 'bellor emergency response system':
        return l10n.bellorEmergencyResponseSystem;
      case 'billing':
        return l10n.billing;
      case 'billing details':
        return l10n.billingDetails;
      case 'blood pressure':
        return l10n.bloodPressure;
      case 'brief description of symptoms':
        return l10n.briefDescriptionOfSymptoms;
      case 'call':
        return l10n.call;
      case 'call hospital':
        return l10n.callHospital;
      case 'cancel':
        return l10n.cancel;
      case 'cath lab':
        return l10n.cathLab;
      case 'central ambulance services: new gps tracking system implemented for all district ambulances.':
        return l10n
            .centralAmbulanceServicesNewGpsTrackingSystemImplementedForAllDistrictAmbulances;
      case 'change profile picture':
        return l10n.changeProfilePicture;
      case 'choose from gallery':
        return l10n.chooseFromGallery;
      case 'clear all filters':
        return l10n.clearAllFilters;
      case 'coming soon':
        return l10n.comingSoon;
      case 'complete the form':
        return l10n.completeTheForm;
      case 'complete trip':
        return l10n.completeTrip;
      case 'connection error. please try again.':
        return l10n.connectionErrorPleaseTryAgain;
      case 'contact number':
        return l10n.contactNumber;
      case 'continue with selected hospital':
        return l10n.continueWithSelectedHospital;
      case 'could not access image.':
        return l10n.couldNotAccessImage;
      case 'create green trip':
        return l10n.createGreenTrip;
      case 'create normal trip':
        return l10n.createGreenTrip;
      case 'ct scan':
        return l10n.ctScan;
      case 'current status':
        return l10n.currentStatus;
      case 'date of birth':
        return l10n.dateOfBirth;
      case 'departments:':
        return l10n.departments;
      case 'destination':
        return l10n.destination;
      case 'driver':
        return l10n.driver;
      case 'staff':
        return 'स्टाफ';
      case 'duty staff':
      case 'duty_staff':
        return 'ड्यूटी स्टाफ';
      case 'ambulance staff':
      case 'ambulance_staff':
        return 'एम्बुलेंस स्टाफ';
      case 'edit':
        return l10n.edit;
      case 'email or phone':
        return l10n.emailOrPhone;
      case 'emergency helpline no.':
        return l10n.emergencyHelplineNo;
      case 'emergency level':
        return l10n.emergencyLevel;
      case 'emergency type':
        return l10n.emergencyType;
      case 'emergency ambulance':
        return 'आपातकालीन एम्बुलेंस';
      case 'english and hindi':
        return l10n.englishAndHindi;
      case 'enter dashboard':
        return l10n.enterDashboard;
      case 'enter patient full name':
        return l10n.enterPatientFullName;
      case 'equipment:':
        return l10n.equipment;
      case 'error loading data':
        return l10n.errorLoadingData;
      case 'failed to load nearby hospitals':
        return l10n.failedToLoadNearbyHospitals;
      case 'female':
        return l10n.female;
      case 'fetching hospitals within 15km radius':
        return l10n.fetchingHospitalsWithin15kmRadius;
      case 'fill other':
        return l10n.fillOther;
      case 'gender:':
        return l10n.gender;
      case 'general medicine':
        return l10n.generalMedicine;
      case 'health calendar':
        return l10n.healthCalendar;
      case 'heart attack':
        return l10n.heartAttack;
      case 'stroke':
        return l10n.stroke;
      case 'heart rate':
        return l10n.heartRate;
      case 'home':
        return l10n.home;
      case 'hospital information':
        return l10n.hospitalInformation;
      case 'hospital name':
        return l10n.hospitalName;
      case 'icu charges:':
        return l10n.icuCharges;
      case 'invalid credentials':
        return l10n.invalidCredentials;
      case 'jan 18 2026':
        return l10n.jan182026;
      case 'jan 20 2026':
        return l10n.jan202026;
      case 'languages supported':
        return l10n.languagesSupported;
      case 'latest news':
        return l10n.latestNews;
      case 'learn more':
        return l10n.learnMore;
      case 'loading nearby hospitals...':
        return l10n.loadingNearbyHospitals;
      case 'loading patient data...':
        return l10n.loadingPatientData;
      case 'loading...':
        return l10n.loading;
      case 'location not available':
        return l10n.locationNotAvailable;
      case 'location permission denied':
        return l10n.locationPermissionDenied;
      case 'location permission denied. please enable location access in settings.':
        return l10n
            .locationPermissionDeniedPleaseEnableLocationAccessInSettings;
      case 'login':
        return l10n.login;
      case 'male':
        return l10n.male;
      case 'map':
        return l10n.map;
      case 'medical support':
        return 'चिकित्सकीय सहायता';
      case 'mission completed!':
        return l10n.missionCompleted;
      case 'n/a':
        return l10n.nA;
      case 'name:':
        return l10n.name;
      case 'navigate':
        return l10n.navigate;
      case 'no ambulances available':
        return l10n.noAmbulancesAvailable;
      case 'no data':
        return l10n.noData;
      case 'no drivers available':
        return l10n.noDriversAvailable;
      case 'no events scheduled today':
        return l10n.noEventsScheduledToday;
      case 'no hospitals found':
        return l10n.noHospitalsFound;
      case 'no patient data available':
        return l10n.noPatientDataAvailable;
      case 'no patient is currently assigned to you.':
        return l10n.noPatientIsCurrentlyAssignedToYou;
      case 'no recent updates available':
        return l10n.noRecentUpdatesAvailable;
      case 'no updates':
        return l10n.noUpdates;
      case 'normal transfer':
        return l10n.normalTransfer;
      case 'on the way':
        return l10n.onTheWay;
      case 'open in maps':
        return l10n.openInMaps;
      case 'other':
        return l10n.other;
      case 'overview':
        return l10n.overview;
      case 'paid:':
        return l10n.paid;
      case 'password':
        return l10n.password;
      case 'patient':
        return l10n.patient;
      case 'patient details':
        return l10n.patientDetails;
      case 'patient information':
        return l10n.patientInformation;
      case 'patient mobile':
        return l10n.patientMobile;
      case 'patient name':
        return l10n.patientName;
      case 'patient name *':
        return l10n.patientName2;
      case 'patient onboard':
        return l10n.patientOnboard;
      case 'patient admitted':
        return l10n.patientAdmitted;
      case 'patient phone':
        return l10n.patientPhone;
      case 'pending:':
        return l10n.pending;
      case 'please check app permissions in settings.':
        return l10n.pleaseCheckAppPermissionsInSettings;
      case 'please enter both mobile no. and password':
        return l10n.pleaseEnterBothMobileNoAndPassword;
      case 'please fill all required fields':
        return l10n.pleaseFillAllRequiredFields;
      case 'please select a hospital':
        return l10n.pleaseSelectAHospital;
      case 'post surgery transfer':
        return l10n.postSurgeryTransfer;
      case 'pregnancy related':
        return l10n.pregnancyRelated;
      case 'proceed to active trip':
        return l10n.proceedToActiveTrip;
      case 'proceed to emergency level':
        return l10n.proceedToEmergencyLevel;
      case 'profile picture removed':
        return l10n.profilePictureRemoved;
      case 'profile picture updated!':
        return l10n.profilePictureUpdated;
      case 'protocol updated for handling cardiac arrest cases with required documentation.':
        return l10n
            .protocolUpdatedForHandlingCardiacArrestCasesWithRequiredDocumentation;
      case 'quick filters':
        return l10n.quickFilters;
      case 'reached hospital':
        return l10n.reachedHospital;
      case 'ready to proceed - all selections complete':
        return l10n.readyToProceedAllSelectionsComplete;
      case 'recent updates':
        return l10n.recentUpdates;
      case 'refresh':
        return l10n.refresh;
      case 'relative contact:':
        return l10n.relativeContact;
      case 'relative mobile number *':
        return l10n.relativeMobileNumber;
      case 'remove photo':
        return l10n.removePhoto;
      case 'required departments':
        return l10n.requiredDepartments;
      case 'required equipment':
        return l10n.requiredEquipment;
      case 'retry':
        return l10n.retry;
      case 'route progress':
        return l10n.routeProgress;
      case 'save':
        return l10n.save;
      case 'search ambulance by number, type...':
        return l10n.searchAmbulanceByNumberType;
      case 'search conditions...':
        return l10n.searchConditions;
      case 'search driver by name, phone...':
        return l10n.searchDriverByNamePhone;
      case 'search hospitals...':
        return l10n.searchHospitals;
      case 'select a condition':
        return l10n.selectACondition;
      case 'select a driver':
        return l10n.selectADriver;
      case 'select a hospital to continue':
        return l10n.selectAHospitalToContinue;
      case 'select ambulance & driver':
        return l10n.selectAmbulanceAndDriver;
      case 'select an ambulance':
        return l10n.selectAnAmbulance;
      case 'select condition *':
        return l10n.selectCondition;
      case 'select date of birth':
        return l10n.selectDateOfBirth;
      case 'select destination hospital':
        return l10n.selectDestinationHospital;
      case 'select emergency type':
        return l10n.selectEmergencyType;
      case 'select hospital & continue':
        return l10n.selectHospitalAndContinue;
      case 'selected':
        return l10n.selected;
      case 'serious accident':
        return l10n.seriousAccident;
      case 'services':
        return l10n.services;
      case 'settings':
        return l10n.settings;
      case 'settings screen':
        return l10n.settingsScreen;
      case 'settings will be available soon':
        return l10n.settingsWillBeAvailableSoon;
      case 'severe breathing difficulty':
        return l10n.severeBreathingDifficulty;
      case 'share link':
        return l10n.shareLink;
      case 'start new emergency case':
        return l10n.startNewEmergencyCase;
      case 'status:':
        return l10n.status;
      case 'success!':
        return l10n.success;
      case 'summary':
        return l10n.summary;
      case 'symptoms:':
        return l10n.symptoms;
      case 'take a photo':
        return l10n.takeAPhoto;
      case 'tap to choose from available drivers':
        return l10n.tapToChooseFromAvailableDrivers;
      case 'tap to choose from available vehicles':
        return l10n.tapToChooseFromAvailableVehicles;
      case 'this screen will be available soon':
        return l10n.thisScreenWillBeAvailableSoon;
      case 'token missing, please login again':
        return l10n.tokenMissingPleaseLoginAgain;
      case 'total amount:':
        return l10n.totalAmount;
      case 'treatment charges:':
        return l10n.treatmentCharges;
      case 'trip creation failed: invalid server response':
        return l10n.tripCreationFailedInvalidServerResponse;
      case 'trip duration':
        return l10n.tripDuration;
      case 'try changing your search or filters':
        return l10n.tryChangingYourSearchOrFilters;
      case 'under treatment':
        return l10n.underTreatment;
      case '24/7 helpline':
        return '24x7 हेल्पलाइन';
      case 'unknown':
        return l10n.unknown;
      case 'unknown hospital':
        return l10n.unknownHospital;
      case 'update patient information below':
        return l10n.updatePatientInformationBelow;
      case 'update trip status':
        return l10n.updateTripStatus;
      case 'view':
        return l10n.view;
      case 'vitals':
        return l10n.vitals;
      case 'vitals monitoring will be available soon':
        return l10n.vitalsMonitoringWillBeAvailableSoon;
      default:
        return null;
    }
  }

  static String _preservePadding(String original, String translated) {
    final leading = RegExp(r'^\s*').stringMatch(original) ?? '';
    final trailing = RegExp(r'\s*$').stringMatch(original) ?? '';
    return '$leading${translated.trim()}$trailing';
  }
}

class _PatternRule {
  const _PatternRule(this.pattern, this.replace);

  final RegExp pattern;
  final String Function(RegExpMatch match, AppLocalizations l10n) replace;
}
