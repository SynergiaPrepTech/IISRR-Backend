import { logger } from "../utils/logger.js";

const levelOf = (status) => {
  if (status >= 500) return "error";
  return status >= 400 ? "warn" : "info";
};

// One line per request. Bodies, headers and query strings are left out because
// they can hold passwords, tokens and codes.
export const requestLogger = (req, res, next) => {
  const start = performance.now();
  const path = req.originalUrl.split("?")[0];

  // "close" also fires when the client disconnects before the response is sent.
  res.on("close", () => {
    logger[levelOf(res.statusCode)]("Request", {
      method: req.method,
      path,
      status: res.statusCode,
      ms: Math.round(performance.now() - start),
      userId: req.auth?.userId,
      ...(!res.writableFinished && { aborted: true }),
    });
  });
  next();
};
