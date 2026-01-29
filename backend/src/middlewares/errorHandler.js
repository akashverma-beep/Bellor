const { logger } = require("../config/logger");

function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;

  logger.error("Unhandled error", {
    statusCode,
    message: err.message,
    path: req.originalUrl,
    method: req.method,
    stack: err.stack,
    details: err.details || null,
  });

  res.status(statusCode).json({
    success: false,
    message: err.message || "Internal Server Error",
    details: err.details || null,
    ...(process.env.NODE_ENV !== "production" ? { stack: err.stack } : {}),
  });
}

module.exports = { errorHandler };
