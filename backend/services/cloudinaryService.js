const { Readable } = require("node:stream");
const cloudinary = require("cloudinary").v2;

const PRODUCT_IMAGE_FOLDER = "validiq/products";

const getConfiguredCloudinary = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (
    typeof cloudName !== "string" ||
    !cloudName.trim() ||
    typeof apiKey !== "string" ||
    !apiKey.trim() ||
    typeof apiSecret !== "string" ||
    !apiSecret.trim()
  ) {
    const error = new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET."
    );
    error.statusCode = 503;
    error.code = "CLOUDINARY_NOT_CONFIGURED";
    throw error;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
};

const uploadImageBuffer = (buffer, { publicId, overwrite = false } = {}) => {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new TypeError("A non-empty image buffer is required.");
  }

  const client = getConfiguredCloudinary();

  return new Promise((resolve, reject) => {
    const uploadOptions = {
      folder: PRODUCT_IMAGE_FOLDER,
      resource_type: "image",
      unique_filename: !publicId,
      use_filename: false,
      overwrite,
    };
    if (publicId) {
      uploadOptions.public_id = publicId;
    }

    const uploadStream = client.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }

        if (!result?.secure_url || !result?.public_id) {
          reject(new Error("Cloudinary returned incomplete image details."));
          return;
        }

        resolve({
          secureUrl: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    const source = Readable.from([buffer]);
    source.once("error", reject);
    uploadStream.once("error", reject);
    source.pipe(uploadStream);
  });
};

const deleteImage = async (publicId) => {
  if (typeof publicId !== "string" || !publicId.trim()) {
    return false;
  }

  const client = getConfiguredCloudinary();
  const result = await client.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });

  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error("Cloudinary did not confirm image deletion.");
  }

  return result.result === "ok";
};

module.exports = {
  PRODUCT_IMAGE_FOLDER,
  uploadImageBuffer,
  deleteImage,
};
