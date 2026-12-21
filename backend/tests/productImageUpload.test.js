const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const mongoose = require("mongoose");
const test = require("node:test");
const Product = require("../models/Product");
const productController = require("../controllers/productController");
const { errorHandler } = require("../middleware/errorMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const {
  MAX_IMAGE_BYTES,
  matchesSignature,
  uploadProductImage,
  verifyUploadedImage,
} = require("../middleware/uploadMiddleware");
const cloudinaryService = require("../services/cloudinaryService");
const productRoutes = require("../routes/productRoutes");
const { protect } = require("../middleware/authMiddleware");
const {
  getLegacyFilename,
  parseLegacyBaseUrl,
} = require("../scripts/migrateProductImagesToCloudinary");

const founderId = new mongoose.Types.ObjectId().toString();
const otherFounderId = new mongoose.Types.ObjectId().toString();
const productId = new mongoose.Types.ObjectId().toString();
const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const makeRequest = (overrides = {}) => ({
  user: { id: founderId },
  params: { id: productId },
  body: {
    title: "Reusable Bottle",
    description: "A durable bottle designed for everyday use and travel.",
    category: "Home and Lifestyle",
    expectedPrice: "24.50",
  },
  file: {
    buffer: pngBuffer,
    mimetype: "image/png",
    originalname: "bottle.png",
    size: pngBuffer.length,
  },
  ...overrides,
});

const makeResponse = () => ({
  statusCode: undefined,
  body: undefined,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
});

const captureDiagnostics = async (callback) => {
  const records = [];
  const originalInfo = console.info;
  const originalError = console.error;
  console.info = (record) => records.push(JSON.parse(record));
  console.error = (record) => records.push(JSON.parse(record));

  try {
    await callback();
  } finally {
    console.info = originalInfo;
    console.error = originalError;
  }

  return records;
};

const withStubs = async (stubs, callback) => {
  const originals = {
    create: Product.create,
    findById: Product.findById,
    uploadImageBuffer: cloudinaryService.uploadImageBuffer,
    deleteImage: cloudinaryService.deleteImage,
  };

  if (stubs.create) Product.create = stubs.create;
  if (stubs.findById) Product.findById = stubs.findById;
  if (stubs.uploadImageBuffer) {
    cloudinaryService.uploadImageBuffer = stubs.uploadImageBuffer;
  }
  if (stubs.deleteImage) cloudinaryService.deleteImage = stubs.deleteImage;

  try {
    await callback();
  } finally {
    Product.create = originals.create;
    Product.findById = originals.findById;
    cloudinaryService.uploadImageBuffer = originals.uploadImageBuffer;
    cloudinaryService.deleteImage = originals.deleteImage;
  }
};

const ownedProduct = (overrides = {}) => ({
  _id: new mongoose.Types.ObjectId(productId),
  founder: { toString: () => founderId },
  title: "Reusable Bottle",
  description: "A durable bottle designed for everyday use and travel.",
  category: "Home and Lifestyle",
  expectedPrice: 24.5,
  image: "https://res.cloudinary.com/demo/image/upload/old.png",
  imagePublicId: "validiq/products/old",
  async save() {},
  async deleteOne() {},
  ...overrides,
});

const findProductQuery = (product) => ({
  select(selection) {
    assert.equal(selection, "+imagePublicId");
    return Promise.resolve(product);
  },
});

