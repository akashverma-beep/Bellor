const User = require("./User");
const Ambulance = require("./Ambulance");
const Driver = require("./Driver");
const Hospital = require("./Hospital");
const Patient = require("./Patient");
const EmergencyTrip = require("./EmergencyTrip");
const GPSLog = require("./GPSLog");

// ✅ Associations (match your FK constraints)
Driver.belongsTo(Ambulance, { foreignKey: "ambulance_id", as: "ambulance" });
Ambulance.hasMany(Driver, { foreignKey: "ambulance_id", as: "drivers" });

EmergencyTrip.belongsTo(Ambulance, { foreignKey: "ambulance_id", as: "ambulance" });
EmergencyTrip.belongsTo(Driver, { foreignKey: "driver_id", as: "driver" });
EmergencyTrip.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
EmergencyTrip.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });

GPSLog.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });
EmergencyTrip.hasMany(GPSLog, { foreignKey: "trip_id", as: "gps_logs" });

module.exports = {
  User,
  Ambulance,
  Driver,
  Hospital,
  Patient,
  EmergencyTrip,
  GPSLog
};
