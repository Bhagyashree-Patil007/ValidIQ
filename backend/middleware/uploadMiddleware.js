const path = require("path");
const multer = require("multer");
const { logDiagnostic } = require("../utils/diagnosticLogger");

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

function allowedExtension(file) {
  const extension = path.extname(file.originalname || "").toLowerCase();
  const allowed = ALLOWED_TYPES[file.mimetype] || [];
  return allowed.includes(extension) ? extension : "";
}

function hasUnsafeOriginalName(originalName) {
  if (typeof originalName !== "string" || !originalName.trim()) {
    return true;
  }

  return (
    originalName.includes("\0") ||
    originalName.includes("..") ||
    originalName.includes("/") ||
    originalName.includes("\\")
  );
}

function fileFilter(_req, file, callback) {
  if (hasUnsafeOriginalName(file.originalname) || !allowedExtension(file)) {
    const error = new Error("Only JPEG, PNG, and WebP images are allowed.");
    error.statusCode = 400;
    callback(error);
    return;
  }

  callback(null, true);
}

const upload = multer({
  storage: multer.memoryStorage(),
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
});

function uploadErrorMessage(error) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return "Image must be 2 MB or smaller.";
  }

  if (error.code === "LIMIT_UNEXPECTED_FILE" || error.code === "LIMIT_FILE_COUNT") {
    return "Only one image can be uploaded.";
  }

  return error.message || "Image upload failed.";
}

const uploadProductImage = (req, res, next) => {
  const operation =
    req.method === "POST" ? "product.create" : "product.update";
  logDiagnostic(`${operation}.request_received`, "received");

  const contentType = req.headers["content-type"] || "";

  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    next();
    return;
  }

  logDiagnostic(`${operation}.image_upload.started`, "started");

  upload.single("image")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    logDiagnostic(`${operation}.image_upload.failed`, "failed", error);
    error.statusCode = error.statusCode || 400;
    error.message = uploadErrorMessage(error);
    next(error);
  });
};

function matchesSignature(buffer, mimetype) {
  if (mimetype === "image/png") {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return buffer.length >= png.length && buffer.subarray(0, png.length).equals(png);
  }

  if (mimetype === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimetype === "image/webp") {
    return (
      buffer.length >= 12 &&
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP"
    );
  }

  return false;
}

async function verifyUploadedImage(file) {
  if (!Buffer.isBuffer(file?.buffer) || !file.mimetype) {
    return false;
  }

  return matchesSignature(file.buffer.subarray(0, 12), file.mimetype);
}

module.exports = {
  uploadProductImage,
  verifyUploadedImage,
  matchesSignature,
  MAX_IMAGE_BYTES,
};
