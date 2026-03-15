// server/controllers/incomeController.js
const pool = require("../config/db");

// ── GET ALL INCOME (for logged-in user) ───────────────
const getIncome = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM income
       WHERE user_id = $1
       ORDER BY date DESC, created_at DESC`,
      [req.user.id],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get income error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET INCOME BY MONTH ───────────────────────────────
const getIncomeByMonth = async (req, res) => {
  const { year, month } = req.params;

  try {
    const result = await pool.query(
      `SELECT * FROM income
       WHERE user_id = $1
         AND EXTRACT(YEAR  FROM date) = $2
         AND EXTRACT(MONTH FROM date) = $3
       ORDER BY date DESC`,
      [req.user.id, year, month],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get income by month error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── ADD INCOME ────────────────────────────────────────
const addIncome = async (req, res) => {
  const { amount, source, date, note } = req.body;

  try {
    if (!amount || !source || !date) {
      return res
        .status(400)
        .json({ message: "Amount, source, and date are required." });
    }

    if (amount <= 0) {
      return res
        .status(400)
        .json({ message: "Amount must be greater than zero." });
    }

    const result = await pool.query(
      `INSERT INTO income (user_id, amount, source, date, note)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [req.user.id, amount, source, date, note || null],
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("Add income error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── UPDATE INCOME ─────────────────────────────────────
const updateIncome = async (req, res) => {
  const { id } = req.params;
  const { amount, source, date, note } = req.body;

  try {
    // Make sure the record belongs to the logged-in user
    const existing = await pool.query(
      "SELECT * FROM income WHERE id = $1 AND user_id = $2",
      [id, req.user.id],
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Income record not found." });
    }

    const result = await pool.query(
      `UPDATE income
       SET amount = $1,
           source = $2,
           date   = $3,
           note   = $4
       WHERE id = $5 AND user_id = $6
       RETURNING *`,
      [
        amount ?? existing.rows[0].amount,
        source ?? existing.rows[0].source,
        date ?? existing.rows[0].date,
        note ?? existing.rows[0].note,
        id,
        req.user.id,
      ],
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error("Update income error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── DELETE INCOME ─────────────────────────────────────
const deleteIncome = async (req, res) => {
  const { id } = req.params;

  try {
    const existing = await pool.query(
      "SELECT * FROM income WHERE id = $1 AND user_id = $2",
      [id, req.user.id],
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "Income record not found." });
    }

    await pool.query("DELETE FROM income WHERE id = $1 AND user_id = $2", [
      id,
      req.user.id,
    ]);

    res.json({ message: "Income deleted successfully." });
  } catch (err) {
    console.error("Delete income error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

// ── GET INCOME SUMMARY (total per source) ─────────────
const getIncomeSummary = async (req, res) => {
  const { year, month } = req.params;

  try {
    const result = await pool.query(
      `SELECT source,
              SUM(amount) AS total,
              COUNT(*)    AS count
       FROM income
       WHERE user_id = $1
         AND EXTRACT(YEAR  FROM date) = $2
         AND EXTRACT(MONTH FROM date) = $3
       GROUP BY source
       ORDER BY total DESC`,
      [req.user.id, year, month],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Income summary error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
};

module.exports = {
  getIncome,
  getIncomeByMonth,
  addIncome,
  updateIncome,
  deleteIncome,
  getIncomeSummary,
};
