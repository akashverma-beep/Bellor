const sequelize = require("../config/db");

const User = require("./User");
const Ambulance = require("./Ambulance");
const Driver = require("./Driver");
const Hospital = require("./Hospital");
const Patient = require("./Patient");
const EmergencyTrip = require("./EmergencyTrip");
const GPSLog = require("./GPSLog");

/* =========================
   ASSOCIATIONS
========================= */

// Ambulance ↔ Driver
Ambulance.hasMany(Driver, { foreignKey: "ambulance_id" });
Driver.belongsTo(Ambulance, { foreignKey: "ambulance_id" });

// Emergency Trip relations
EmergencyTrip.belongsTo(Ambulance, { foreignKey: "ambulance_id" });
EmergencyTrip.belongsTo(Driver, { foreignKey: "driver_id" });
EmergencyTrip.belongsTo(Patient, { foreignKey: "patient_id" });
EmergencyTrip.belongsTo(Hospital, { foreignKey: "hospital_id" });

// GPS logs
EmergencyTrip.hasMany(GPSLog, { foreignKey: "trip_id" });
GPSLog.belongsTo(EmergencyTrip, { foreignKey: "trip_id" });

module.exports = {
  sequelize,
  User,
  Ambulance,
  Driver,
  Hospital,
  Patient,
  EmergencyTrip,
  GPSLog
};
