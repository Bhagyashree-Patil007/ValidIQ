const mongoose = require("mongoose");
const Product = require("../models/Product");
const {
  discardUploadedFile,
  removeStoredImage,
  toPublicImagePath,
  verifyUploadedImage,
} = require("../middleware/uploadMiddleware");

const PRODUCT_CATEGORIES = Product.PRODUCT_CATEGORIES;
const PRICE_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/;
const MAX_PRICE = 1000000000;
const PUBLIC_PRODUCT_FIELDS =
  "_id title description category expectedPrice image createdAt updatedAt";
const DEFAULT_PAGE_SIZE = 12;
const MAX_PAGE_SIZE = 24;
const MAX_PAGE_NUMBER = 1000000;
const MAX_SEARCH_LENGTH = 100;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parsePositiveInteger = (value, defaultValue, field, maximum) => {
  if (value === undefined || value === "") {
    return { value: defaultValue };
  }

  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return { error: `${field} must be a positive whole number.` };
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > maximum) {
    return { error: `${field} is outside the supported range.` };
  }

  return { value: parsed };
};

const validateProductFields = (body = {}) => {
  const errors = [];
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const rawPrice =
    typeof body.expectedPrice === "number" && Number.isFinite(body.expectedPrice)
      ? String(body.expectedPrice)
      : typeof body.expectedPrice === "string"
        ? body.expectedPrice.trim()
        : "";

  if (!title) {
    errors.push("Product title is required.");
  } else if (title.length < 3) {
    errors.push("Product title must be at least 3 characters long.");
  } else if (title.length > 120) {
    errors.push("Product title cannot exceed 120 characters.");
  }

  if (!description) {
    errors.push("Product description is required.");
  } else if (description.length < 20) {
    errors.push("Product description must be at least 20 characters long.");
  } else if (description.length > 2000) {
    errors.push("Product description cannot exceed 2000 characters.");
  }

  if (!category) {
    errors.push("Product category is required.");
  } else if (!PRODUCT_CATEGORIES.includes(category)) {
    errors.push("Please select a valid product category.");
  }

  let expectedPrice;
  if (!rawPrice) {
    errors.push("Expected launch price is required.");
  } else if (rawPrice.startsWith("-")) {
    errors.push("Expected launch price cannot be negative.");
  } else if (!PRICE_PATTERN.test(rawPrice)) {
    errors.push(
      "Expected launch price must be zero or greater, with up to 2 decimal places."
    );
  } else {
    expectedPrice = Number(rawPrice);
    if (!Number.isFinite(expectedPrice) || expectedPrice < 0) {
      errors.push("Expected launch price cannot be negative.");
    } else if (expectedPrice > MAX_PRICE) {
      errors.push("Expected launch price is too large.");
    }
  }

  return {
    errors,
    value: {
      title,
      description,
      category,
      expectedPrice,
    },
  };
};

const isValidObjectId = (id) => {
  if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id)) {
    return false;
  }

  return new mongoose.Types.ObjectId(id).toString() === id;
};

const rejectUploadedImage = async (req) => {
  await discardUploadedFile(req);
};

const readOwnedProduct = async (req, res) => {
  const { id } = req.params;

  if (!isValidObjectId(id)) {
    await rejectUploadedImage(req);
    res.status(400).json({
      message: "Invalid product identifier.",
    });
    return null;
  }

  const product = await Product.findById(id);

  if (!product) {
    await rejectUploadedImage(req);
    res.status(404).json({
      message: "Product not found.",
    });
    return null;
  }

  if (product.founder.toString() !== req.user.id) {
    await rejectUploadedImage(req);
    res.status(403).json({
      message: "You do not have permission to manage this product.",
    });
    return null;
  }

  return product;
};

const acceptUploadedImage = async (req, res) => {
  if (!req.file) {
    return "";
  }

  const isRealImage = await verifyUploadedImage(req.file);
  if (!isRealImage) {
    await rejectUploadedImage(req);
    res.status(400).json({
      message: "The uploaded file is not a valid JPEG, PNG, or WebP image.",
    });
    return null;
  }

  return toPublicImagePath(req.file.filename);
};

// @desc    Create a product idea for the logged-in founder
// @route   POST /api/products
// @access  Private/Founder
const createProduct = async (req, res, next) => {
  try {
    const imagePath = await acceptUploadedImage(req, res);
    if (imagePath === null) {
      return;
    }

    const { errors, value } = validateProductFields(req.body);
    if (errors.length > 0) {
      await rejectUploadedImage(req);
      return res.status(400).json({
        message: errors[0],
        errors,
      });
    }

    const product = await Product.create({
      founder: req.user.id,
      title: value.title,
      description: value.description,
      category: value.category,
      expectedPrice: value.expectedPrice,
      image: imagePath,
    });

    return res.status(201).json({
      message: "Product created successfully.",
      product,
    });
  } catch (error) {
    await rejectUploadedImage(req);
    next(error);
  }
};

