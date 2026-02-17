import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_hi.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations? of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations);
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('hi'),
  ];

  /// No description provided for @accessGranted.
  ///
  /// In en, this message translates to:
  /// **'access granted'**
  String get accessGranted;

  /// No description provided for @accessNotAllowedForRoleRole.
  ///
  /// In en, this message translates to:
  /// **'access not allowed for role: \\\$role'**
  String get accessNotAllowedForRoleRole;

  /// No description provided for @account.
  ///
  /// In en, this message translates to:
  /// **'account'**
  String get account;

  /// No description provided for @accountScreen.
  ///
  /// In en, this message translates to:
  /// **'account screen'**
  String get accountScreen;

  /// No description provided for @activeTrip.
  ///
  /// In en, this message translates to:
  /// **'active trip'**
  String get activeTrip;

  /// No description provided for @admissionCharges.
  ///
  /// In en, this message translates to:
  /// **'admission charges:'**
  String get admissionCharges;

  /// No description provided for @admissionTime.
  ///
  /// In en, this message translates to:
  /// **'admission time'**
  String get admissionTime;

  /// No description provided for @admissionTime2.
  ///
  /// In en, this message translates to:
  /// **'admission time:'**
  String get admissionTime2;

  /// No description provided for @age.
  ///
  /// In en, this message translates to:
  /// **'age:'**
  String get age;

  /// No description provided for @ageInYears.
  ///
  /// In en, this message translates to:
  /// **'age in years'**
  String get ageInYears;

  /// No description provided for @ambulance.
  ///
  /// In en, this message translates to:
  /// **'ambulance'**
  String get ambulance;

  /// No description provided for @appNeedsToBeRestarted.
  ///
  /// In en, this message translates to:
  /// **'app needs to be restarted.'**
  String get appNeedsToBeRestarted;

  /// No description provided for @available247.
  ///
  /// In en, this message translates to:
  /// **'available 24/7'**
  String get available247;

  /// No description provided for @backToHome.
  ///
  /// In en, this message translates to:
  /// **'back to home'**
  String get backToHome;

  /// No description provided for @beatsPerMinute.
  ///
  /// In en, this message translates to:
  /// **'beats per minute'**
  String get beatsPerMinute;

  /// No description provided for @bellorEmergencyMedicalServices.
  ///
  /// In en, this message translates to:
  /// **'bellor emergency medical services'**
  String get bellorEmergencyMedicalServices;

  /// No description provided for @bellorEmergencyResponseSystem.
  ///
  /// In en, this message translates to:
  /// **'bellor emergency response system'**
  String get bellorEmergencyResponseSystem;

  /// No description provided for @billing.
  ///
  /// In en, this message translates to:
  /// **'billing'**
  String get billing;

  /// No description provided for @billingDetails.
  ///
  /// In en, this message translates to:
  /// **'billing details'**
  String get billingDetails;

  /// No description provided for @bloodPressure.
  ///
  /// In en, this message translates to:
  /// **'blood pressure'**
  String get bloodPressure;

  /// No description provided for @briefDescriptionOfSymptoms.
  ///
  /// In en, this message translates to:
  /// **'brief description of symptoms'**
  String get briefDescriptionOfSymptoms;

  /// No description provided for @call.
  ///
  /// In en, this message translates to:
  /// **'call'**
  String get call;

  /// No description provided for @callHospital.
  ///
  /// In en, this message translates to:
  /// **'call hospital'**
  String get callHospital;

  /// No description provided for @cancel.
  ///
  /// In en, this message translates to:
  /// **'cancel'**
  String get cancel;

  /// No description provided for @cathLab.
  ///
  /// In en, this message translates to:
  /// **'cath lab'**
  String get cathLab;

  /// No description provided for @centralAmbulanceServicesNewGpsTrackingSystemImplementedForAllDistrictAmbulances.
  ///
  /// In en, this message translates to:
  /// **'central ambulance services: new gps tracking system implemented for all district ambulances.'**
  String
  get centralAmbulanceServicesNewGpsTrackingSystemImplementedForAllDistrictAmbulances;

  /// No description provided for @changeProfilePicture.
  ///
  /// In en, this message translates to:
  /// **'change profile picture'**
  String get changeProfilePicture;

  /// No description provided for @chooseFromGallery.
  ///
  /// In en, this message translates to:
  /// **'choose from gallery'**
  String get chooseFromGallery;

  /// No description provided for @clearAllFilters.
  ///
  /// In en, this message translates to:
  /// **'clear all filters'**
  String get clearAllFilters;

  /// No description provided for @comingSoon.
  ///
  /// In en, this message translates to:
  /// **'coming soon'**
  String get comingSoon;

  /// No description provided for @completeTheForm.
  ///
  /// In en, this message translates to:
  /// **'complete the form'**
  String get completeTheForm;

  /// No description provided for @completeTrip.
  ///
  /// In en, this message translates to:
  /// **'complete trip'**
  String get completeTrip;

  /// No description provided for @connectionErrorPleaseTryAgain.
  ///
  /// In en, this message translates to:
  /// **'connection error. please try again.'**
  String get connectionErrorPleaseTryAgain;

  /// No description provided for @contactNumber.
  ///
  /// In en, this message translates to:
  /// **'contact number'**
  String get contactNumber;

  /// No description provided for @continueWithSelectedHospital.
  ///
  /// In en, this message translates to:
  /// **'continue with selected hospital'**
  String get continueWithSelectedHospital;

  /// No description provided for @couldNotAccessImage.
  ///
  /// In en, this message translates to:
  /// **'could not access image.'**
  String get couldNotAccessImage;

  /// No description provided for @createGreenTrip.
  ///
  /// In en, this message translates to:
  /// **'create green trip'**
  String get createGreenTrip;

  /// No description provided for @ctScan.
  ///
  /// In en, this message translates to:
  /// **'ct scan'**
  String get ctScan;

  /// No description provided for @currentStatus.
  ///
  /// In en, this message translates to:
  /// **'current status'**
  String get currentStatus;

  /// No description provided for @dateOfBirth.
  ///
  /// In en, this message translates to:
  /// **'date of birth'**
  String get dateOfBirth;

  /// No description provided for @departments.
  ///
  /// In en, this message translates to:
  /// **'departments:'**
  String get departments;

  /// No description provided for @destination.
  ///
  /// In en, this message translates to:
  /// **'destination'**
  String get destination;

  /// No description provided for @driver.
  ///
  /// In en, this message translates to:
  /// **'driver'**
  String get driver;

  /// No description provided for @edit.
  ///
  /// In en, this message translates to:
  /// **'edit'**
  String get edit;

  /// No description provided for @emailOrPhone.
  ///
  /// In en, this message translates to:
  /// **'email or phone'**
  String get emailOrPhone;

  /// No description provided for @emergencyHelplineNo.
  ///
  /// In en, this message translates to:
  /// **'emergency helpline no.'**
  String get emergencyHelplineNo;

  /// No description provided for @emergencyLevel.
  ///
  /// In en, this message translates to:
  /// **'emergency level'**
  String get emergencyLevel;

  /// No description provided for @emergencyType.
  ///
  /// In en, this message translates to:
  /// **'emergency type'**
  String get emergencyType;

  /// No description provided for @englishAndHindi.
  ///
  /// In en, this message translates to:
  /// **'english and hindi'**
  String get englishAndHindi;

  /// No description provided for @enterDashboard.
  ///
  /// In en, this message translates to:
  /// **'enter dashboard'**
  String get enterDashboard;

  /// No description provided for @enterPatientFullName.
  ///
  /// In en, this message translates to:
  /// **'enter patient full name'**
  String get enterPatientFullName;

  /// No description provided for @equipment.
  ///
  /// In en, this message translates to:
  /// **'equipment:'**
  String get equipment;

  /// No description provided for @errorLoadingData.
  ///
  /// In en, this message translates to:
  /// **'error loading data'**
  String get errorLoadingData;

  /// No description provided for @failedToLoadNearbyHospitals.
  ///
  /// In en, this message translates to:
  /// **'failed to load nearby hospitals'**
  String get failedToLoadNearbyHospitals;

  /// No description provided for @female.
  ///
  /// In en, this message translates to:
  /// **'female'**
  String get female;

  /// No description provided for @fetchingHospitalsWithin15kmRadius.
  ///
  /// In en, this message translates to:
  /// **'fetching hospitals within 15km radius'**
  String get fetchingHospitalsWithin15kmRadius;

  /// No description provided for @fillOther.
  ///
  /// In en, this message translates to:
  /// **'fill other'**
  String get fillOther;

  /// No description provided for @gender.
  ///
  /// In en, this message translates to:
  /// **'gender:'**
  String get gender;

  /// No description provided for @generalMedicine.
  ///
  /// In en, this message translates to:
  /// **'general medicine'**
  String get generalMedicine;

  /// No description provided for @healthCalendar.
  ///
  /// In en, this message translates to:
  /// **'health calendar'**
  String get healthCalendar;

  /// No description provided for @heartAttack.
  ///
  /// In en, this message translates to:
  /// **'heart attack'**
  String get heartAttack;

  /// No description provided for @stroke.
  ///
  /// In en, this message translates to:
  /// **'stroke'**
  String get stroke;

  /// No description provided for @heartRate.
  ///
  /// In en, this message translates to:
  /// **'heart rate'**
  String get heartRate;

  /// No description provided for @home.
  ///
  /// In en, this message translates to:
  /// **'home'**
  String get home;

  /// No description provided for @hospitalInformation.
  ///
  /// In en, this message translates to:
  /// **'hospital information'**
  String get hospitalInformation;

  /// No description provided for @hospitalName.
  ///
  /// In en, this message translates to:
  /// **'hospital name'**
  String get hospitalName;

  /// No description provided for @icuCharges.
  ///
  /// In en, this message translates to:
  /// **'icu charges:'**
  String get icuCharges;

  /// No description provided for @invalidCredentials.
  ///
  /// In en, this message translates to:
  /// **'invalid credentials'**
  String get invalidCredentials;

  /// No description provided for @jan182026.
  ///
  /// In en, this message translates to:
  /// **'jan 18 2026'**
  String get jan182026;

  /// No description provided for @jan202026.
  ///
  /// In en, this message translates to:
  /// **'jan 20 2026'**
  String get jan202026;

  /// No description provided for @languagesSupported.
  ///
  /// In en, this message translates to:
  /// **'languages supported'**
  String get languagesSupported;

  /// No description provided for @latestNews.
  ///
  /// In en, this message translates to:
  /// **'latest news'**
  String get latestNews;

  /// No description provided for @learnMore.
  ///
  /// In en, this message translates to:
  /// **'learn more'**
  String get learnMore;

  /// No description provided for @loading.
  ///
  /// In en, this message translates to:
  /// **'loading...'**
  String get loading;

  /// No description provided for @loadingNearbyHospitals.
  ///
  /// In en, this message translates to:
  /// **'loading nearby hospitals...'**
  String get loadingNearbyHospitals;

  /// No description provided for @loadingPatientData.
  ///
  /// In en, this message translates to:
  /// **'loading patient data...'**
  String get loadingPatientData;

  /// No description provided for @locationNotAvailable.
  ///
  /// In en, this message translates to:
  /// **'location not available'**
  String get locationNotAvailable;

  /// No description provided for @locationPermissionDenied.
  ///
  /// In en, this message translates to:
  /// **'location permission denied'**
  String get locationPermissionDenied;

  /// No description provided for @locationPermissionDeniedPleaseEnableLocationAccessInSettings.
  ///
  /// In en, this message translates to:
  /// **'location permission denied. please enable location access in settings.'**
  String get locationPermissionDeniedPleaseEnableLocationAccessInSettings;

  /// No description provided for @login.
  ///
  /// In en, this message translates to:
  /// **'login'**
  String get login;

  /// No description provided for @male.
  ///
  /// In en, this message translates to:
  /// **'male'**
  String get male;

  /// No description provided for @map.
  ///
  /// In en, this message translates to:
  /// **'map'**
  String get map;

  /// No description provided for @missionCompleted.
  ///
  /// In en, this message translates to:
  /// **'mission completed!'**
  String get missionCompleted;

  /// No description provided for @nA.
  ///
  /// In en, this message translates to:
  /// **'n/a'**
  String get nA;

  /// No description provided for @name.
  ///
  /// In en, this message translates to:
  /// **'name:'**
  String get name;

  /// No description provided for @navigate.
  ///
  /// In en, this message translates to:
  /// **'navigate'**
  String get navigate;

  /// No description provided for @noAmbulancesAvailable.
  ///
  /// In en, this message translates to:
  /// **'no ambulances available'**
  String get noAmbulancesAvailable;

  /// No description provided for @noData.
  ///
  /// In en, this message translates to:
  /// **'no data'**
  String get noData;

  /// No description provided for @noDriversAvailable.
  ///
  /// In en, this message translates to:
  /// **'no drivers available'**
  String get noDriversAvailable;

  /// No description provided for @noEventsScheduledToday.
  ///
  /// In en, this message translates to:
  /// **'no events scheduled today'**
  String get noEventsScheduledToday;

  /// No description provided for @noHospitalsFound.
  ///
  /// In en, this message translates to:
  /// **'no hospitals found'**
  String get noHospitalsFound;

  /// No description provided for @noPatientDataAvailable.
  ///
  /// In en, this message translates to:
  /// **'no patient data available'**
  String get noPatientDataAvailable;

  /// No description provided for @noPatientIsCurrentlyAssignedToYou.
  ///
  /// In en, this message translates to:
  /// **'no patient is currently assigned to you.'**
  String get noPatientIsCurrentlyAssignedToYou;

  /// No description provided for @noRecentUpdatesAvailable.
  ///
  /// In en, this message translates to:
  /// **'no recent updates available'**
  String get noRecentUpdatesAvailable;

  /// No description provided for @normalTransfer.
  ///
  /// In en, this message translates to:
  /// **'normal transfer'**
  String get normalTransfer;

  /// No description provided for @noUpdates.
  ///
  /// In en, this message translates to:
  /// **'no updates'**
  String get noUpdates;

  /// No description provided for @onTheWay.
  ///
  /// In en, this message translates to:
  /// **'on the way'**
  String get onTheWay;

  /// No description provided for @openInMaps.
  ///
  /// In en, this message translates to:
  /// **'open in maps'**
  String get openInMaps;

  /// No description provided for @other.
  ///
  /// In en, this message translates to:
  /// **'other'**
  String get other;

  /// No description provided for @overview.
  ///
  /// In en, this message translates to:
  /// **'overview'**
  String get overview;

  /// No description provided for @paid.
  ///
  /// In en, this message translates to:
  /// **'paid:'**
  String get paid;

  /// No description provided for @password.
  ///
  /// In en, this message translates to:
  /// **'password'**
  String get password;

  /// No description provided for @patient.
  ///
  /// In en, this message translates to:
  /// **'patient'**
  String get patient;

  /// No description provided for @patientDetails.
  ///
  /// In en, this message translates to:
  /// **'patient details'**
  String get patientDetails;

  /// No description provided for @patientInformation.
  ///
  /// In en, this message translates to:
  /// **'patient information'**
  String get patientInformation;

  /// No description provided for @patientMobile.
  ///
  /// In en, this message translates to:
  /// **'patient mobile'**
  String get patientMobile;

  /// No description provided for @patientName.
  ///
  /// In en, this message translates to:
  /// **'patient name'**
  String get patientName;

  /// No description provided for @patientName2.
  ///
  /// In en, this message translates to:
  /// **'patient name *'**
  String get patientName2;

  /// No description provided for @patientOnboard.
  ///
  /// In en, this message translates to:
  /// **'patient onboard'**
  String get patientOnboard;

  /// No description provided for @patientAdmitted.
  ///
  /// In en, this message translates to:
  /// **'patient admitted'**
  String get patientAdmitted;

  /// No description provided for @patientPhone.
  ///
  /// In en, this message translates to:
  /// **'patient phone'**
  String get patientPhone;

  /// No description provided for @pending.
  ///
  /// In en, this message translates to:
  /// **'pending:'**
  String get pending;

  /// No description provided for @pleaseCheckAppPermissionsInSettings.
  ///
  /// In en, this message translates to:
  /// **'please check app permissions in settings.'**
  String get pleaseCheckAppPermissionsInSettings;

  /// No description provided for @pleaseEnterBothMobileNoAndPassword.
  ///
  /// In en, this message translates to:
  /// **'please enter both mobile no. and password'**
  String get pleaseEnterBothMobileNoAndPassword;

  /// No description provided for @pleaseFillAllRequiredFields.
  ///
  /// In en, this message translates to:
  /// **'please fill all required fields'**
  String get pleaseFillAllRequiredFields;

  /// No description provided for @pleaseSelectAHospital.
  ///
  /// In en, this message translates to:
  /// **'please select a hospital'**
  String get pleaseSelectAHospital;

  /// No description provided for @postSurgeryTransfer.
  ///
  /// In en, this message translates to:
  /// **'post surgery transfer'**
  String get postSurgeryTransfer;

  /// No description provided for @pregnancyRelated.
  ///
  /// In en, this message translates to:
  /// **'pregnancy related'**
  String get pregnancyRelated;

  /// No description provided for @proceedToActiveTrip.
  ///
  /// In en, this message translates to:
  /// **'proceed to active trip'**
  String get proceedToActiveTrip;

  /// No description provided for @proceedToEmergencyLevel.
  ///
  /// In en, this message translates to:
  /// **'proceed to emergency level'**
  String get proceedToEmergencyLevel;

  /// No description provided for @profilePictureRemoved.
  ///
  /// In en, this message translates to:
  /// **'profile picture removed'**
  String get profilePictureRemoved;

  /// No description provided for @profilePictureUpdated.
  ///
  /// In en, this message translates to:
  /// **'profile picture updated!'**
  String get profilePictureUpdated;

  /// No description provided for @protocolUpdatedForHandlingCardiacArrestCasesWithRequiredDocumentation.
  ///
  /// In en, this message translates to:
  /// **'protocol updated for handling cardiac arrest cases with required documentation.'**
  String
  get protocolUpdatedForHandlingCardiacArrestCasesWithRequiredDocumentation;

  /// No description provided for @quickFilters.
  ///
  /// In en, this message translates to:
  /// **'quick filters'**
  String get quickFilters;

  /// No description provided for @reachedHospital.
  ///
  /// In en, this message translates to:
  /// **'reached hospital'**
  String get reachedHospital;

  /// No description provided for @readyToProceedAllSelectionsComplete.
  ///
  /// In en, this message translates to:
  /// **'ready to proceed - all selections complete'**
  String get readyToProceedAllSelectionsComplete;

  /// No description provided for @recentUpdates.
  ///
  /// In en, this message translates to:
  /// **'recent updates'**
  String get recentUpdates;

  /// No description provided for @refresh.
  ///
  /// In en, this message translates to:
  /// **'refresh'**
  String get refresh;

  /// No description provided for @relativeContact.
  ///
  /// In en, this message translates to:
  /// **'relative contact:'**
  String get relativeContact;

  /// No description provided for @relativeMobileNumber.
  ///
  /// In en, this message translates to:
  /// **'relative mobile number *'**
  String get relativeMobileNumber;

  /// No description provided for @removePhoto.
  ///
  /// In en, this message translates to:
  /// **'remove photo'**
  String get removePhoto;

  /// No description provided for @requiredDepartments.
  ///
  /// In en, this message translates to:
  /// **'required departments'**
  String get requiredDepartments;

  /// No description provided for @requiredEquipment.
  ///
  /// In en, this message translates to:
  /// **'required equipment'**
  String get requiredEquipment;

  /// No description provided for @retry.
  ///
  /// In en, this message translates to:
  /// **'retry'**
  String get retry;

  /// No description provided for @routeProgress.
  ///
  /// In en, this message translates to:
  /// **'route progress'**
  String get routeProgress;

  /// No description provided for @save.
  ///
  /// In en, this message translates to:
  /// **'save'**
  String get save;

  /// No description provided for @searchAmbulanceByNumberType.
  ///
  /// In en, this message translates to:
  /// **'search ambulance by number, type...'**
  String get searchAmbulanceByNumberType;

  /// No description provided for @searchConditions.
  ///
  /// In en, this message translates to:
  /// **'search conditions...'**
  String get searchConditions;

  /// No description provided for @searchDriverByNamePhone.
  ///
  /// In en, this message translates to:
  /// **'search driver by name, phone...'**
  String get searchDriverByNamePhone;

  /// No description provided for @searchHospitals.
  ///
  /// In en, this message translates to:
  /// **'search hospitals...'**
  String get searchHospitals;

  /// No description provided for @selectACondition.
  ///
  /// In en, this message translates to:
  /// **'select a condition'**
  String get selectACondition;

  /// No description provided for @selectADriver.
  ///
  /// In en, this message translates to:
  /// **'select a driver'**
  String get selectADriver;

  /// No description provided for @selectAHospitalToContinue.
  ///
  /// In en, this message translates to:
  /// **'select a hospital to continue'**
  String get selectAHospitalToContinue;

  /// No description provided for @selectAmbulanceAndDriver.
  ///
  /// In en, this message translates to:
  /// **'select ambulance & driver'**
  String get selectAmbulanceAndDriver;

  /// No description provided for @selectAnAmbulance.
  ///
  /// In en, this message translates to:
  /// **'select an ambulance'**
  String get selectAnAmbulance;

  /// No description provided for @selectCondition.
  ///
  /// In en, this message translates to:
  /// **'select condition *'**
  String get selectCondition;

  /// No description provided for @selectDateOfBirth.
  ///
  /// In en, this message translates to:
  /// **'select date of birth'**
  String get selectDateOfBirth;

  /// No description provided for @selectDestinationHospital.
  ///
  /// In en, this message translates to:
  /// **'select destination hospital'**
  String get selectDestinationHospital;

  /// No description provided for @selected.
  ///
  /// In en, this message translates to:
  /// **'selected'**
  String get selected;

  /// No description provided for @selectEmergencyType.
  ///
  /// In en, this message translates to:
  /// **'select emergency type'**
  String get selectEmergencyType;

  /// No description provided for @selectHospitalAndContinue.
  ///
  /// In en, this message translates to:
  /// **'select hospital & continue'**
  String get selectHospitalAndContinue;

  /// No description provided for @seriousAccident.
  ///
  /// In en, this message translates to:
  /// **'serious accident'**
  String get seriousAccident;

  /// No description provided for @services.
  ///
  /// In en, this message translates to:
  /// **'services'**
  String get services;

  /// No description provided for @settings.
  ///
  /// In en, this message translates to:
  /// **'settings'**
  String get settings;

  /// No description provided for @settingsScreen.
  ///
  /// In en, this message translates to:
  /// **'settings screen'**
  String get settingsScreen;

  /// No description provided for @settingsWillBeAvailableSoon.
  ///
  /// In en, this message translates to:
  /// **'settings will be available soon'**
  String get settingsWillBeAvailableSoon;

  /// No description provided for @severeBreathingDifficulty.
  ///
  /// In en, this message translates to:
  /// **'severe breathing difficulty'**
  String get severeBreathingDifficulty;

  /// No description provided for @shareLink.
  ///
  /// In en, this message translates to:
  /// **'share link'**
  String get shareLink;

  /// No description provided for @startNewEmergencyCase.
  ///
  /// In en, this message translates to:
  /// **'start new emergency case'**
  String get startNewEmergencyCase;

  /// No description provided for @status.
  ///
  /// In en, this message translates to:
  /// **'status:'**
  String get status;

  /// No description provided for @success.
  ///
  /// In en, this message translates to:
  /// **'success!'**
  String get success;

  /// No description provided for @summary.
  ///
  /// In en, this message translates to:
  /// **'summary'**
  String get summary;

  /// No description provided for @symptoms.
  ///
  /// In en, this message translates to:
  /// **'symptoms:'**
  String get symptoms;

  /// No description provided for @takeAPhoto.
  ///
  /// In en, this message translates to:
  /// **'take a photo'**
  String get takeAPhoto;

  /// No description provided for @tapToChooseFromAvailableDrivers.
  ///
  /// In en, this message translates to:
  /// **'tap to choose from available drivers'**
  String get tapToChooseFromAvailableDrivers;

  /// No description provided for @tapToChooseFromAvailableVehicles.
  ///
  /// In en, this message translates to:
  /// **'tap to choose from available vehicles'**
  String get tapToChooseFromAvailableVehicles;

  /// No description provided for @text10DigitMobileNumberForTracking.
  ///
  /// In en, this message translates to:
  /// **'10-digit mobile number for tracking'**
  String get text10DigitMobileNumberForTracking;

  /// No description provided for @thisScreenWillBeAvailableSoon.
  ///
  /// In en, this message translates to:
  /// **'this screen will be available soon'**
  String get thisScreenWillBeAvailableSoon;

  /// No description provided for @tokenMissingPleaseLoginAgain.
  ///
  /// In en, this message translates to:
  /// **'token missing, please login again'**
  String get tokenMissingPleaseLoginAgain;

  /// No description provided for @totalAmount.
  ///
  /// In en, this message translates to:
  /// **'total amount:'**
  String get totalAmount;

  /// No description provided for @treatmentCharges.
  ///
  /// In en, this message translates to:
  /// **'treatment charges:'**
  String get treatmentCharges;

  /// No description provided for @tripCreationFailedInvalidServerResponse.
  ///
  /// In en, this message translates to:
  /// **'trip creation failed: invalid server response'**
  String get tripCreationFailedInvalidServerResponse;

  /// No description provided for @tripDuration.
  ///
  /// In en, this message translates to:
  /// **'trip duration'**
  String get tripDuration;

  /// No description provided for @tryChangingYourSearchOrFilters.
  ///
  /// In en, this message translates to:
  /// **'try changing your search or filters'**
  String get tryChangingYourSearchOrFilters;

  /// No description provided for @underTreatment.
  ///
  /// In en, this message translates to:
  /// **'under treatment'**
  String get underTreatment;

  /// No description provided for @unknown.
  ///
  /// In en, this message translates to:
  /// **'unknown'**
  String get unknown;

  /// No description provided for @unknownHospital.
  ///
  /// In en, this message translates to:
  /// **'unknown hospital'**
  String get unknownHospital;

  /// No description provided for @updatePatientInformationBelow.
  ///
  /// In en, this message translates to:
  /// **'update patient information below'**
  String get updatePatientInformationBelow;

  /// No description provided for @updateTripStatus.
  ///
  /// In en, this message translates to:
  /// **'update trip status'**
  String get updateTripStatus;

  /// No description provided for @view.
  ///
  /// In en, this message translates to:
  /// **'view'**
  String get view;

  /// No description provided for @vitals.
  ///
  /// In en, this message translates to:
  /// **'vitals'**
  String get vitals;

  /// No description provided for @vitalsMonitoringWillBeAvailableSoon.
  ///
  /// In en, this message translates to:
  /// **'vitals monitoring will be available soon'**
  String get vitalsMonitoringWillBeAvailableSoon;

  /// No description provided for @welcomeWithName.
  ///
  /// In en, this message translates to:
  /// **'Welcome, {name}!'**
  String welcomeWithName(Object name);

  /// No description provided for @roleWithValue.
  ///
  /// In en, this message translates to:
  /// **'Role: {role}'**
  String roleWithValue(Object role);

  /// No description provided for @driverWithValue.
  ///
  /// In en, this message translates to:
  /// **'Driver: {driver}'**
  String driverWithValue(Object driver);

  /// No description provided for @etaInMinutes.
  ///
  /// In en, this message translates to:
  /// **'ETA: {minutes} min'**
  String etaInMinutes(Object minutes);

  /// No description provided for @hospitalsFoundCount.
  ///
  /// In en, this message translates to:
  /// **'{count} hospitals found'**
  String hospitalsFoundCount(Object count);

  /// No description provided for @remainingDistanceKm.
  ///
  /// In en, this message translates to:
  /// **'Remaining: {distance} km'**
  String remainingDistanceKm(Object distance);

  /// No description provided for @traveledDistanceKm.
  ///
  /// In en, this message translates to:
  /// **'Traveled: {distance} km'**
  String traveledDistanceKm(Object distance);

  /// No description provided for @viewingValue.
  ///
  /// In en, this message translates to:
  /// **'Viewing: {value}'**
  String viewingValue(Object value);

  /// No description provided for @failedToLoadDataWithError.
  ///
  /// In en, this message translates to:
  /// **'Failed to load data: {error}'**
  String failedToLoadDataWithError(Object error);

  /// No description provided for @failedToUpdateStatusWithError.
  ///
  /// In en, this message translates to:
  /// **'Failed to update status: {error}'**
  String failedToUpdateStatusWithError(Object error);

  /// No description provided for @statusUpdateFailedWithError.
  ///
  /// In en, this message translates to:
  /// **'Status update failed: {error}'**
  String statusUpdateFailedWithError(Object error);

  /// No description provided for @tripCreateFailedWithError.
  ///
  /// In en, this message translates to:
  /// **'Trip create failed: {error}'**
  String tripCreateFailedWithError(Object error);

  /// No description provided for @valueWithYears.
  ///
  /// In en, this message translates to:
  /// **'{value} years'**
  String valueWithYears(Object value);

  /// No description provided for @valueWithDays.
  ///
  /// In en, this message translates to:
  /// **'{value} days'**
  String valueWithDays(Object value);

  /// No description provided for @valueWithMinutes.
  ///
  /// In en, this message translates to:
  /// **'{value} min'**
  String valueWithMinutes(Object value);

  /// No description provided for @valueWithKm.
  ///
  /// In en, this message translates to:
  /// **'{value} km'**
  String valueWithKm(Object value);

  /// No description provided for @pdfWithSize.
  ///
  /// In en, this message translates to:
  /// **'PDF ({size})'**
  String pdfWithSize(Object size);

  /// No description provided for @emergencySelectedLabel.
  ///
  /// In en, this message translates to:
  /// **'{level} emergency selected'**
  String emergencySelectedLabel(Object level);

  /// No description provided for @emergencyTypeLabel.
  ///
  /// In en, this message translates to:
  /// **'{level} emergency'**
  String emergencyTypeLabel(Object level);

  /// No description provided for @percentCompleteLabel.
  ///
  /// In en, this message translates to:
  /// **'{value}% complete'**
  String percentCompleteLabel(Object value);

  /// No description provided for @requiredFieldsMissingLabel.
  ///
  /// In en, this message translates to:
  /// **'{count} required fields missing'**
  String requiredFieldsMissingLabel(Object count);

  /// No description provided for @moreItemsLabel.
  ///
  /// In en, this message translates to:
  /// **'+{count} more'**
  String moreItemsLabel(Object count);

  /// No description provided for @enterYourField.
  ///
  /// In en, this message translates to:
  /// **'Enter your {field}'**
  String enterYourField(Object field);

  /// No description provided for @enterFieldValue.
  ///
  /// In en, this message translates to:
  /// **'Enter {field}'**
  String enterFieldValue(Object field);

  /// No description provided for @accessNotAllowedForRole.
  ///
  /// In en, this message translates to:
  /// **'Access not allowed for role: {role}'**
  String accessNotAllowedForRole(Object role);
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'hi'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'hi':
      return AppLocalizationsHi();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
