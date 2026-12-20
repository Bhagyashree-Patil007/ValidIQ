const notFound = (req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  if (err.code === 11000) {
    return res.status(409).json({
      message: "Unable to complete registration with the provided information.",
    });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((item) => item.message);
    return res.status(400).json({
      message: messages[0] || "Validation error.",
      errors: messages,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Invalid identifier format.",
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    message:
      statusCode >= 500
        ? "An unexpected server error occurred."
        : err.message,
  });
};

module.exports = { notFound, errorHandler };
