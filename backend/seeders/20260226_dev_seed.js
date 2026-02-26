"use strict";

const { randomUUID } = require("crypto");
const bcrypt = require("bcryptjs");

module.exports = {
  async up(queryInterface) {
    const now = new Date();

    // Hospital
    const hospitalId = randomUUID();
    await queryInterface.bulkInsert("hospitals", [
      {
        id: hospitalId,
        name: "Dev Hospital",
        phone: "9999911111",
        latitude: 28.6139,
        longitude: 77.209,
        is_registered: true,
        address: "Dev Test Address",
        source: "DB",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    // Admin user
    const adminId = randomUUID();
    const adminPassword = await bcrypt.hash("password123", 10);
    await queryInterface.bulkInsert("users", [
      {
        id: adminId,
        name: "Dev Admin",
        phone: "9999900001",
        email: "admin@dev.test",
        role: "HOSPITAL_ADMIN",
        hospital_id: hospitalId,
        password_hash: adminPassword,
        is_active: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    // Ambulance
    const ambulanceId = randomUUID();
    await queryInterface.bulkInsert("ambulances", [
      {
        id: ambulanceId,
        vehicle_number: "DEV-AMB-001",
        type: "Basic Life Support",
        status: "Available",
        icon_name: "local_hospital",
        is_active: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    // Driver
    await queryInterface.bulkInsert("drivers", [
      {
        id: randomUUID(),
        name: "Dev Driver",
        phone: "9999900002",
        status: "Available",
        ambulance_id: ambulanceId,
        is_active: true,
        createdAt: now,
        updatedAt: now,
      },
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete("drivers", { phone: "9999900002" });
    await queryInterface.bulkDelete("ambulances", { vehicle_number: "DEV-AMB-001" });
    await queryInterface.bulkDelete("users", { phone: "9999900001" });
    await queryInterface.bulkDelete("hospitals", { name: "Dev Hospital" });
  },
};
