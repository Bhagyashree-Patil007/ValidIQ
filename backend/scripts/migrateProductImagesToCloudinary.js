const fs = require("node:fs/promises");
const path = require("node:path");
const mongoose = require("mongoose");
const Product = require("../models/Product");
const {
  MAX_IMAGE_BYTES,
  verifyUploadedImage,
} = require("../middleware/uploadMiddleware");
const cloudinaryService = require("../services/cloudinaryService");

const UPLOAD_DIR = path.resolve(__dirname, "..", "uploads");
const MIME_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const parseLegacyBaseUrl = (args) => {
  const index = args.indexOf("--legacy-base-url");
  if (index < 0) {
    return null;
  }

  const value = args[index + 1];
  if (!value) {
    throw new Error("--legacy-base-url requires an HTTPS origin.");
  }

  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("--legacy-base-url must be an HTTPS origin without a path.");
  }

  return url.origin;
};

const getLegacyFilename = (imagePath) => {
  const match = /^\/uploads\/([^/]+)$/.exec(imagePath);
  if (!match || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,255}$/.test(match[1])) {
    return null;
  }
  return match[1];
};

const readLocalImage = async (filename) => {
  const filePath = path.join(UPLOAD_DIR, filename);
  try {
    const fileInfo = await fs.lstat(filePath);
    if (!fileInfo.isFile() || fileInfo.isSymbolicLink()) {
      return null;
    }
    if (fileInfo.size > MAX_IMAGE_BYTES) {
      throw new Error("Legacy image exceeds the upload size limit.");
    }
    return await fs.readFile(filePath);
  } catch (error) {
    if (error.code === "ENOENT") {
      return null;
    }
    throw error;
  }
};

const readRemoteImage = async (filename, legacyBaseUrl) => {
  if (!legacyBaseUrl) {
    return null;
  }

  const response = await fetch(
    new URL(`/uploads/${encodeURIComponent(filename)}`, legacyBaseUrl),
    {
      signal: AbortSignal.timeout(30000),
      redirect: "error",
    }
  );
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error("Legacy image download failed.");
  }

  const declaredLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_IMAGE_BYTES) {
    throw new Error("Legacy image exceeds the upload size limit.");
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error("Legacy image exceeds the upload size limit.");
  }
  return buffer;
};

const readLegacyImage = async (filename, legacyBaseUrl) => {
  const localBuffer = await readLocalImage(filename);
  if (localBuffer) {
    return localBuffer;
  }
  return readRemoteImage(filename, legacyBaseUrl);
};

const runMigration = async () => {
  const apply = process.argv.includes("--apply");
  const legacyBaseUrl = parseLegacyBaseUrl(process.argv);

  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is required in the process environment.");
  }
  if (
    apply &&
    (!process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET)
  ) {
    throw new Error("Cloudinary configuration is required with --apply.");
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    const products = Product.find({ image: /^\/uploads\// })
      .select("_id image")
      .select("+imagePublicId")
      .sort({ _id: 1 })
      .lean()
      .cursor();

    let migrated = 0;
    let skipped = 0;
    for (const product of products) {
      if (product.imagePublicId) {
        skipped += 1;
        continue;
      }

      const filename = getLegacyFilename(product.image);
      const extension = filename ? path.extname(filename).toLowerCase() : "";
      const mimetype = MIME_TYPES[extension];
      if (!filename || !mimetype) {
        skipped += 1;
        continue;
      }

      const buffer = await readLegacyImage(filename, legacyBaseUrl);
      if (!buffer) {
        skipped += 1;
        continue;
      }
      if (buffer.length > MAX_IMAGE_BYTES) {
        throw new Error("Legacy image exceeds the upload size limit.");
      }

      const validImage = await verifyUploadedImage({ buffer, mimetype });
      if (!validImage) {
        skipped += 1;
        continue;
      }

      if (!apply) {
        migrated += 1;
        continue;
      }

      const uploadedImage = await cloudinaryService.uploadImageBuffer(buffer, {
        publicId: `legacy-${product._id}`,
        overwrite: true,
      });
      let update;
      try {
        update = await Product.updateOne(
          {
            _id: product._id,
            image: product.image,
            $or: [
              { imagePublicId: { $exists: false } },
              { imagePublicId: "" },
              { imagePublicId: null },
            ],
          },
          {
            $set: {
              image: uploadedImage.secureUrl,
              imagePublicId: uploadedImage.publicId,
            },
          }
        );
      } catch (error) {
        const committed = await Product.exists({
          _id: product._id,
          image: uploadedImage.secureUrl,
          imagePublicId: uploadedImage.publicId,
        });
        if (committed) {
          migrated += 1;
          continue;
        }

        await cloudinaryService.deleteImage(uploadedImage.publicId);
        throw error;
      }

      if (update.modifiedCount !== 1) {
        const committed = await Product.exists({
          _id: product._id,
          image: uploadedImage.secureUrl,
          imagePublicId: uploadedImage.publicId,
        });
        if (committed) {
          skipped += 1;
          continue;
        }

        await cloudinaryService.deleteImage(uploadedImage.publicId);
        skipped += 1;
        continue;
      }

      migrated += 1;
    }

    console.log(
      `${apply ? "Migration complete" : "Dry run complete"}: ${migrated} eligible image(s), ${skipped} skipped.`
    );
    if (!apply) {
      console.log("No Cloudinary uploads or product updates were performed.");
    }
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  runMigration().catch(() => {
    console.error(
      "Image migration stopped. Verify the configured services and rerun; completed records are safe to skip."
    );
    process.exitCode = 1;
  });
}

module.exports = {
  getLegacyFilename,
  parseLegacyBaseUrl,
  readLegacyImage,
  runMigration,
};
