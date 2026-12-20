const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

// Local disk storage is for this MVP only. Files in backend/uploads are not
// copied automatically to every host. Platforms with temporary disks can lose
// these files on restart or redeploy. This is not a production image host.
const UPLOAD_DIR = path.resolve(__dirname, "..", "uploads");
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

const ALLOWED_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    callback(null, UPLOAD_DIR);
  },
  filename: (_req, file, callback) => {
    const extension = allowedExtension(file);
    const uniqueName = `${Date.now()}-${crypto.randomBytes(16).toString("hex")}${extension}`;
    callback(null, uniqueName);
  },
});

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
  storage,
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
  const contentType = req.headers["content-type"] || "";

  if (!contentType.toLowerCase().includes("multipart/form-data")) {
    next();
    return;
  }

  upload.single("image")(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    Promise.resolve(discardUploadedFile(req))
      .catch(() => {})
      .finally(() => {
        error.statusCode = error.statusCode || 400;
        error.message = uploadErrorMessage(error);
        next(error);
      });
  });
};

function toPublicImagePath(filename) {
  return `/uploads/${path.basename(filename)}`;
}

function resolveStoredImage(imagePath) {
  if (!imagePath || typeof imagePath !== "string") {
    return null;
  }

  const filename = path.basename(imagePath);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    return null;
  }

  const fullPath = path.resolve(UPLOAD_DIR, filename);
  const relative = path.relative(UPLOAD_DIR, fullPath);

  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }

  return fullPath;
}

async function removeStoredImage(imagePath) {
  const fullPath = resolveStoredImage(imagePath);
  if (!fullPath) {
    return;
  }

  try {
    await fs.promises.unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Unable to remove an uploaded product image.");
    }
  }
}

async function discardUploadedFile(req) {
  if (req?.file?.filename) {
    await removeStoredImage(toPublicImagePath(req.file.filename));
  }
}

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
  if (!file?.path || !file.mimetype) {
    return false;
  }

  const resolved = path.resolve(file.path);
  const relative = path.relative(UPLOAD_DIR, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return false;
  }

  const handle = await fs.promises.open(resolved, "r");
  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);
    return matchesSignature(buffer, file.mimetype);
  } finally {
    await handle.close();
  }
}

module.exports = {
  UPLOAD_DIR,
  uploadProductImage,
  toPublicImagePath,
  removeStoredImage,
  discardUploadedFile,
  verifyUploadedImage,
};
