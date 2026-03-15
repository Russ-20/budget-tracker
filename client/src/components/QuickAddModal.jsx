// src/components/QuickAddModal.jsx
import { useState } from "react";
import { FiX } from "react-icons/fi";
import api from "../api/axios";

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
const INCOME_SOURCES = [
  "Salary",
  "Freelance",
  "Business",
  "Allowance",
  "Investment",
  "Gift",
  "Others",
];

const today = () => new Date().toISOString().split("T")[0];

export default function QuickAddModal({ type, onClose, onSaved }) {
  const isExpense = type === "expense";

  const [form, setForm] = useState({
    amount: "",
    category: "Food",
    source: "Salary",
    description: "",
    note: "",
    date: today(),
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState(null);

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isExpense) {
        const res = await api.post("/expenses", {
          amount: parseFloat(form.amount),
          category: form.category,
          description: form.description,
          date: form.date,
        });
        if (res.data.budgetWarning) setWarning(res.data.budgetWarning);
        else {
          onSaved?.();
          onClose();
        }
      } else {
        await api.post("/income", {
          amount: parseFloat(form.amount),
          source: form.source,
          note: form.note,
          date: form.date,
        });
        onSaved?.();
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  // If we got a budget warning, show it before closing
  if (warning) {
    return (
      <div
        className="modal-overlay"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="modal-box">
          <div className="modal-header">
            <span className="modal-title">⚠ Budget Alert</span>
            <button className="modal-close" onClick={onClose}>
              <FiX />
            </button>
          </div>
          <div
            className={`alert ${warning.type === "exceeded" ? "alert-danger" : "alert-warning"}`}
          >
            {warning.message}
          </div>
          <div className="budget-bar-bg" style={{ margin: "1rem 0" }}>
            <div
              className={`budget-bar-fill ${warning.type === "exceeded" ? "over" : "warn"}`}
              style={{ width: Math.min(warning.percentage, 100) + "%" }}
            />
          </div>
          <p
            style={{
              fontSize: "0.85rem",
              color: "var(--text-muted)",
              marginBottom: "1.25rem",
            }}
          >
            ₱{warning.spent.toLocaleString()} spent of ₱
            {warning.limit.toLocaleString()} limit
          </p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Dismiss
            </button>
            <button
              className="btn btn-primary"
              onClick={() => {
                onSaved?.();
                onClose();
              }}
            >
              Got it
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box">
        <div className="modal-header">
          <span className="modal-title">
            {isExpense ? "⚡ Quick Expense" : "⚡ Quick Income"}
          </span>
          <button className="modal-close" onClick={onClose}>
            <FiX />
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Amount (₱)</label>
            <input
              className="form-input"
              type="number"
              min="1"
              step="0.01"
              placeholder="0.00"
              value={form.amount}
              onChange={(e) => upd("amount", e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              {isExpense ? "Category" : "Source"}
            </label>
            <select
              className="form-select"
              value={isExpense ? form.category : form.source}
              onChange={(e) =>
                upd(isExpense ? "category" : "source", e.target.value)
              }
            >
              {(isExpense ? EXPENSE_CATS : INCOME_SOURCES).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              {isExpense ? "Description" : "Note"}
            </label>
            <input
              className="form-input"
              type="text"
              placeholder={isExpense ? "What did you spend on?" : "Any note?"}
              value={isExpense ? form.description : form.note}
              onChange={(e) =>
                upd(isExpense ? "description" : "note", e.target.value)
              }
            />
          </div>

          <div className="form-group">
            <label className="form-label">Date</label>
            <input
              className="form-input"
              type="date"
              value={form.date}
              onChange={(e) => upd("date", e.target.value)}
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading
                ? "Saving..."
                : `Add ${isExpense ? "Expense" : "Income"}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
