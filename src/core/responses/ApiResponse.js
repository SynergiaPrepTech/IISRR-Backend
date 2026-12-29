export const APIRES = (res, statusCode, data = null, message = "Success") =>
  res.status(statusCode).json({ success: true, message, data });
