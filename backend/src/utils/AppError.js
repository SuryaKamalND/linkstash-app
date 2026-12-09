// An expected error with an HTTP status code. errorHandler turns it into JSON.
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