test("upload middleware uses memory storage and preserves upload limits", async (t) => {
  assert.equal(MAX_IMAGE_BYTES, 2 * 1024 * 1024);
  assert.equal(await verifyUploadedImage({ buffer: pngBuffer, mimetype: "image/png" }), true);
  assert.equal(matchesSignature(Buffer.from("not-an-image"), "image/png"), false);

  const app = express();
  app.post("/upload", uploadProductImage, (req, res) => {
    res.status(201).json({
      hasBuffer: Buffer.isBuffer(req.file.buffer),
      hasTemporaryPath: Boolean(req.file.path),
      size: req.file.size,
    });
  });
  app.use(errorHandler);

  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.closeAllConnections();
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  });

  const url = `http://127.0.0.1:${server.address().port}/upload`;
  const acceptedForm = new FormData();
  acceptedForm.append("image", new Blob([pngBuffer], { type: "image/png" }), "bottle.png");
  const accepted = await fetch(url, { method: "POST", body: acceptedForm });
  assert.equal(accepted.status, 201);
  assert.deepEqual(await accepted.json(), {
    hasBuffer: true,
    hasTemporaryPath: false,
    size: pngBuffer.length,
  });

  const oversizedForm = new FormData();
  oversizedForm.append(
    "image",
    new Blob([Buffer.alloc(MAX_IMAGE_BYTES + 1)], { type: "image/png" }),
    "large.png"
  );
  let diagnostics;
  let oversized;
  diagnostics = await captureDiagnostics(async () => {
    oversized = await fetch(url, { method: "POST", body: oversizedForm });
  });
  assert.equal(oversized.status, 400);
  assert.equal((await oversized.json()).message, "Image must be 2 MB or smaller.");
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.request_received" && status === "received"
    )
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.image_upload.started" && status === "started"
    )
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.image_upload.failed" && status === "failed"
    )
  );
});

test("Founder product routes authenticate and authorize before image parsing", () => {
  for (const method of ["post", "put"]) {
    const route = productRoutes.stack.find(
      (layer) => layer.route && layer.route.path === (method === "post" ? "/" : "/:id")
        && layer.route.methods[method]
    );
    assert.ok(route);
    assert.equal(route.route.stack[0].handle, protect);
    assert.equal(route.route.stack[2].handle, uploadProductImage);
    let consumerReachedUpload = false;
    const response = makeResponse();
    route.route.stack[1].handle(
      { user: { role: "consumer" } },
      response,
      () => {
        consumerReachedUpload = true;
      }
    );
    assert.equal(response.statusCode, 403);
    assert.equal(consumerReachedUpload, false);
  }
});

test("creates a product with Cloudinary URL and keeps the response field shape", async () => {
  let createdData;
  let diagnostics;
  await withStubs(
    {
      uploadImageBuffer: async (buffer) => {
        assert.deepEqual(buffer, pngBuffer);
        return {
          secureUrl: "https://res.cloudinary.com/demo/image/upload/new.png",
          publicId: "validiq/products/new",
        };
      },
      create: async (data) => {
        createdData = data;
        return new Product({ ...data, _id: new mongoose.Types.ObjectId(productId) });
      },
    },
    async () => {
      const response = makeResponse();
      diagnostics = await captureDiagnostics(async () => {
        await productController.createProduct(makeRequest(), response, (error) => {
          throw error;
        });
      });

      assert.equal(response.statusCode, 201);
      assert.equal(
        createdData.image,
        "https://res.cloudinary.com/demo/image/upload/new.png"
      );
      assert.equal(createdData.imagePublicId, "validiq/products/new");
      assert.equal(response.body.product.image, createdData.image);
      assert.equal(response.body.product.toJSON().imagePublicId, undefined);
      assert.equal(response.body.product.founder.toString(), founderId);
    }
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.cloudinary_upload.succeeded" &&
        status === "succeeded"
    )
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.database_save.succeeded" &&
        status === "succeeded"
    )
  );
});

test("rejects a bad image signature before Cloudinary upload", async () => {
  let uploadCalled = false;
  await withStubs(
    {
      uploadImageBuffer: async () => {
        uploadCalled = true;
      },
    },
    async () => {
      const response = makeResponse();
      await productController.createProduct(
        makeRequest({
          file: {
            buffer: Buffer.from("not an image"),
            mimetype: "image/png",
            originalname: "bad.png",
          },
        }),
        response,
        (error) => {
          throw error;
        }
      );
      assert.equal(response.statusCode, 400);
      assert.equal(uploadCalled, false);
    }
  );
});

