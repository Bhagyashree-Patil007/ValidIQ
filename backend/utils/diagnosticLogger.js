const PRODUCT_FIELDS = new Set([
  "founder",
  "title",
  "description",
  "category",
  "expectedPrice",
  "image",
  "imagePublicId",
]);

const safeErrorName = (error) => {
  if (typeof error?.name !== "string") {
    return "Error";
  }

  const name = error.name.replace(/[^A-Za-z0-9_.-]/g, "");
  return name.slice(0, 80) || "Error";
};

const safeErrorMessage = (error) => {
  const name = safeErrorName(error);

  if (error instanceof AggregateError) {
    return `Operation failed with ${error.errors.length} underlying errors.`;
  }

  if (name === "ValidationError") {
    const fields = Object.keys(error.errors || {}).filter((field) =>
      PRODUCT_FIELDS.has(field)
    );
    return fields.length
      ? `Product validation failed for fields: ${fields.join(", ")}.`
      : "Product validation failed.";
  }

  if (name === "CastError") {
    const field = PRODUCT_FIELDS.has(error.path) ? error.path : "unknown";
    return `Database rejected a value for product field: ${field}.`;
  }

  if (/^(Mongo|Mongoose)/.test(name)) {
    return "Database operation failed.";
  }

  const message =
    typeof error?.message === "string" && error.message.trim()
      ? error.message.trim()
      : "An unexpected error occurred.";

  return message
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, "[REDACTED_MONGODB_URI]")
    .replace(/cloudinary:\/\/[^\s"'<>]+/gi, "[REDACTED_CLOUDINARY_URI]")
    .replace(/\bBearer\s+\S+/gi, "Bearer [REDACTED]")
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, "[REDACTED_TOKEN]")
    .replace(
      /\b(api[_-]?key|api[_-]?secret|secret|password|token|authorization)\b(\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi,
      "$1$2[REDACTED]"
    )
    .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]")
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[REDACTED_URL]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 500);
};

const logDiagnostic = (operation, status, error) => {
  const record = {
    timestamp: new Date().toISOString(),
    operation,
    status,
  };

  if (error) {
    record.error = {
      name: safeErrorName(error),
      message: safeErrorMessage(error),
    };
  }

  const writeLog = status === "failed" ? console.error : console.info;
  writeLog(JSON.stringify(record));
};

module.exports = { logDiagnostic };
