const User = require("./User");
const Hospital = require("./Hospital");
const Ambulance = require("./Ambulance");
const Driver = require("./Driver");
const Patient = require("./Patient");
const EmergencyTrip = require("./EmergencyTrip");
const GPSLog = require("./GPSLog");
const PatientVital = require("./PatientVital");
const PatientMedicine = require("./PatientMedicines");
const PatientReport = require("./PatientReport");
const Medicine = require("./Medicine");
const AmbulanceStaff = require("./AmbulanceStaff");


// ✅ NEW
const Relative = require("./Relative");
const DoctorProfile = require("./DoctorProfile");
const HospitalStaff = require("./HospitalStaff");

User.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
Hospital.hasMany(User, { foreignKey: "hospital_id", as: "staff" });

EmergencyTrip.belongsTo(Ambulance, { foreignKey: "ambulance_id", as: "ambulance" });
EmergencyTrip.belongsTo(Driver, { foreignKey: "driver_id", as: "driver" });
EmergencyTrip.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
EmergencyTrip.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
EmergencyTrip.belongsTo(User, { foreignKey: "staff_id", as: "staff" });
Patient.belongsTo(User, { foreignKey: "doctor_id", as: "doctor" });

GPSLog.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });
EmergencyTrip.hasMany(GPSLog, { foreignKey: "trip_id", as: "gps_logs" });

Patient.hasMany(PatientVital, { foreignKey: "patient_id", as: "vitals" });
PatientVital.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
PatientVital.belongsTo(User, { foreignKey: "doctor_id", as: "doctor" });
PatientVital.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
PatientVital.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });

Patient.hasMany(PatientMedicine, { foreignKey: "patient_id", as: "medicines" });
PatientMedicine.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
PatientMedicine.belongsTo(User, { foreignKey: "doctor_id", as: "doctor" });
PatientMedicine.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
PatientMedicine.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });

PatientMedicine.belongsTo(Medicine, { foreignKey: "medicine_id", as: "medicine" });
Medicine.hasMany(PatientMedicine, { foreignKey: "medicine_id", as: "patient_medicines" });

Patient.hasMany(PatientReport, { foreignKey: "patient_id", as: "reports" });
PatientReport.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
PatientReport.belongsTo(User, { foreignKey: "doctor_id", as: "doctor" });
PatientReport.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
PatientReport.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });

/* ✅ Role profile associations (IMPORTANT) */
User.hasOne(Relative, { foreignKey: "user_id", as: "relative_profile", onDelete: "CASCADE" });
Relative.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasOne(DoctorProfile, { foreignKey: "user_id", as: "doctor_profile", onDelete: "CASCADE" });
DoctorProfile.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasOne(HospitalStaff, { foreignKey: "user_id", as: "staff_profile", onDelete: "CASCADE" });
HospitalStaff.belongsTo(User, { foreignKey: "user_id", as: "user" });

User.hasOne(AmbulanceStaff, {
  foreignKey: "user_id",
  as: "ambulance_staff_profile",
  onDelete: "CASCADE",
});
AmbulanceStaff.belongsTo(User, {
  foreignKey: "user_id",
  as: "user",
});

AmbulanceStaff.belongsTo(Ambulance, {
  foreignKey: "ambulance_id",
  as: "ambulance",
});
Ambulance.hasMany(AmbulanceStaff, {
  foreignKey: "ambulance_id",
  as: "ambulance_staff_members",
});


module.exports = {
  User,
  Hospital,
  Ambulance,
  Driver,
  Patient,
  EmergencyTrip,
  GPSLog,
  PatientVital,
  PatientMedicine,
  PatientReport,
  Medicine,

  // ✅ NEW
  Relative,
  DoctorProfile,
  HospitalStaff,
  AmbulanceStaff,
};