test("checks product ownership before uploading an update image", async () => {
  let uploadCalled = false;
  const product = ownedProduct({
    founder: { toString: () => otherFounderId },
  });

  await withStubs(
    {
      findById: () => findProductQuery(product),
      uploadImageBuffer: async () => {
        uploadCalled = true;
      },
    },
    async () => {
      const response = makeResponse();
      await productController.updateProduct(
        makeRequest(),
        response,
        (error) => {
          throw error;
        }
      );
      assert.equal(response.statusCode, 403);
      assert.equal(uploadCalled, false);
    }
  );
});

test("replaces an image only after save, then deletes the old Cloudinary asset", async () => {
  const events = [];
  const product = ownedProduct({
    async save() {
      events.push("save");
    },
  });

  await withStubs(
    {
      findById: () => findProductQuery(product),
      uploadImageBuffer: async () => ({
        secureUrl: "https://res.cloudinary.com/demo/image/upload/replacement.png",
        publicId: "validiq/products/replacement",
      }),
      deleteImage: async (publicId) => {
        events.push(`delete:${publicId}`);
        return true;
      },
    },
    async () => {
      const response = makeResponse();
      await productController.updateProduct(makeRequest(), response, (error) => {
        throw error;
      });
      assert.equal(response.statusCode, 200);
      assert.deepEqual(events, ["save", "delete:validiq/products/old"]);
      assert.equal(
        product.image,
        "https://res.cloudinary.com/demo/image/upload/replacement.png"
      );
      assert.equal(product.imagePublicId, "validiq/products/replacement");
    }
  );
});

test("deletes the product before deleting its Cloudinary image", async () => {
  const events = [];
  const product = ownedProduct({
    async deleteOne() {
      events.push("delete-product");
    },
  });

  await withStubs(
    {
      findById: () => findProductQuery(product),
      deleteImage: async (publicId) => {
        events.push(`delete-image:${publicId}`);
        return true;
      },
    },
    async () => {
      const response = makeResponse();
      await productController.deleteProduct(makeRequest(), response, (error) => {
        throw error;
      });
      assert.equal(response.statusCode, 200);
      assert.deepEqual(events, [
        "delete-product",
        "delete-image:validiq/products/old",
      ]);
    }
  );
});

test("cleans up a new Cloudinary asset when product creation fails", async () => {
  const databaseError = new Error("database write failed");
  const deletedPublicIds = [];
  let forwardedError;
  let diagnostics;

  await withStubs(
    {
      uploadImageBuffer: async () => ({
        secureUrl: "https://res.cloudinary.com/demo/image/upload/orphan.png",
        publicId: "validiq/products/orphan",
      }),
      create: async () => {
        throw databaseError;
      },
      deleteImage: async (publicId) => {
        deletedPublicIds.push(publicId);
        return true;
      },
    },
    async () => {
      diagnostics = await captureDiagnostics(async () => {
        await productController.createProduct(
          makeRequest(),
          makeResponse(),
          (error) => {
            forwardedError = error;
          }
        );
      });
      assert.equal(forwardedError, databaseError);
      assert.deepEqual(deletedPublicIds, ["validiq/products/orphan"]);
    }
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.create.database_save.failed" && status === "failed"
    )
  );
});

