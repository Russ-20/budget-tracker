// src/pages/Budget.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useCallback } from "react";
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from "react-icons/fi";
import api from "../api/axios";
import MonthPicker from "../components/MonthPicker";
import Modal from "../components/Modal";

const EXPENSE_CATS = [
  "Food",
  "Transportation",
  "Bills",
  "Shopping",
  "Entertainment",
  "Health",
  "Education",
  "Others",
];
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

function BudgetForm({ initial, onSave, onClose, loading }) {
  const [category, setCategory] = useState(initial?.category || "Food");
  const [limit, setLimit] = useState(initial?.limit || "");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!limit || parseFloat(limit) <= 0) return;
    onSave({ category, limit_amount: parseFloat(limit) });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-group">
        <label className="form-label">Category</label>
        <select
          className="form-select"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          disabled={!!initial}
        >
          {EXPENSE_CATS.map((c) => (
            <option key={c} value={c}>
              {CAT_ICONS[c]} {c}
            </option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label className="form-label">Monthly Limit (₱)</label>
        <input
          className="form-input"
          type="number"
          min="1"
          step="0.01"
          placeholder="e.g. 4000"
          value={limit}
          onChange={(e) => setLimit(e.target.value)}
          required
        />
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? "Saving..." : "💾 Save Budget"}
        </button>
      </div>
    </form>
  );
}

export default function Budget() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [status, setStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // null | 'add' | {type:'edit', item}
  const [saving, setSaving] = useState(false);

  const fetchStatus = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/budgets/status/${year}/${month}`);
      setStatus(res.data);
    } catch {
      setError("Failed to load budget data.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchStatus);
  }, [fetchStatus, registerRefresh]);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  const handleSave = async (data) => {
    setSaving(true);
    try {
      await api.post("/budgets", data);
      setModal(null);
      fetchStatus();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save budget.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Remove this budget limit?")) return;
    try {
      await api.delete(`/budgets/${id}`);
      fetchStatus();
    } catch {
      alert("Failed to delete budget.");
    }
  };

  // Categories that don't have a budget set yet
  const setCats = status.map((s) => s.category);
  const unsetCats = EXPENSE_CATS.filter((c) => !setCats.includes(c));

  // Summary counts
  const overCount = status.filter((s) => s.flag === "exceeded").length;
  const warnCount = status.filter((s) => s.flag === "near_limit").length;

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🎯 Budget Limits</div>
        {unsetCats.length > 0 && (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setModal("add")}
          >
            <FiPlus /> Set Budget
          </button>
        )}
      </div>

      <MonthPicker
        year={year}
        month={month}
        onChange={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
      />

      {/* Summary row */}
      {status.length > 0 && (
        <div className="budget-summary-row">
          <div className="budget-summary-item">
            <span className="budget-summary-num">{status.length}</span>
            <span className="budget-summary-label">Categories tracked</span>
          </div>
          <div className="budget-summary-item">
            <span className="budget-summary-num warn">{warnCount}</span>
            <span className="budget-summary-label">Near limit</span>
          </div>
          <div className="budget-summary-item">
            <span className="budget-summary-num danger">{overCount}</span>
            <span className="budget-summary-label">Exceeded</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="loading-state">
          <FiRefreshCw className="spin" />
          <p>Loading budgets...</p>
        </div>
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : (
        <>
          {/* Set budgets */}
          {status.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-icon">🎯</div>
                <p>No budget limits set yet.</p>
                <button
                  className="btn btn-primary"
                  style={{ marginTop: "1rem" }}
                  onClick={() => setModal("add")}
                >
                  <FiPlus /> Set Your First Budget
                </button>
              </div>
            </div>
          ) : (
            <div className="card">
              {status.map((b, idx) => (
                <div key={b.id} className="budget-item">
                  <div className="budget-header">
                    <div className="budget-cat-label">
                      <span>{CAT_ICONS[b.category]}</span>
                      <span>{b.category}</span>
                      {b.flag === "exceeded" && (
                        <span className="budget-badge over">Over budget</span>
                      )}
                      {b.flag === "near_limit" && (
                        <span className="budget-badge warn">Near limit</span>
                      )}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <span className="budget-amounts">
                        {fmt(b.spent)} / {fmt(b.limit)}
                      </span>
                      <button
                        className="btn btn-ghost btn-sm icon-btn"
                        onClick={() => setModal({ type: "edit", item: b })}
                      >
                        <FiEdit2 />
                      </button>
                      <button
                        className="btn btn-danger btn-sm icon-btn"
                        onClick={() => handleDelete(b.id)}
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="budget-bar-bg">
                    <div
                      className={`budget-bar-fill ${b.flag === "exceeded" ? "over" : b.flag === "near_limit" ? "warn" : "ok"}`}
                      style={{
                        width: b.percentage + "%",
                        background:
                          b.flag === "ok"
                            ? CAT_COLORS[idx % CAT_COLORS.length]
                            : undefined,
                      }}
                    />
                  </div>

                  {/* Stats row */}
                  <div className="budget-stats-row">
                    <span className="budget-pct">{b.percentage}% used</span>
                    {b.flag === "exceeded" ? (
                      <span className="budget-over-msg">
                        🔴 Over by {fmt(b.spent - b.limit)}
                      </span>
                    ) : (
                      <span className="budget-remaining">
                        {fmt(b.remaining)} remaining
                      </span>
                    )}
                  </div>

                  {b.message && (
                    <div
                      className={`alert ${b.flag === "exceeded" ? "alert-danger" : "alert-warning"}`}
                      style={{ marginTop: "0.5rem", padding: "0.5rem 0.75rem" }}
                    >
                      {b.message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Unset categories hint */}
          {unsetCats.length > 0 && (
            <div className="card" style={{ marginTop: "1.25rem" }}>
              <div className="card-title" style={{ marginBottom: "0.75rem" }}>
                📋 Categories without a limit
              </div>
              <div className="chips">
                {unsetCats.map((c) => (
                  <button
                    key={c}
                    className="chip"
                    onClick={() => setModal({ type: "add-cat", cat: c })}
                  >
                    {CAT_ICONS[c]} {c} +
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Add Modal */}
      {(modal === "add" || modal?.type === "add-cat") && (
        <Modal title="Set Budget Limit" onClose={() => setModal(null)}>
          <BudgetForm
            initial={modal?.cat ? { category: modal.cat } : undefined}
            onSave={handleSave}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {modal?.type === "edit" && (
        <Modal
          title={`Edit Budget: ${modal.item.category}`}
          onClose={() => setModal(null)}
        >
          <BudgetForm
            initial={{ category: modal.item.category, limit: modal.item.limit }}
            onSave={handleSave}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}
    </div>
  );
}
