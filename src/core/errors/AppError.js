class APIERR extends Error {
  constructor(
    statusCode,
    message = "Something Went Wrong",
    data = null,
    error = [],
    stack,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.data = data;
    this.error = error;
    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}
export { APIERR };
