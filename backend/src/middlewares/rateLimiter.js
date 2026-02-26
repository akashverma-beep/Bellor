const rateLimit = require("express-rate-limit");
const { env } = require("../config/env");

const defaultOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
};

const rateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX,
  ...defaultOptions,
});

function createRateLimiter(options = {}) {
  return rateLimit({
    windowMs: options.windowMs ?? env.RATE_LIMIT_WINDOW_MS,
    max: options.max ?? env.RATE_LIMIT_MAX,
    ...defaultOptions,
    ...options,
  });
}

module.exports = { rateLimiter, createRateLimiter };
