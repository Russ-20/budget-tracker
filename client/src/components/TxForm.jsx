// src/components/TxForm.jsx
import { useState } from "react";
import { FiSave, FiX } from "react-icons/fi";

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

export default function TxForm({ type, initial, onSave, onClose, loading }) {
  const isExpense = type === "expense";

  const [form, setForm] = useState({
    amount: initial?.amount || "",
    category: initial?.category || "Food",
    source: initial?.source || "Salary",
    description: initial?.description || "",
    note: initial?.note || "",
    date: initial?.date || today(),
  });

  const upd = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.amount || parseFloat(form.amount) <= 0) return;
    onSave({ ...form, amount: parseFloat(form.amount) });
  };

  return (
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
          <FiX /> Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={loading}>
          <FiSave />
          {loading
            ? "Saving..."
            : initial
              ? "Update"
              : `Add ${isExpense ? "Expense" : "Income"}`}
        </button>
      </div>
    </form>
  );
}
