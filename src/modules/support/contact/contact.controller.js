import { HTTP_STATUS_CODE } from "../../../config/http.config.js";
import { ValidationError } from "../../../core/errors/ValidationError.js";
import { APIRES } from "../../../core/responses/ApiResponse.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { serializeMessage } from "./contact.serializer.js";
import {
  listMessages,
  receiveMessage,
  removeMessage,
  setMessageStatus,
} from "./contact.service.js";
import { listQuerySchema, messageSchema } from "./contact.validation.js";

// The website's contact form expects refused fields as a 422 in this format;
// see docs/api-integration.md in its repository.
export const checkMessage = (req, res, next) => {
  const result = messageSchema.safeParse(req.body ?? {});
  if (result.success) {
    req.body = result.data;
    return next();
  }
  const fields = {};
  for (const { path, message } of result.error.issues) fields[path[0] ?? "message"] ??= message;
  return res.status(422).json({ success: false, error: { message: "Invalid input", fields } });
};

export const submit = asyncHandler(async (req, res) => {
  const id = await receiveMessage(req.body);
  return APIRES(res, HTTP_STATUS_CODE.CREATED, { id }, "Message received");
});

export const list = asyncHandler(async (req, res) => {
  // Express 5 makes req.query read-only, so validate() cannot replace it.
  const query = listQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new ValidationError(
      "Invalid input",
      query.error.issues.map(({ path, message }) => ({ field: path.join("."), message })),
    );
  }
  const { items, total } = await listMessages(query.data);
  const { page, limit } = query.data;
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, {
    items: items.map(serializeMessage),
    page,
    limit,
    total,
  });
});

// The audit log names the message, never who wrote it or what it says.
export const setStatus = asyncHandler(async (req, res) => {
  const message = await setMessageStatus(req.params.messageId, req.body.status);
  res.locals.audit = { targetId: message.id, details: { status: message.status } };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, serializeMessage(message), "Message updated");
});

export const remove = asyncHandler(async (req, res) => {
  await removeMessage(req.params.messageId);
  res.locals.audit = { targetId: req.params.messageId, details: { change: "deleted" } };
  return APIRES(res, HTTP_STATUS_CODE.SUCCESS, null, "Message deleted");
});
