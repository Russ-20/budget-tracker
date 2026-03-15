// server/routes/budgets.js
const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth");
const {
  getBudgets,
  setBudget,
  deleteBudget,
  getBudgetStatus,
  getBudgetByCategory,
} = require("../controllers/budgetsController");

// All routes below are protected
router.use(protect);

router.get("/", getBudgets);
router.get("/status/:year/:month", getBudgetStatus);
router.get("/category/:category", getBudgetByCategory);
router.post("/", setBudget);
router.delete("/:id", deleteBudget);

module.exports = router;
