// src/pages/Expenses.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useCallback } from "react";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiRefreshCw,
  FiAlertTriangle,
} from "react-icons/fi";
import api from "../api/axios";
import MonthPicker from "../components/MonthPicker";
import Modal from "../components/Modal";
import TxForm from "../components/TxForm";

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
const fmt = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Expenses() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/expenses/${year}/${month}`);
      setItems(res.data);
    } catch {
      setError("Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchExpenses);
  }, [fetchExpenses, registerRefresh]);

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleAdd = async (data) => {
    setSaving(true);
    try {
      const res = await api.post("/expenses", {
        amount: data.amount,
        category: data.category,
        description: data.description,
        date: data.date,
      });
      setModal(null);
      fetchExpenses();
      // Show budget warning if returned
      if (res.data.budgetWarning) setWarning(res.data.budgetWarning);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add expense.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (data) => {
    setSaving(true);
    try {
      await api.put(`/expenses/${modal.item.id}`, {
        amount: data.amount,
        category: data.category,
        description: data.description,
        date: data.date,
      });
      setModal(null);
      fetchExpenses();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update expense.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this expense?")) return;
    try {
      await api.delete(`/expenses/${id}`);
      fetchExpenses();
    } catch {
      alert("Failed to delete expense.");
    }
  };

  const filtered = items.filter(
    (i) => filter === "all" || i.category === filter,
  );

  const total = filtered.reduce((s, i) => s + parseFloat(i.amount), 0);

  return (
    <div>
      <div className="section-header">
        <div className="section-title">🔴 Expenses</div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setModal("add")}
        >
          <FiPlus /> Add Expense
        </button>
      </div>

      <MonthPicker
        year={year}
        month={month}
        onChange={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
      />

      {/* Summary card */}
      <div
        className="metric-card expense"
        style={{ marginBottom: "1.25rem", borderRadius: "var(--radius)" }}
      >
        <div className="metric-label">Total Expenses This Month</div>
        <div className="metric-value">{fmt(total)}</div>
        <div className="metric-sub">{filtered.length} entries</div>
      </div>

      {/* Budget warning banner */}
      {warning && (
        <div
          className={`alert ${warning.type === "exceeded" ? "alert-danger" : "alert-warning"}`}
          style={{ marginBottom: "1rem", cursor: "pointer" }}
          onClick={() => setWarning(null)}
        >
          <FiAlertTriangle />
          <span>{warning.message} &nbsp;✕</span>
        </div>
      )}

      {/* Category filter chips */}
      <div className="chips">
        <button
          className={`chip ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        {EXPENSE_CATS.map((c) => (
          <button
            key={c}
            className={`chip ${filter === c ? "active" : ""}`}
            onClick={() => setFilter(c)}
          >
            {c}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="loading-state">
          <FiRefreshCw className="spin" />
          <p>Loading...</p>
        </div>
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : (
        <div className="card">
          {filtered.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🧾</div>
              <p>No expenses this month.</p>
            </div>
          ) : (
            <div className="tx-list">
              {filtered
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((item) => (
                  <div key={item.id} className="tx-item">
                    <div className="tx-icon-wrap expense">
                      {CAT_ICONS[item.category] || "💸"}
                    </div>
                    <div className="tx-info">
                      <div className="tx-cat">{item.category}</div>
                      <div className="tx-note">{item.description || "—"}</div>
                    </div>
                    <div
                      className="tx-right"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div>
                        <div className="tx-amount expense">
                          -{fmt(item.amount)}
                        </div>
                        <div className="tx-date">{item.date}</div>
                      </div>
                      <div className="item-actions">
                        <button
                          className="btn btn-ghost btn-sm icon-btn"
                          onClick={() => setModal({ type: "edit", item })}
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          className="btn btn-danger btn-sm icon-btn"
                          onClick={() => handleDelete(item.id)}
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Add Modal */}
      {modal === "add" && (
        <Modal title="Add Expense" onClose={() => setModal(null)}>
          <TxForm
            type="expense"
            onSave={handleAdd}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {modal?.type === "edit" && (
        <Modal title="Edit Expense" onClose={() => setModal(null)}>
          <TxForm
            type="expense"
            initial={modal.item}
            onSave={handleEdit}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}
    </div>
  );
}
