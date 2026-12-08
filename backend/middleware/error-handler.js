function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = error.statusCode || error.status || 500;
  let message = error.message || 'Internal server error.';
  let details;

  if (error.name === 'ValidationError') {
    statusCode = 400;
    message = 'Task validation failed.';
    details = Object.values(error.errors).map(({ path, message: detail }) => ({
      field: path,
      message: detail,
    }));
  } else if (error.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for "${error.path}".`;
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A task with the provided unique value already exists.';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body contains invalid JSON.';
  } else if (error.name === 'MongoServerError' ||
             error.name === 'MongooseServerSelectionError' ||
             error.name === 'MongoNetworkError') {
    statusCode = 503;
    message = 'The database is temporarily unavailable.';
  } else if (statusCode === 500) {
    message = 'Internal server error.';
  }

  if (statusCode >= 500) {
    console.error(`Request failed (${error.name || 'Error'}).`);
  }

  return res.status(statusCode).json({
    message,
    ...(details ? { details } : {}),
  });
}

module.exports = errorHandler;
