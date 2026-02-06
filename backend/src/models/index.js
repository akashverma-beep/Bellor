const User = require("./User");
const Hospital = require("./Hospital");
const Ambulance = require("./Ambulance");
const Driver = require("./Driver");
const Patient = require("./Patient");
const EmergencyTrip = require("./EmergencyTrip");
const GPSLog = require("./GPSLog");
const Sequelize = require("../config/db");


User.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
Hospital.hasMany(User, { foreignKey: "hospital_id", as: "staff" });

EmergencyTrip.belongsTo(Ambulance, { foreignKey: "ambulance_id", as: "ambulance" });
EmergencyTrip.belongsTo(Driver, { foreignKey: "driver_id", as: "driver" });
EmergencyTrip.belongsTo(Patient, { foreignKey: "patient_id", as: "patient" });
EmergencyTrip.belongsTo(Hospital, { foreignKey: "hospital_id", as: "hospital" });
EmergencyTrip.belongsTo(User, { foreignKey: "staff_id", as: "staff" });


GPSLog.belongsTo(EmergencyTrip, { foreignKey: "trip_id", as: "trip" });
EmergencyTrip.hasMany(GPSLog, { foreignKey: "trip_id", as: "gps_logs" });

module.exports = {
  Sequelize,
  User,
  Hospital,
  Ambulance,
  Driver,
  Patient,
  EmergencyTrip,
  GPSLog,
};
