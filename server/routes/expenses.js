// server/routes/expenses.js
const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth");
const {
  getExpenses,
  getExpensesByMonth,
  addExpense,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
  getMonthlyTotals,
} = require("../controllers/expensesController");

// All routes below are protected
router.use(protect);

router.get("/", getExpenses);
router.get("/monthly-totals", getMonthlyTotals);
router.get("/:year/:month", getExpensesByMonth);
router.get("/summary/:year/:month", getExpenseSummary);
router.post("/", addExpense);
router.put("/:id", updateExpense);
router.delete("/:id", deleteExpense);

module.exports = router;