test("cleans up a replacement asset when saving the product fails", async () => {
  const databaseError = new Error("database save failed");
  const deletedPublicIds = [];
  let forwardedError;
  let diagnostics;
  const product = ownedProduct({
    async save() {
      throw databaseError;
    },
  });

  await withStubs(
    {
      findById: () => findProductQuery(product),
      uploadImageBuffer: async () => ({
        secureUrl: "https://res.cloudinary.com/demo/image/upload/replacement.png",
        publicId: "validiq/products/replacement",
      }),
      deleteImage: async (publicId) => {
        deletedPublicIds.push(publicId);
        return true;
      },
    },
    async () => {
      diagnostics = await captureDiagnostics(async () => {
        await productController.updateProduct(
          makeRequest(),
          makeResponse(),
          (error) => {
            forwardedError = error;
          }
        );
      });
      assert.equal(forwardedError, databaseError);
      assert.deepEqual(deletedPublicIds, ["validiq/products/replacement"]);
    }
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.update.database_save.failed" && status === "failed"
    )
  );
  assert.ok(
    diagnostics.some(
      ({ operation, status }) =>
        operation === "product.update.image_replacement.failed" && status === "failed"
    )
  );
});

test("forwards Cloudinary upload failures without creating a product", async () => {
  const cloudinaryError = new Error(
    "Upload failed for private@example.com mongodb+srv://name:password@db.example/app api_key=SECRET_VALUE Bearer abc https://service.example/?token=secret"
  );
  let createCalled = false;
  let forwardedError;
  let diagnostics;

  await withStubs(
    {
      uploadImageBuffer: async () => {
        throw cloudinaryError;
      },
      create: async () => {
        createCalled = true;
      },
    },
    async () => {
      diagnostics = await captureDiagnostics(async () => {
        await productController.createProduct(
          makeRequest(),
          makeResponse(),
          (error) => {
            forwardedError = error;
          }
        );
      });
      assert.equal(forwardedError, cloudinaryError);
      assert.equal(createCalled, false);
    }
  );

  const failureLog = diagnostics.find(
    ({ operation }) => operation === "product.create.cloudinary_upload.failed"
  );
  assert.ok(failureLog);
  assert.equal(failureLog.error.name, "Error");
  assert.match(failureLog.timestamp, /^\d{4}-\d{2}-\d{2}T/);
  const serializedLogs = JSON.stringify(diagnostics);
  for (const sensitiveValue of [
    "private@example.com",
    "name:password@db.example",
    "SECRET_VALUE",
    "abc",
    "token=secret",
  ]) {
    assert.equal(serializedLogs.includes(sensitiveValue), false);
  }

  const response = makeResponse();
  errorHandler(forwardedError, {}, response, () => {});
  assert.equal(response.statusCode, 500);
  assert.deepEqual(response.body, {
    message: "An unexpected server error occurred.",
  });
});

test("reports cleanup failure without hiding the original database failure", async () => {
  const databaseError = new Error("database write failed");
  const cleanupError = new Error("Cloudinary deletion failed");
  let forwardedError;

  await withStubs(
    {
      uploadImageBuffer: async () => ({
        secureUrl: "https://res.cloudinary.com/demo/image/upload/orphan.png",
        publicId: "validiq/products/orphan",
      }),
      create: async () => {
        throw databaseError;
      },
      deleteImage: async () => {
        throw cleanupError;
      },
    },
    async () => {
      await productController.createProduct(
        makeRequest(),
        makeResponse(),
        (error) => {
          forwardedError = error;
        }
      );
      assert.ok(forwardedError instanceof AggregateError);
      assert.deepEqual(forwardedError.errors, [databaseError, cleanupError]);
    }
  );
});

test("migration helpers reject unsafe legacy paths and non-HTTPS origins", () => {
  assert.equal(getLegacyFilename("/uploads/169999-example.png"), "169999-example.png");
  assert.equal(getLegacyFilename("/uploads/../outside.png"), null);
  assert.equal(getLegacyFilename("/uploads/folder/file.png"), null);
  assert.equal(
    parseLegacyBaseUrl(["--legacy-base-url", "https://validiq-backend.onrender.com"]),
    "https://validiq-backend.onrender.com"
  );
  assert.throws(() =>
    parseLegacyBaseUrl(["--legacy-base-url", "http://localhost:5000"])
  );
});
