// src/pages/Timeline.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useCallback, useMemo } from "react";
import {
  FiRefreshCw,
  FiFilter,
  FiTrendingUp,
  FiTrendingDown,
} from "react-icons/fi";
import api from "../api/axios";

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
const ALL_CATS = [
  "Food",
  "Transportation",
  "Bills",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Others",
  "Salary",
  "Freelance",
  "Business",
  "Allowance",
  "Investment",
  "Gift",
];
const fmt = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

// Group transactions by date
function groupByDate(txs) {
  const groups = {};
  txs.forEach((tx) => {
    if (!groups[tx.date]) groups[tx.date] = [];
    groups[tx.date].push(tx);
  });
  return Object.entries(groups).sort((a, b) => b[0].localeCompare(a[0]));
}

function formatDateLabel(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  if (d.toDateString() === now.toDateString()) return "Today";
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

export default function Timeline() {
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Filters
  const [typeFilter, setTypeFilter] = useState("all"); // all | income | expense
  const [catFilter, setCatFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [incRes, expRes] = await Promise.all([
        api.get("/income"),
        api.get("/expenses"),
      ]);
      setIncome(incRes.data);
      setExpenses(expRes.data);
    } catch {
      setError("Failed to load transactions.");
    } finally {
      setLoading(false);
    }
  }, []);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchAll);
  }, [fetchAll, registerRefresh]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  // Combine, filter, sort
  const combined = useMemo(() => {
    const all = [
      ...income.map((i) => ({
        ...i,
        type: "income",
        label: i.source,
        desc: i.note,
      })),
      ...expenses.map((e) => ({
        ...e,
        type: "expense",
        label: e.category,
        desc: e.description,
      })),
    ];

    return all
      .filter((tx) => {
        if (typeFilter !== "all" && tx.type !== typeFilter) return false;
        if (catFilter !== "all" && tx.label !== catFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [income, expenses, typeFilter, catFilter, dateFrom, dateTo]);

  const grouped = groupByDate(combined);
  const totalIncome = combined
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + parseFloat(t.amount), 0);
  const totalExpense = combined
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + parseFloat(t.amount), 0);

  const resetFilters = () => {
    setTypeFilter("all");
    setCatFilter("all");
    setDateFrom("");
    setDateTo("");
  };

  const hasFilters =
    typeFilter !== "all" || catFilter !== "all" || dateFrom || dateTo;

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🗓 Timeline</div>
        <button
          className={`btn btn-ghost btn-sm ${showFilters ? "active-filter-btn" : ""}`}
          onClick={() => setShowFilters((o) => !o)}
        >
          <FiFilter />
          Filters {hasFilters && <span className="filter-badge" />}
        </button>
      </div>

      {/* ── Filter Panel ── */}
      {showFilters && (
        <div className="card filter-panel">
          <div className="filter-grid">
            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Type</label>
              <select
                className="form-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
              >
                <option value="all">All types</option>
                <option value="income">Income only</option>
                <option value="expense">Expenses only</option>
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
              >
                <option value="all">All categories</option>
                {ALL_CATS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">From</label>
              <input
                className="form-input"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ margin: 0 }}>
              <label className="form-label">To</label>
              <input
                className="form-input"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          {hasFilters && (
            <button
              className="btn btn-ghost btn-sm"
              style={{ marginTop: "0.75rem" }}
              onClick={resetFilters}
            >
              ✕ Clear filters
            </button>
          )}
        </div>
      )}

      {/* ── Summary strip ── */}
      {combined.length > 0 && (
        <div className="timeline-summary">
          <div className="timeline-summary-item">
            <FiTrendingUp style={{ color: "var(--success)" }} />
            <span className="tl-income">{fmt(totalIncome)}</span>
          </div>
          <div className="timeline-summary-sep" />
          <div className="timeline-summary-item">
            <FiTrendingDown style={{ color: "var(--danger)" }} />
            <span className="tl-expense">{fmt(totalExpense)}</span>
          </div>
          <div className="timeline-summary-sep" />
          <div className="timeline-summary-item">
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              {combined.length} transactions
            </span>
          </div>
        </div>
      )}

      {/* ── Timeline list ── */}
      {loading ? (
        <div className="loading-state">
          <FiRefreshCw className="spin" />
          <p>Loading transactions...</p>
        </div>
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : combined.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">🗓</div>
            <p>
              {hasFilters
                ? "No transactions match your filters."
                : "No transactions yet."}
            </p>
            {hasFilters && (
              <button
                className="btn btn-ghost btn-sm"
                style={{ marginTop: "0.75rem" }}
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      ) : (
        grouped.map(([date, txs]) => (
          <div key={date} className="timeline-group">
            <div className="timeline-date-label">
              <span>{formatDateLabel(date)}</span>
              <span className="timeline-date-sub">{date}</span>
            </div>

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
              <div className="tx-list" style={{ padding: "0 1.25rem" }}>
                {txs.map((tx) => (
                  <div key={tx.id + tx.type} className="tx-item">
                    <div className={`tx-icon-wrap ${tx.type}`}>
                      {CAT_ICONS[tx.label] || "💸"}
                    </div>
                    <div className="tx-info">
                      <div className="tx-cat">{tx.label}</div>
                      <div className="tx-note">{tx.desc || "—"}</div>
                    </div>
                    <div className="tx-right">
                      <div className={`tx-amount ${tx.type}`}>
                        {tx.type === "income" ? "+" : "-"}
                        {fmt(tx.amount)}
                      </div>
                      <div className="tx-date">{tx.type}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
