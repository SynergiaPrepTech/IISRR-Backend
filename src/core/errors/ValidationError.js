import { HTTP_STATUS_CODE } from "../../config/http.config.js";
import { ERROR_CODES } from "../../constants/errorCodes.constants.js";
import { APIERR } from "./AppError.js";

export class ValidationError extends APIERR {
  constructor(message = "Invalid input", error = [], code = ERROR_CODES.VALIDATION_FAILED) {
    super(HTTP_STATUS_CODE["BAD REQUEST"], message, null, error);
    this.code = code;
  }
}
