// src/pages/Dashboard.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import MonthPicker from "../components/MonthPicker";
import api from "../api/axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
  FiAlertTriangle,
  FiRefreshCw,
} from "react-icons/fi";

const CAT_ICONS = {
  Food: "🍜",
  Transportation: "🚌",
  Bills: "💡",
  Shopping: "🛍️",
  Entertainment: "🎮",
  Health: "💊",
  Education: "📚",
  Others: "📦",
  Salary: "💼",
  Freelance: "💻",
  Business: "🏢",
  Allowance: "👨‍👩‍👦",
  Investment: "📈",
  Gift: "🎁",
};

const fmt = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [incomeRes, expenseRes, budgetRes, trendRes] = await Promise.all([
        api.get(`/income/${year}/${month}`),
        api.get(`/expenses/${year}/${month}`),
        api.get(`/budgets/status/${year}/${month}`),
        api.get("/expenses/monthly-totals"),
      ]);

      setData({
        income: incomeRes.data,
        expenses: expenseRes.data,
        budgets: budgetRes.data,
        trend: trendRes.data,
      });
    } catch (err) {
      setError("Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchDashboard);
  }, [fetchDashboard, registerRefresh]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  if (loading)
    return (
      <div className="loading-state">
        <FiRefreshCw className="spin" />
        <p>Loading dashboard...</p>
      </div>
    );

  if (error) return <div className="alert alert-danger">{error}</div>;

  const totalIncome = data.income.reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalExpenses = data.expenses.reduce(
    (s, e) => s + parseFloat(e.amount),
    0,
  );
  const balance = totalIncome - totalExpenses;

  // Combine and sort recent transactions
  const recent = [
    ...data.income.map((i) => ({ ...i, type: "income", label: i.source })),
    ...data.expenses.map((e) => ({ ...e, type: "expense", label: e.category })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  // Budget alerts (exceeded or near limit)
  const alerts = data.budgets.filter((b) => b.flag !== "ok");

  // Chart data — last 6 months trend
  const chartData = data.trend.map((t) => ({
    month: t.month,
    Expenses: parseFloat(t.total),
  }));

  const firstName = user.name.split(" ")[0];
  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? "🌅 Good morning"
      : hour < 18
        ? "☀️ Good afternoon"
        : "🌙 Good evening";

  return (
    <div>
      {/* ── Greeting ── */}
      <div className="greeting">
        <h2>
          {greeting}, {firstName}!
        </h2>
        <p>Here's your financial overview.</p>
      </div>

      {/* ── Month Picker ── */}
      <MonthPicker
        year={year}
        month={month}
        onChange={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
      />

      {/* ── Metric Cards ── */}
      <div className="metric-grid">
        <div className="metric-card income">
          <div className="metric-label">Total Income</div>
          <div className="metric-value">{fmt(totalIncome)}</div>
          <div className="metric-sub">{data.income.length} transactions</div>
          <FiTrendingUp className="metric-icon" />
        </div>

        <div className="metric-card expense">
          <div className="metric-label">Total Expenses</div>
          <div className="metric-value">{fmt(totalExpenses)}</div>
          <div className="metric-sub">{data.expenses.length} transactions</div>
          <FiTrendingDown className="metric-icon" />
        </div>

        <div
          className={`metric-card ${balance >= 0 ? "balance-pos" : "balance-neg"} full`}
        >
          <div className="metric-label">Balance</div>
          <div className="metric-value">
            {balance >= 0 ? "+" : "-"}
            {fmt(Math.abs(balance))}
          </div>
          <div className="metric-sub">
            {balance >= 0
              ? "✅ You're in the green"
              : "⚠ Spending exceeds income"}
          </div>
          <FiDollarSign className="metric-icon" />
        </div>
      </div>

      {/* ── Budget Alerts ── */}
      {alerts.length > 0 && (
        <div style={{ marginBottom: "1.25rem" }}>
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`alert ${a.flag === "exceeded" ? "alert-danger" : "alert-warning"}`}
            >
              <FiAlertTriangle />
              <span>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Spending Trend Chart ── */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="card-title">📊 Monthly Spending Trend</div>
        {chartData.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            No trend data yet.
          </p>
        ) : (
          <div style={{ height: 200 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 5, right: 5, left: 0, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(0,0,0,0.06)"
                />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis
                  tick={{ fontSize: 11 }}
                  tickFormatter={(v) => "₱" + v.toLocaleString()}
                />
                <Tooltip formatter={(v) => fmt(v)} />
                <Bar dataKey="Expenses" fill="#598392" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── Recent Transactions ── */}
      <div className="card">
        <div className="card-title">🕐 Recent Transactions</div>
        {recent.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <p>No transactions yet. Use the + button to add one!</p>
          </div>
        ) : (
          <div className="tx-list">
            {recent.map((tx) => (
              <div key={tx.id + tx.type} className="tx-item">
                <div className={`tx-icon-wrap ${tx.type}`}>
                  {CAT_ICONS[tx.label] || "💸"}
                </div>
                <div className="tx-info">
                  <div className="tx-cat">{tx.label}</div>
                  <div className="tx-note">
                    {tx.type === "income"
                      ? tx.note || "—"
                      : tx.description || "—"}
                  </div>
                </div>
                <div className="tx-right">
                  <div className={`tx-amount ${tx.type}`}>
                    {tx.type === "income" ? "+" : "-"}
                    {fmt(tx.amount)}
                  </div>
                  <div className="tx-date">{tx.date}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
