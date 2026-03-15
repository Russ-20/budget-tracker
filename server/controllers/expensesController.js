// server/controllers/expensesController.js
const pool = require("../config/db");

// ── GET ALL EXPENSES (for logged-in user) ─────────────
const getExpenses = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM expenses
       WHERE user_id = $1
       ORDER BY date DESC, created_at DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get expenses error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET EXPENSES BY MONTH ─────────────────────────────
const getExpensesByMonth = async (req, res) => {
  const { year, month } = req.params;

  try {
    const result = await pool.query(
      `SELECT * FROM expenses
       WHERE user_id = $1
         AND EXTRACT(YEAR  FROM date) = $2
         AND EXTRACT(MONTH FROM date) = $3
       ORDER BY date DESC`,
      [req.user.id, year, month],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get expenses by month error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── ADD EXPENSE ───────────────────────────────────────
const addExpense = async (req, res) => {
  const { amount, category, description, date } = req.body;

  try {
    if (!amount || !category || !date) {
      return res
        .status(400)
        .json({ message: "Amount, category, and date are required." });
    }

    if (amount <= 0) {
      return res
        .status(400)
        .json({ message: "Amount must be greater than zero." });
    }

    // Insert the expense
    const result = await pool.query(
      `INSERT INTO expenses (user_id, amount, category, description, date)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, amount, category, description || null, date],
    );

    const newExpense = result.rows[0];

    // ── Budget check ──────────────────────────────────
    // Get the budget limit for this category
    const budgetResult = await pool.query(
      `SELECT limit_amount FROM budgets
       WHERE user_id = $1 AND category = $2`,
      [req.user.id, category],
    );

    let budgetWarning = null;

    if (budgetResult.rows.length > 0) {
      const limit = parseFloat(budgetResult.rows[0].limit_amount);

      // Get total spent this month for this category
      const spentResult = await pool.query(
        `SELECT COALESCE(SUM(amount), 0) AS total
         FROM expenses
         WHERE user_id  = $1
           AND category = $2
           AND EXTRACT(YEAR  FROM date) = EXTRACT(YEAR  FROM $3::date)
           AND EXTRACT(MONTH FROM date) = EXTRACT(MONTH FROM $3::date)`,
        [req.user.id, category, date],
      );

      const spent = parseFloat(spentResult.rows[0].total);
      const percentage = Math.round((spent / limit) * 100);

      if (spent > limit) {
        budgetWarning = {
          type: "exceeded",
          message: `⚠ You exceeded your ${category} budget by ₱${(spent - limit).toFixed(2)}`,
          spent,
          limit,
          percentage,
        };
      } else if (percentage >= 80) {
        budgetWarning = {
          type: "near_limit",
          message: `⚠ You've used ${percentage}% of your ${category} budget`,
          spent,
          limit,
          percentage,
        };
      }
    }

    // Return the new expense + any budget warning
    res.status(201).json({
      expense: newExpense,
      budgetWarning,
    });
  } catch (err) {
    console.error("Add expense error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── UPDATE EXPENSE ────────────────────────────────────
const updateExpense = async (req, res) => {
  const { id } = req.params;
  const { amount, category, description, date } = req.body;

  try {
    const existing = await pool.query(
      "SELECT * FROM expenses WHERE id = $1 AND user_id = $2",
      [id, req.user.id],
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Expense record not found." });
    }

    const result = await pool.query(
      `UPDATE expenses
       SET amount      = $1,
           category    = $2,
           description = $3,
           date        = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [
        amount ?? existing.rows[0].amount,
        category ?? existing.rows[0].category,
        description ?? existing.rows[0].description,
        date ?? existing.rows[0].date,
        id,
        req.user.id,
      ],
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update expense error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── DELETE EXPENSE ────────────────────────────────────
const deleteExpense = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await pool.query(
      "SELECT * FROM expenses WHERE id = $1 AND user_id = $2",
      [id, req.user.id],
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Expense record not found." });
    }

    await pool.query("DELETE FROM expenses WHERE id = $1 AND user_id = $2", [
      id,
      req.user.id,
    ]);

    res.json({ message: "Expense deleted successfully." });
  } catch (err) {
    console.error("Delete expense error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET EXPENSE SUMMARY (total per category) ──────────
const getExpenseSummary = async (req, res) => {
  const { year, month } = req.params;

  try {
    const result = await pool.query(
      `SELECT category,
              SUM(amount) AS total,
              COUNT(*)    AS count
       FROM expenses
       WHERE user_id = $1
         AND EXTRACT(YEAR  FROM date) = $2
         AND EXTRACT(MONTH FROM date) = $3
       GROUP BY category
       ORDER BY total DESC`,
      [req.user.id, year, month],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Expense summary error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET MONTHLY TOTALS (last 6 months, for chart) ─────
const getMonthlyTotals = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         TO_CHAR(date, 'YYYY-MM') AS month,
         SUM(amount)              AS total
       FROM expenses
       WHERE user_id = $1
         AND date >= NOW() - INTERVAL '6 months'
       GROUP BY TO_CHAR(date, 'YYYY-MM')
       ORDER BY month ASC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Monthly totals error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

module.exports = {
  getExpenses,
  getExpensesByMonth,
  addExpense,
  updateExpense,
  deleteExpense,
  getExpenseSummary,
  getMonthlyTotals,
};
