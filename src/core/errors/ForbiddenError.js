import { HTTP_STATUS_CODE } from "../../config/http.config.js";
import { ERROR_CODES } from "../../constants/errorCodes.constants.js";
import { APIERR } from "./AppError.js";

export class ForbiddenError extends APIERR {
  constructor(message = "You do not have access to this", code = ERROR_CODES.FORBIDDEN) {
    super(HTTP_STATUS_CODE["FORBIDDEN"], message);
    this.code = code;
  }
}
