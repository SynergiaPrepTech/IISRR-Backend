import { HTTP_STATUS_CODE } from "../../config/http.config.js";
import { ERROR_CODES } from "../../constants/errorCodes.constants.js";
import { APIERR } from "./AppError.js";

export class UnauthorizedError extends APIERR {
  constructor(message = "Please sign in", code = ERROR_CODES.UNAUTHENTICATED) {
    super(HTTP_STATUS_CODE["UNAUTHORIZED"], message);
    this.code = code;
  }
}
