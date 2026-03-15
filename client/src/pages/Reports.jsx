// src/pages/Reports.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useCallback } from "react";
import {
  FiRefreshCw,
  FiTrendingUp,
  FiTrendingDown,
  FiDollarSign,
} from "react-icons/fi";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import api from "../api/axios";
import MonthPicker from "../components/MonthPicker";

const CAT_ICONS = {
  Food: "🍜",
  Transportation: "🚌",
  Bills: "💡",
  Shopping: "🛍️",
  Entertainment: "🎮",
  Health: "💊",
  Education: "📚",
  Others: "📦",
};
const CAT_COLORS = [
  "#124559",
  "#598392",
  "#2e7d54",
  "#d4690a",
  "#7b4ea0",
  "#1e6a8a",
  "#c0392b",
  "#aec3b0",
];
const fmt = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// Custom tooltip for charts
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "white",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-sm)",
        padding: "0.6rem 0.9rem",
        fontSize: "0.85rem",
        boxShadow: "var(--shadow)",
      }}
    >
      <p style={{ fontWeight: 600, marginBottom: 4 }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.color }}>
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
}

export default function Reports() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [incomeRes, expenseRes, summaryRes, trendRes] = await Promise.all([
        api.get(`/income/${year}/${month}`),
        api.get(`/expenses/${year}/${month}`),
        api.get(`/expenses/summary/${year}/${month}`),
        api.get("/expenses/monthly-totals"),
      ]);
      setData({
        income: incomeRes.data,
        expenses: expenseRes.data,
        summary: summaryRes.data,
        trend: trendRes.data,
      });
    } catch {
      setError("Failed to load report data.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchReports);
  }, [fetchReports, registerRefresh]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  if (loading)
    return (
      <div className="loading-state">
        <FiRefreshCw className="spin" />
        <p>Building your report...</p>
      </div>
    );

  if (error) return <div className="alert alert-danger">{error}</div>;

  const totalIncome = data.income.reduce((s, i) => s + parseFloat(i.amount), 0);
  const totalExpenses = data.expenses.reduce(
    (s, e) => s + parseFloat(e.amount),
    0,
  );
  const balance = totalIncome - totalExpenses;
  const savingsRate =
    totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0;

  // Pie chart data
  const pieData = data.summary.map((s, i) => ({
    name: s.category,
    value: parseFloat(s.total),
    color: CAT_COLORS[i % CAT_COLORS.length],
  }));

  // Bar chart — income vs expenses trend (last 6 months)
  // Build a unified month list
  const trendMap = {};
  data.trend.forEach((t) => {
    trendMap[t.month] = parseFloat(t.total);
  });

  // Also fetch income trend — we'll approximate from current data
  // Build last-6-months labels
  const barData = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      month: MONTHS[d.getMonth()],
      Expenses: trendMap[key] || 0,
    };
  });

  // Income by source for this month
  const incomeBySource = data.income.reduce((acc, i) => {
    acc[i.source] = (acc[i.source] || 0) + parseFloat(i.amount);
    return acc;
  }, {});

  return (
    <div>
      <div className="section-title" style={{ marginBottom: "1rem" }}>
        📈 Monthly Report
      </div>

      <MonthPicker
        year={year}
        month={month}
        onChange={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
      />

      {/* ── Summary metric cards ── */}
      <div className="metric-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
        <div className="metric-card income">
          <div className="metric-label">Income</div>
          <div className="metric-value" style={{ fontSize: "1.2rem" }}>
            {fmt(totalIncome)}
          </div>
          <div className="metric-sub">{data.income.length} entries</div>
          <FiTrendingUp className="metric-icon" />
        </div>
        <div className="metric-card expense">
          <div className="metric-label">Expenses</div>
          <div className="metric-value" style={{ fontSize: "1.2rem" }}>
            {fmt(totalExpenses)}
          </div>
          <div className="metric-sub">{data.expenses.length} entries</div>
          <FiTrendingDown className="metric-icon" />
        </div>
        <div
          className={`metric-card ${balance >= 0 ? "balance-pos" : "balance-neg"}`}
        >
          <div className="metric-label">Balance</div>
          <div className="metric-value" style={{ fontSize: "1.2rem" }}>
            {balance >= 0 ? "+" : ""}
            {fmt(balance)}
          </div>
          <FiDollarSign className="metric-icon" />
        </div>
        <div
          className="metric-card"
          style={{ background: "var(--ash)", color: "var(--ink)" }}
        >
          <div className="metric-label" style={{ opacity: 0.7 }}>
            Savings Rate
          </div>
          <div className="metric-value" style={{ fontSize: "1.2rem" }}>
            {savingsRate}%
          </div>
          <div className="metric-sub" style={{ opacity: 0.7 }}>
            of income saved
          </div>
        </div>
      </div>

      {/* ── Spending by category — Pie chart ── */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="card-title">🥧 Spending by Category</div>
        {pieData.length === 0 ? (
          <div className="empty-state">
            <p>No expense data this month.</p>
          </div>
        ) : (
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={90}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {pieData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => fmt(v)} />
                <Legend
                  formatter={(value) => `${CAT_ICONS[value] || ""} ${value}`}
                  iconType="circle"
                  iconSize={10}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── 6-month spending trend ── */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="card-title">📊 6-Month Spending Trend</div>
        <div style={{ height: 200 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={barData}
              margin={{ top: 5, right: 5, left: 0, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.06)" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis
                tick={{ fontSize: 11 }}
                tickFormatter={(v) => "₱" + (v / 1000).toFixed(0) + "k"}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="Expenses" fill="#598392" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Category breakdown table ── */}
      <div className="card" style={{ marginBottom: "1.25rem" }}>
        <div className="card-title">📋 Category Breakdown</div>
        {data.summary.length === 0 ? (
          <div className="empty-state">
            <p>No expenses to summarize.</p>
          </div>
        ) : (
          <div>
            {data.summary.map((s, i) => {
              const pct =
                totalExpenses > 0
                  ? Math.round((parseFloat(s.total) / totalExpenses) * 100)
                  : 0;
              return (
                <div key={s.category} className="report-row">
                  <div className="report-cat">
                    <div
                      className="cat-dot"
                      style={{ background: CAT_COLORS[i % CAT_COLORS.length] }}
                    />
                    <span>
                      {CAT_ICONS[s.category]} {s.category}
                    </span>
                    <span className="report-count">{s.count}x</span>
                  </div>
                  <div className="report-right">
                    <span className="report-amount">{fmt(s.total)}</span>
                    <span className="report-pct">{pct}%</span>
                  </div>
                </div>
              );
            })}

            {/* Total row */}
            <div className="report-row report-total">
              <span>Total Expenses</span>
              <span>{fmt(totalExpenses)}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Income by source ── */}
      {Object.keys(incomeBySource).length > 0 && (
        <div className="card">
          <div className="card-title">💚 Income by Source</div>
          {Object.entries(incomeBySource)
            .sort((a, b) => b[1] - a[1])
            .map(([source, amount]) => {
              const pct =
                totalIncome > 0 ? Math.round((amount / totalIncome) * 100) : 0;
              return (
                <div key={source} className="report-row">
                  <div className="report-cat">
                    <div
                      className="cat-dot"
                      style={{ background: "var(--dark-teal)" }}
                    />
                    <span>{source}</span>
                  </div>
                  <div className="report-right">
                    <span
                      className="report-amount"
                      style={{ color: "var(--success)" }}
                    >
                      {fmt(amount)}
                    </span>
                    <span className="report-pct">{pct}%</span>
                  </div>
                </div>
              );
            })}
        </div>
      )}
    </div>
  );
}
