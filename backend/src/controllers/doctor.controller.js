const { Op } = require("sequelize");
const { ApiError } = require("../utils/ApiError");
const { Patient } = require("../models");

function minsAgo(ts) {
  if (!ts) return null;
  const delta = Math.max(0, Math.floor((Date.now() - new Date(ts)) / 60000));
  return delta <= 1 ? "1 min ago" : `${delta} min ago`;
}

async function listPatients(req, res, next) {
  try {
    if (!req.user?.hospital_id)
      throw new ApiError(400, "User not linked to a hospital");

        if (!req.user?.hospital_id)
      throw new ApiError(400, "User not linked to a hospital");
        const assignedPatients = await Patient.findAll({
      where: { hospital_id: req.user.hospital_id, doctor_id: req.user.id },
      attributes: ["id", "name", "age", "gender", "symptoms", "diagnosis", "discharge_status", "updatedAt"],
      order: [["updatedAt", "DESC"]],
      limit: 200,
    });



    const patients = assignedPatients.map((patient) => {
      const dischargeStatus = (patient.discharge_status || "").toUpperCase();
      const isCritical = dischargeStatus === "ADMITTED" || dischargeStatus === "UNDER OBSERVATION";
      return {
        id: patient.id,
        name: patient.name,
        age: patient.age || null,
        gender: patient.gender || null,
        status: isCritical ? "CRITICAL" : "STABLE",
        caseType: isCritical ? "RED CASE" : "GREEN CASE",
        ward: null,
        bed: null,
        bp: null,
        spo2: null,
        note: patient.symptoms || patient.diagnosis || null,
        lastUpdated: minsAgo(patient.updatedAt),
      };
    });

    res.json({ success: true, patients });
  } catch (e) {
    next(e);
  }
}

module.exports = { listPatients };