// server/routes/income.js
const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth");
const {
  getIncome,
  getIncomeByMonth,
  addIncome,
  updateIncome,
  deleteIncome,
  getIncomeSummary,
} = require("../controllers/incomeController");

// All routes below are protected
router.use(protect);

router.get("/", getIncome);
router.get("/:year/:month", getIncomeByMonth);
router.get("/summary/:year/:month", getIncomeSummary);
router.post("/", addIncome);
router.put("/:id", updateIncome);
router.delete("/:id", deleteIncome);

module.exports = router;
