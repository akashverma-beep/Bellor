"use strict";

/** Core schema for Bellor (Postgres) */
module.exports = {
  async up(queryInterface, Sequelize) {
    const { DataTypes } = Sequelize;

    // Hospitals
    await queryInterface.createTable("hospitals", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(150), allowNull: false },
      phone: { type: DataTypes.STRING(20) },
      latitude: { type: DataTypes.DECIMAL(10, 7) },
      longitude: { type: DataTypes.DECIMAL(10, 7) },
      is_registered: { type: DataTypes.BOOLEAN, defaultValue: false },
      address: { type: DataTypes.TEXT },
      google_place_id: { type: DataTypes.STRING(150), unique: true },
      source: { type: DataTypes.ENUM("DB", "GOOGLE"), allowNull: false, defaultValue: "DB" },
      rating: { type: DataTypes.DECIMAL(3, 2) },
      user_rating_count: { type: DataTypes.INTEGER },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
    await queryInterface.addIndex("hospitals", ["latitude", "longitude"], { name: "idx_hospitals_lat_lng" });

    // Users
    await queryInterface.createTable("users", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(100) },
      phone: { type: DataTypes.STRING(15), allowNull: false, unique: true },
      email: { type: DataTypes.STRING(100) },
      role: {
        type: DataTypes.ENUM("AMBULANCE_STAFF", "RELATIVE", "HOSPITAL_ADMIN", "DOCTOR", "SUPER_ADMIN"),
        allowNull: false,
      },
      hospital_id: {
        type: DataTypes.UUID,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      password_hash: { type: DataTypes.TEXT },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Ambulances
    await queryInterface.createTable("ambulances", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      vehicle_number: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      type: {
        type: DataTypes.ENUM("Basic Life Support", "Advanced Life Support", "Mobile ICU"),
        allowNull: false,
        defaultValue: "Basic Life Support",
      },
      status: {
        type: DataTypes.ENUM("Available", "On Duty", "Maintenance", "Out of Service"),
        allowNull: false,
        defaultValue: "Available",
      },
      icon_name: { type: DataTypes.STRING(50), defaultValue: "local_hospital" },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Drivers
    await queryInterface.createTable("drivers", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(255), allowNull: false },
      phone: { type: DataTypes.STRING(255), allowNull: false, unique: true },
      status: {
        type: DataTypes.ENUM("Available", "On Break", "On Duty", "Off Duty"),
        allowNull: false,
        defaultValue: "Available",
      },
      ambulance_id: {
        type: DataTypes.UUID,
        references: { model: "ambulances", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Medicines (lookup)
    await queryInterface.createTable("medicines", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      brand_name: { type: DataTypes.TEXT, allowNull: false },
      generic_name: { type: DataTypes.TEXT },
      composition: { type: DataTypes.TEXT },
      form: { type: DataTypes.TEXT },
      strength: { type: DataTypes.TEXT },
      route: { type: DataTypes.TEXT },
      manufacturer: { type: DataTypes.TEXT },
      mrp: { type: DataTypes.DECIMAL(10, 2) },
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    });

    // Patients
    await queryInterface.createTable("patients", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      name: { type: DataTypes.STRING(100), allowNull: false },
      relative_phone: { type: DataTypes.STRING(15), allowNull: false },
      age: { type: DataTypes.INTEGER },
      gender: { type: DataTypes.STRING(10) },
      symptoms: { type: DataTypes.TEXT },
      diagnosis: { type: DataTypes.TEXT },
      treatment_summary: { type: DataTypes.TEXT },
      discharge_status: { type: DataTypes.STRING(30) },
      id_card_type: { type: DataTypes.TEXT },
      id_card_number: { type: DataTypes.TEXT },
      hospital_id: {
        type: DataTypes.UUID,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      ambulance_id: {
        type: DataTypes.UUID,
        references: { model: "ambulances", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      registered_by_staff_id: {
        type: DataTypes.UUID,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      doctor_id: {
        type: DataTypes.UUID,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
    await queryInterface.addIndex("patients", ["hospital_id", "discharge_status"], { name: "idx_patients_hospital_status" });

    // Emergency trips
    await queryInterface.createTable("emergency_trips", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      ambulance_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "ambulances", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      driver_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "drivers", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      patient_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "patients", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      },
      staff_id: {
        type: DataTypes.UUID,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      emergency_level: { type: DataTypes.ENUM("RED", "GREEN"), allowNull: false },
      status: { type: DataTypes.STRING(30), defaultValue: "ON_WAY" },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
    await queryInterface.addIndex("emergency_trips", ["hospital_id", "status"], { name: "idx_trips_hospital_status" });
    await queryInterface.addIndex("emergency_trips", ["ambulance_id", "status"], { name: "idx_trips_ambulance_status" });

    // GPS logs (no updatedAt)
    await queryInterface.createTable("gps_logs", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      trip_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "emergency_trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      latitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
      longitude: { type: DataTypes.DECIMAL(10, 7), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
    await queryInterface.addIndex("gps_logs", ["trip_id", "createdAt"], { name: "idx_gps_trip_created" });

    // Patient vitals
    await queryInterface.createTable("patient_vitals", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      patient_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "patients", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      doctor_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      trip_id: {
        type: DataTypes.UUID,
        references: { model: "emergency_trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      bp_systolic: DataTypes.INTEGER,
      bp_diastolic: DataTypes.INTEGER,
      pulse: DataTypes.INTEGER,
      spo2: DataTypes.INTEGER,
      temperature_c: DataTypes.DECIMAL(4, 1),
      respiratory_rate: DataTypes.INTEGER,
      blood_glucose: DataTypes.INTEGER,
      chief_complaint: DataTypes.TEXT,
      provisional_diagnosis: DataTypes.TEXT,
      investigations: DataTypes.TEXT,
      clinical_notes: DataTypes.TEXT,
      diagnosis: DataTypes.TEXT,
      notes: DataTypes.TEXT,
      recorded_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Patient reports
    await queryInterface.createTable("patient_reports", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      patient_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "patients", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      doctor_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      trip_id: {
        type: DataTypes.UUID,
        references: { model: "emergency_trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      report_type: DataTypes.TEXT,
      title: { type: DataTypes.TEXT, allowNull: false },
      file_url: { type: DataTypes.TEXT, allowNull: false },
      mime_type: DataTypes.TEXT,
      file_size_bytes: DataTypes.BIGINT,
      notes: DataTypes.TEXT,
      meta: DataTypes.JSONB,
    });

    // Patient medicines (junction)
    await queryInterface.createTable("patient_medicines", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      patient_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "patients", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      doctor_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      trip_id: {
        type: DataTypes.UUID,
        references: { model: "emergency_trips", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      medicine_id: {
        type: DataTypes.UUID,
        references: { model: "medicines", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: { type: DataTypes.TEXT },
      dose: { type: DataTypes.TEXT },
      frequency: { type: DataTypes.TEXT },
      duration_days: { type: DataTypes.INTEGER },
      route: { type: DataTypes.TEXT },
      instructions: { type: DataTypes.TEXT },
      status: { type: DataTypes.ENUM("ACTIVE", "STOPPED"), allowNull: false, defaultValue: "ACTIVE" },
      start_date: { type: DataTypes.DATEONLY },
      end_date: { type: DataTypes.DATEONLY },
      prn: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    });

    // Relatives
    await queryInterface.createTable("relatives", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      relative_name: { type: DataTypes.STRING(100) },
      relative_mobile_no: { type: DataTypes.STRING(15) },
      email: { type: DataTypes.STRING(100) },
      is_active: { type: DataTypes.BOOLEAN },
      patient_name: { type: DataTypes.STRING(100) },
      patient_mobile_no: { type: DataTypes.STRING(15) },
      address: { type: DataTypes.TEXT },
      relation_type: { type: DataTypes.STRING(50) },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Doctors profile
    await queryInterface.createTable("doctors", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      doctor_name: { type: DataTypes.STRING(100) },
      doctor_mobile_no: { type: DataTypes.STRING(15) },
      email: { type: DataTypes.STRING(100) },
      is_active: { type: DataTypes.BOOLEAN },
      doctor_code: { type: DataTypes.STRING(50) },
      department: { type: DataTypes.STRING(100) },
      address: { type: DataTypes.TEXT },
      availability_days: { type: DataTypes.STRING(120) },
      availability_from: { type: DataTypes.TIME },
      availability_to: { type: DataTypes.TIME },
      consultation_fee: { type: DataTypes.DECIMAL(10, 2) },
      specialization: { type: DataTypes.STRING(100) },
      qualification: { type: DataTypes.STRING(120) },
      experience_years: { type: DataTypes.INTEGER },
      license_number: { type: DataTypes.STRING(100) },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Hospital staff
    await queryInterface.createTable("hospital_staff", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      hospital_id: {
        type: DataTypes.UUID,
        references: { model: "hospitals", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: { type: DataTypes.STRING(100) },
      phone: { type: DataTypes.STRING(15) },
      email: { type: DataTypes.STRING(100) },
      is_active: { type: DataTypes.BOOLEAN },
      designation: { type: DataTypes.STRING(100) },
      department: { type: DataTypes.STRING(100) },
      shift_type: { type: DataTypes.STRING(50) },
      createdAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updatedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });

    // Ambulance staff
    await queryInterface.createTable("ambulance_staff", {
      id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        unique: true,
        references: { model: "users", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "CASCADE",
      },
      ambulance_id: {
        type: DataTypes.UUID,
        references: { model: "ambulances", key: "id" },
        onUpdate: "CASCADE",
        onDelete: "SET NULL",
      },
      name: { type: DataTypes.STRING(100) },
      phone: { type: DataTypes.STRING(15) },
      email: { type: DataTypes.STRING(100) },
      is_active: { type: DataTypes.BOOLEAN },
      designation: { type: DataTypes.STRING(100) },
      license_number: { type: DataTypes.STRING(100) },
      shift_type: { type: DataTypes.STRING(50) },
      created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
      updated_at: { type: DataTypes.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
  },

  async down(queryInterface) {
    // Drop in reverse order to satisfy FKs and enums
    await queryInterface.dropTable("ambulance_staff");
    await queryInterface.dropTable("hospital_staff");
    await queryInterface.dropTable("doctors");
    await queryInterface.dropTable("relatives");
    await queryInterface.dropTable("patient_medicines");
    await queryInterface.dropTable("patient_reports");
    await queryInterface.dropTable("patient_vitals");
    await queryInterface.dropTable("gps_logs");
    await queryInterface.dropTable("emergency_trips");
    await queryInterface.dropTable("patients");
    await queryInterface.dropTable("medicines");
    await queryInterface.dropTable("drivers");
    await queryInterface.dropTable("ambulances");
    await queryInterface.dropTable("users");
    await queryInterface.dropTable("hospitals");

    // Cleanup enums explicitly (Postgres)
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_hospitals_source";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_users_role";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_ambulances_type";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_ambulances_status";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_drivers_status";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_emergency_trips_emergency_level";`);
    await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "enum_patient_medicines_status";`);
  },
};
