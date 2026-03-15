// server/index.js
const express = require("express");
const cors = require("cors");
require("dotenv").config();
require("./config/db");

const authRoutes = require("./routes/auth");
const incomeRoutes = require("./routes/income");
const expenseRoutes = require('./routes/expenses');
const budgetRoutes  = require('./routes/budgets');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/income", incomeRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/budgets',  budgetRoutes);

app.get("/", (req, res) => {
  res.json({ message: "🟢 BudgetWise API is running" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
