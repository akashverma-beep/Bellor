const fs = require("fs");
const path = require("path");
const multer = require("multer");

const dest = path.join(__dirname, "..", "..", "uploads", "reports");
fs.mkdirSync(dest, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dest),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "");
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  if (file.mimetype === "application/pdf" || file.mimetype.startsWith("image/")) return cb(null, true);
  return cb(new Error("Only PDF or image files are allowed"));
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: 8 * 1024 * 1024 },
});
