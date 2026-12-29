import { HTTP_STATUS_CODE } from "../../config/http.config.js";
import { ERROR_CODES } from "../../constants/errorCodes.constants.js";
import { APIERR } from "./AppError.js";

export class ConflictError extends APIERR {
  constructor(message = "Already exists", code = ERROR_CODES.CONFLICT) {
    super(HTTP_STATUS_CODE["CONFLICT"], message);
    this.code = code;
  }
}
