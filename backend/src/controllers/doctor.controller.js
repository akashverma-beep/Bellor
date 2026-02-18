const { Op } = require("sequelize");
const { ApiError } = require("../utils/ApiError");
const {
  Patient,
  PatientVital,
  PatientMedicine,
  PatientReport,
  EmergencyTrip,
  Medicine,
} = require("../models");

function minsAgo(ts) {
  if (!ts) return null;
  const delta = Math.max(0, Math.floor((Date.now() - new Date(ts)) / 60000));
  return delta <= 1 ? "1 min ago" : `${delta} min ago`;
}

async function assertPatientInHospital(patientId, hospitalId) {
  const patient = await Patient.findByPk(patientId);
  if (!patient) throw new ApiError(404, "Patient not found");
  if (patient.hospital_id && String(patient.hospital_id) !== String(hospitalId)) {
    throw new ApiError(403, "Patient is not in your hospital");
  }
  return patient;
}

async function listPatients(req, res, next) {
  try {
    if (!req.user?.hospital_id) throw new ApiError(400, "User not linked to a hospital");

    const role = String(req.user.role).toUpperCase();
    // Doctors: only patients assigned to them AND in their hospital.
    // Hospital admins: all patients in their hospital.
    const whereClause = role === "DOCTOR"
      ? { hospital_id: req.user.hospital_id, doctor_id: req.user.id }
      : { hospital_id: req.user.hospital_id };

    const assignedPatients = await Patient.findAll({
      where: whereClause,
      attributes: [
        "id",
        "name",
        "age",
        "gender",
        "symptoms",
        "diagnosis",
        "discharge_status",
        "updatedAt",
      ],
      order: [["updatedAt", "DESC"]],
      limit: 200,
    });

    const patients = assignedPatients.map((patient) => {
      const dischargeStatus = (patient.discharge_status || "").toUpperCase();
      const isCritical =
        dischargeStatus === "ADMITTED" || dischargeStatus === "UNDER OBSERVATION";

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

async function getPatientDetails(req, res, next) {
  try {
    const patient = await assertPatientInHospital(
      req.params.patientId,
      req.user.hospital_id
    );

    const [vitals, medicines, reportsRaw, doctor] = await Promise.all([
      PatientVital.findAll({
        where: { patient_id: patient.id },
        order: [["recorded_at", "DESC"]],
        limit: 50,
      }),

      PatientMedicine.findAll({
        where: { patient_id: patient.id },
        include: [{ model: Medicine, as: "medicine", required: false }],
        order: [
          ["start_date", "DESC NULLS LAST"],
          ["id", "DESC"],
        ],
      }),

      PatientReport.findAll({
        where: { patient_id: patient.id },
        order: [["id", "DESC"]],
      }),

      patient.getDoctor({ attributes: ["id", "name", "phone", "email"] }),
    ]);

    const reports = (reportsRaw || []).map((r) => {
      const obj = r.toJSON();
      if (!obj.createdAt) obj.createdAt = obj.created_at || new Date();
      return obj;
    });

    const patientWithDoctor = patient.toJSON();
    patientWithDoctor.doctor = doctor ? doctor.toJSON() : null;

    res.json({ success: true, patient: patientWithDoctor, vitals, medicines, reports });
  } catch (e) {
    next(e);
  }
}

async function createVitals(req, res, next) {
  try {
    const patient = await assertPatientInHospital(
      req.params.patientId,
      req.user.hospital_id
    );
    const body = req.body || {};

    const chiefComplaint = body.chief_complaint ?? body.chiefComplaint ?? null;
    const provisionalDiagnosis = body.provisional_diagnosis ?? body.provisionalDiagnosis ?? null;
    const investigations = body.investigations ?? null;
    const clinicalNotes = body.clinical_notes ?? body.clinicalNotes ?? null;
    const primaryDiagnosis = body.diagnosis ?? null;

    const vital = await PatientVital.create({
      patient_id: patient.id,
      hospital_id: req.user.hospital_id,
      doctor_id: req.user.id,
      trip_id: null,
      bp_systolic: body.bp_systolic ?? null,
      bp_diastolic: body.bp_diastolic ?? null,
      pulse: body.pulse ?? null,
      spo2: body.spo2 ?? null,
      temperature_c: body.temperature_c ?? null,
      respiratory_rate: body.respiratory_rate ?? null,
      blood_glucose: body.blood_glucose ?? null,
      chief_complaint: chiefComplaint,
      provisional_diagnosis: provisionalDiagnosis,
      investigations,
      clinical_notes: clinicalNotes,
      diagnosis: primaryDiagnosis,
      notes: body.notes || null,
    });

    if (primaryDiagnosis) await patient.update({ diagnosis: primaryDiagnosis });

    res.status(201).json({ success: true, vital });
  } catch (e) {
    next(e);
  }
}

async function saveMedicines(req, res, next) {
  try {
    const patient = await assertPatientInHospital(
      req.params.patientId,
      req.user.hospital_id
    );
    const body = req.body || {};
    const hospitalId = patient.hospital_id || req.user.hospital_id;
    if (!hospitalId) throw new ApiError(400, "Hospital is required for medicines");
    const doctorId = req.user.id || patient.doctor_id;

    const singleMedicineId = body.medicineId || body.medicine_id || null;
    const singleName =
      body.name ||
      body.brandName ||
      body.brand_name ||
      body.genericName ||
      body.generic_name ||
      null;

    if (singleMedicineId || singleName) {
      const created = await PatientMedicine.create({
        patient_id: patient.id,
        hospital_id: hospitalId,
        doctor_id: doctorId,
        trip_id: null,

        // Avoid FK errors if medicine master entry not present
        medicine_id: singleMedicineId || null,
        name: singleName,

        dose: body.dose || null,
        frequency: body.frequency || null,
        duration_days: body.durationDays ?? body.duration_days ?? null,
        route: body.route || null,
        instructions: body.instructions || null,

        status: "ACTIVE",
        start_date: body.start_date || body.startDate || new Date(),
        end_date: body.end_date || body.endDate || null,

        prn: body.prn === true || body.prn === "true" ? true : false,
      });

      return res.status(201).json({ success: true, medicine: created });
    }

    // ✅ BULK REPLACE MODE
    const items = Array.isArray(body.items) ? body.items : [];
    if (!items.length)
      return res
        .status(400)
        .json({ success: false, message: "No medicines provided" });

    await PatientMedicine.destroy({ where: { patient_id: patient.id } });

    const payload = items.map((m) => ({
      patient_id: patient.id,
      hospital_id: hospitalId,
      doctor_id: doctorId,
      trip_id: null,

      // Avoid FK errors if master record not present
      medicine_id: m.medicineId || m.medicine_id || m.medicine_id || null,
      name: m.name || m.brandName || m.brand_name || null,

      dose: m.dose || null,
      frequency: m.frequency || m.freq || null,
      duration_days: m.durationDays ?? m.duration_days ?? m.days ?? null,
      route: m.route || null,
      instructions: m.instructions || null,

      status: "ACTIVE",
      start_date: m.start_date || new Date(),
      end_date: m.end_date || null,

      prn: m.prn === true || m.prn === "true" ? true : false,
    }));

    const medicines = await PatientMedicine.bulkCreate(payload);
    return res.json({ success: true, medicines });
  } catch (e) {
    next(e);
  }
}

async function updateMedicineStatus(req, res, next) {
  try {
    const patient = await assertPatientInHospital(
      req.params.patientId,
      req.user.hospital_id
    );
    const { medicineId } = req.params;
    const { status } = req.body || {};

    const med = await PatientMedicine.findOne({
      where: { id: medicineId, patient_id: patient.id },
    });
    if (!med) throw new ApiError(404, "Medicine not found");

    await med.update({ status: status || "STOPPED" });
    res.json({ success: true, medicine: med });
  } catch (e) {
    next(e);
  }
}

async function createReport(req, res, next) {
  try {
    const patient = await assertPatientInHospital(
      req.params.patientId,
      req.user.hospital_id
    );
    const file = req.file;
    const body = req.body || {};

    const fileUrl = file
      ? `/uploads/reports/${file.filename}`
      : body.file_url || body.report_url;

    if (!fileUrl) throw new ApiError(400, "report file is required");

    const report = await PatientReport.create({
      patient_id: patient.id,
      hospital_id: req.user.hospital_id,
      doctor_id: req.user.id,
      trip_id: null,
      report_type: body.report_type || "REPORT",
      title: body.title || file?.originalname || "Report",
      file_url: fileUrl,
      mime_type: file?.mimetype || body.mime_type || null,
      file_size_bytes: file?.size || body.file_size_bytes || null,
      notes: body.notes || null,
      meta: file ? { originalName: file.originalname } : null,
    });

    const reportObj = report.toJSON();
    if (!reportObj.createdAt) reportObj.createdAt = reportObj.created_at || new Date();

    res.status(201).json({ success: true, report: reportObj });
  } catch (e) {
    next(e);
  }
}

module.exports = {
  listPatients,
  getPatientDetails,
  createVitals,
  saveMedicines,
  updateMedicineStatus,
  createReport,
};