// @desc    List products owned by the logged-in founder
// @route   GET /api/products/mine
// @access  Private/Founder
const getMyProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ founder: req.user.id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      products,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get one product owned by the logged-in founder
// @route   GET /api/products/:id
// @access  Private/Founder
const getProductById = async (req, res, next) => {
  try {
    const product = await readOwnedProduct(req, res);
    if (!product) {
      return;
    }

    return res.status(200).json({
      product,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a product owned by the logged-in founder
// @route   PUT /api/products/:id
// @access  Private/Founder
const updateProduct = async (req, res, next) => {
  let uploadedImagePath = "";

  try {
    const verifiedPath = await acceptUploadedImage(req, res);
    if (verifiedPath === null) {
      return;
    }
    uploadedImagePath = verifiedPath;

    const product = await readOwnedProduct(req, res);
    if (!product) {
      return;
    }

    const { errors, value } = validateProductFields(req.body);
    if (errors.length > 0) {
      if (uploadedImagePath) {
        await removeStoredImage(uploadedImagePath);
      }
      return res.status(400).json({
        message: errors[0],
        errors,
      });
    }

    const previousImage = product.image;
    product.title = value.title;
    product.description = value.description;
    product.category = value.category;
    product.expectedPrice = value.expectedPrice;

    if (uploadedImagePath) {
      product.image = uploadedImagePath;
    }

    await product.save();

    if (uploadedImagePath && previousImage && previousImage !== uploadedImagePath) {
      await removeStoredImage(previousImage);
    }

    return res.status(200).json({
      message: "Product updated successfully.",
      product,
    });
  } catch (error) {
    if (uploadedImagePath) {
      await removeStoredImage(uploadedImagePath);
    }
    next(error);
  }
};

// @desc    Delete a product owned by the logged-in founder
// @route   DELETE /api/products/:id
// @access  Private/Founder
const deleteProduct = async (req, res, next) => {
  try {
    const product = await readOwnedProduct(req, res);
    if (!product) {
      return;
    }

    const imagePath = product.image;
    await product.deleteOne();
    await removeStoredImage(imagePath);

    return res.status(200).json({
      message: "Product deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Browse founder products with optional search and category filters
// @route   GET /api/products/discover
// @access  Private/Consumer
const getDiscoverableProducts = async (req, res, next) => {
  try {
    const rawSearch = req.query.q === undefined ? "" : req.query.q;
    if (typeof rawSearch !== "string" || rawSearch.trim().length > MAX_SEARCH_LENGTH) {
      return res.status(400).json({
        message: `Search must be ${MAX_SEARCH_LENGTH} characters or fewer.`,
      });
    }

    const rawCategory = req.query.category === undefined ? "" : req.query.category;
    if (typeof rawCategory !== "string") {
      return res.status(400).json({
        message: "Please select a valid product category.",
      });
    }

    const category = rawCategory.trim();
    if (category && !PRODUCT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: "Please select a valid product category.",
      });
    }

    const pageResult = parsePositiveInteger(
      req.query.page,
      1,
      "Page",
      MAX_PAGE_NUMBER
    );
    if (pageResult.error) {
      return res.status(400).json({ message: pageResult.error });
    }

    const limitResult = parsePositiveInteger(
      req.query.limit,
      DEFAULT_PAGE_SIZE,
      "Page size",
      MAX_PAGE_SIZE
    );
    if (limitResult.error) {
      return res.status(400).json({ message: limitResult.error });
    }

    const page = pageResult.value;
    const limit = limitResult.value;
    const search = rawSearch.trim();
    const filter = {};

    if (category) {
      filter.category = category;
    }
    if (search) {
      const searchPattern = new RegExp(escapeRegex(search), "i");
      filter.$or = [
        { title: searchPattern },
        { description: searchPattern },
      ];
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select(PUBLIC_PRODUCT_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get one founder product for consumer discovery
// @route   GET /api/products/discover/:id
// @access  Private/Consumer
const getDiscoverableProductById = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid product identifier.",
      });
    }

    const product = await Product.findById(req.params.id)
      .select(PUBLIC_PRODUCT_FIELDS)
      .lean();

    if (!product) {
      return res.status(404).json({
        message: "Product not found.",
      });
    }

    return res.status(200).json({ product });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getDiscoverableProducts,
  getDiscoverableProductById,
};
