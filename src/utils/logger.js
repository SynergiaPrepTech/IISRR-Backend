const write = (level, message, details = {}) => {
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level,
    message,
    ...details,
  });
  (level === "error" ? console.error : console.log)(line);
};

export const logger = {
  info: (message, details) => write("info", message, details),
  warn: (message, details) => write("warn", message, details),
  error: (message, details) => write("error", message, details),
};
