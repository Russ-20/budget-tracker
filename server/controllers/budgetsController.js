// server/controllers/budgetsController.js
const pool = require("../config/db");

// ── GET ALL BUDGETS ───────────────────────────────────
const getBudgets = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM budgets
       WHERE user_id = $1
       ORDER BY category ASC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get budgets error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── SET OR UPDATE A BUDGET LIMIT ──────────────────────
// If a budget for that category already exists → update it
// If it doesn't exist yet → create it
const setBudget = async (req, res) => {
  const { category, limit_amount } = req.body;

  try {
    if (!category || !limit_amount) {
      return res
        .status(400)
        .json({ message: "Category and limit amount are required." });
    }

    if (limit_amount <= 0) {
      return res
        .status(400)
        .json({ message: "Limit amount must be greater than zero." });
    }

    const result = await pool.query(
      `INSERT INTO budgets (user_id, category, limit_amount)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, category)
       DO UPDATE SET limit_amount = EXCLUDED.limit_amount
       RETURNING *`,
      [req.user.id, category, limit_amount],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Set budget error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── DELETE A BUDGET ───────────────────────────────────
const deleteBudget = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await pool.query(
      "SELECT * FROM budgets WHERE id = $1 AND user_id = $2",
      [id, req.user.id],
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Budget not found." });
    }

    await pool.query("DELETE FROM budgets WHERE id = $1 AND user_id = $2", [
      id,
      req.user.id,
    ]);

    res.json({ message: "Budget deleted successfully." });
  } catch (err) {
    console.error("Delete budget error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET BUDGET STATUS FOR A MONTH ─────────────────────
// This is the main endpoint for the budget progress bars.
// Returns each category with: limit, spent, remaining,
// percentage used, and a status flag.
const getBudgetStatus = async (req, res) => {
  const { year, month } = req.params;

  try {
    // Get all budgets for this user
    const budgetResult = await pool.query(
      `SELECT * FROM budgets
       WHERE user_id = $1
       ORDER BY category ASC`,
      [req.user.id],
    );

    if (budgetResult.rows.length === 0) {
      return res.json([]);
    }

    // Get total spent per category for the given month
    const spentResult = await pool.query(
      `SELECT category,
              COALESCE(SUM(amount), 0) AS spent
       FROM expenses
       WHERE user_id = $1
         AND EXTRACT(YEAR  FROM date) = $2
         AND EXTRACT(MONTH FROM date) = $3
       GROUP BY category`,
      [req.user.id, year, month],
    );

    // Map spent amounts by category for quick lookup
    const spentMap = {};
    spentResult.rows.forEach((row) => {
      spentMap[row.category] = parseFloat(row.spent);
    });

    // Build the status for each budget
    const status = budgetResult.rows.map((budget) => {
      const limit = parseFloat(budget.limit_amount);
      const spent = spentMap[budget.category] || 0;
      const remaining = limit - spent;
      const percentage = Math.min(Math.round((spent / limit) * 100), 100);

      // Determine status flag
      let flag;
      if (spent > limit) flag = "exceeded";
      else if (percentage >= 80) flag = "near_limit";
      else flag = "ok";

      return {
        id: budget.id,
        category: budget.category,
        limit,
        spent,
        remaining,
        percentage,
        flag,
        message:
          flag === "exceeded"
            ? `⚠ You exceeded your ${budget.category} budget by ₱${Math.abs(remaining).toFixed(2)}`
            : flag === "near_limit"
              ? `⚠ You've used ${percentage}% of your ${budget.category} budget`
              : null,
      };
    });

    res.json(status);
  } catch (err) {
    console.error("Budget status error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET SINGLE BUDGET STATUS BY CATEGORY ─────────────
const getBudgetByCategory = async (req, res) => {
  const { category } = req.params;

  try {
    const result = await pool.query(
      `SELECT * FROM budgets
       WHERE user_id = $1 AND category = $2`,
      [req.user.id, category],
    );

    if (result.rows.length === 0) {
      return res
        .status(404)
        .json({ message: "No budget set for this category." });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Get budget by category error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

module.exports = {
  getBudgets,
  setBudget,
  deleteBudget,
  getBudgetStatus,
  getBudgetByCategory,
};
