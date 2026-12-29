import { HTTP_STATUS_CODE } from "../../config/http.config.js";
import { ERROR_CODES } from "../../constants/errorCodes.constants.js";
import { APIERR } from "./AppError.js";

export class NotFoundError extends APIERR {
  constructor(message = "Not found", code = ERROR_CODES.NOT_FOUND) {
    super(HTTP_STATUS_CODE["NOT FOUND"], message);
    this.code = code;
  }
}
