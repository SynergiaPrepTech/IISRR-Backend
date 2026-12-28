import { HTTP_STATUS_CODE } from "../config/http.config.js";
import { isRedisUnavailable } from "../config/redis.config.js";
import { ERROR_CODES } from "../constants/errorCodes.constants.js";
import { APIERR } from "../core/errors/AppError.js";
import { logger } from "../utils/logger.js";

// Express recognises error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
  if (error instanceof APIERR) {
    return res.status(error.statusCode).json({
      success: false,
      code: error.code,
      message: error.message,
      data: error.data,
      errors: error.error,
    });
  }

  // Bad requests rejected by Express itself, such as malformed JSON.
  if (error.expose && error.status < 500) {
    return res.status(error.status).json({
      success: false,
      code: ERROR_CODES.VALIDATION_FAILED,
      message: "The request could not be read",
      data: null,
      errors: [],
    });
  }

  if (isRedisUnavailable(error)) {
    logger.error("Redis unavailable", { method: req.method, path: req.path });
    return res
      .set("Retry-After", "5")
      .status(HTTP_STATUS_CODE["SERVICE UNAVAILABLE"])
      .json({
        success: false,
        code: ERROR_CODES.SERVICE_UNAVAILABLE,
        message:
          "The service is temporarily unavailable, please try again shortly",
        data: null,
        errors: [],
      });
  }

  logger.error("Unhandled error", {
    method: req.method,
    path: req.path,
    stack: error.stack,
  });
  return res.status(500).json({
    success: false,
    code: ERROR_CODES.INTERNAL,
    message: "Something went wrong",
    data: null,
    errors: [],
  });
};
