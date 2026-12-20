const express = require("express");
const {
  createProduct,
  getMyProducts,
  getProductById,
  updateProduct,
  deleteProduct,
  getDiscoverableProducts,
  getDiscoverableProductById,
} = require("../controllers/productController");
const { protect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");
const { uploadProductImage } = require("../middleware/uploadMiddleware");
const { getMyProductVote, saveMyProductVote } = require("../controllers/voteController");
const {
  getMyProductFeedback,
  createProductFeedback,
  updateMyFeedback,
  deleteMyFeedback,
} = require("../controllers/feedbackController");
const { getProductValidation } = require("../controllers/validationController");
const { getProductInsights } = require("../controllers/insightsController");
const { generateProductReport } = require("../controllers/reportController");

const router = express.Router();
const founderOnly = [protect, authorizeRoles("founder")];
const consumerOnly = [protect, authorizeRoles("consumer")];

router.post("/", ...founderOnly, uploadProductImage, createProduct);
router.get("/mine", ...founderOnly, getMyProducts);
router.get("/discover", ...consumerOnly, getDiscoverableProducts);
router.get("/discover/:id", ...consumerOnly, getDiscoverableProductById);
router.get("/:id/validation", ...founderOnly, getProductValidation);
router.get("/:id/insights", ...founderOnly, getProductInsights);
router.get("/:id/report.pdf", ...founderOnly, generateProductReport);
router.get("/:id/vote", ...consumerOnly, getMyProductVote);
router.put("/:id/vote", ...consumerOnly, saveMyProductVote);
router.get("/:id/feedback/mine", ...consumerOnly, getMyProductFeedback);
router.post("/:id/feedback", ...consumerOnly, createProductFeedback);
router.patch("/feedback/:feedbackId", ...consumerOnly, updateMyFeedback);
router.delete("/feedback/:feedbackId", ...consumerOnly, deleteMyFeedback);
router.get("/:id", ...founderOnly, getProductById);
router.put("/:id", ...founderOnly, uploadProductImage, updateProduct);
router.delete("/:id", ...founderOnly, deleteProduct);

module.exports = router;
