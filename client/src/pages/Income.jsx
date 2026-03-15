// src/pages/Income.jsx
import { useRefresh } from "../components/Layout";
import { useState, useEffect, useCallback } from "react";
import { FiPlus, FiEdit2, FiTrash2, FiRefreshCw } from "react-icons/fi";
import api from "../api/axios";
import MonthPicker from "../components/MonthPicker";
import Modal from "../components/Modal";
import TxForm from "../components/TxForm";

const INCOME_SOURCES = [
  "Salary",
  "Freelance",
  "Business",
  "Allowance",
  "Investment",
  "Gift",
  "Others",
];
const SOURCE_ICONS = {
  Salary: "💼",
  Freelance: "💻",
  Business: "🏢",
  Allowance: "👨‍👩‍👦",
  Investment: "📈",
  Gift: "🎁",
  Others: "💸",
};
const fmt = (n) =>
  "₱" +
  Number(n).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function Income() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [modal, setModal] = useState(null); // null | 'add' | {item}
  const [saving, setSaving] = useState(false);

  const fetchIncome = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/income/${year}/${month}`);
      setItems(res.data);
    } catch {
      setError("Failed to load income data.");
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  const registerRefresh = useRefresh();
  useEffect(() => {
    registerRefresh(fetchIncome);
  }, [fetchIncome, registerRefresh]);

  useEffect(() => {
    fetchIncome();
  }, [fetchIncome]);

  const handleAdd = async (data) => {
    setSaving(true);
    try {
      await api.post("/income", {
        amount: data.amount,
        source: data.source,
        note: data.note,
        date: data.date,
      });
      setModal(null);
      fetchIncome();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add income.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (data) => {
    setSaving(true);
    try {
      await api.put(`/income/${modal.item.id}`, {
        amount: data.amount,
        source: data.source,
        note: data.note,
        date: data.date,
      });
      setModal(null);
      fetchIncome();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update income.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this income entry?")) return;
    try {
      await api.delete(`/income/${id}`);
      fetchIncome();
    } catch {
      alert("Failed to delete income.");
    }
  };

  const filtered = items.filter((i) => filter === "all" || i.source === filter);

  const total = filtered.reduce((s, i) => s + parseFloat(i.amount), 0);

  return (
    <div>
      <div className="section-header">
        <div className="section-title">💚 Income</div>
        <button
          className="btn btn-primary btn-sm"
          onClick={() => setModal("add")}
        >
          <FiPlus /> Add Income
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
        className="metric-card income"
        style={{ marginBottom: "1.25rem", borderRadius: "var(--radius)" }}
      >
        <div className="metric-label">Total Income This Month</div>
        <div className="metric-value">{fmt(total)}</div>
        <div className="metric-sub">{filtered.length} entries</div>
      </div>

      {/* Source filter chips */}
      <div className="chips">
        <button
          className={`chip ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        {INCOME_SOURCES.map((s) => (
          <button
            key={s}
            className={`chip ${filter === s ? "active" : ""}`}
            onClick={() => setFilter(s)}
          >
            {s}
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
              <div className="empty-icon">💚</div>
              <p>No income entries this month.</p>
            </div>
          ) : (
            <div className="tx-list">
              {filtered
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((item) => (
                  <div key={item.id} className="tx-item">
                    <div className="tx-icon-wrap income">
                      {SOURCE_ICONS[item.source] || "💸"}
                    </div>
                    <div className="tx-info">
                      <div className="tx-cat">{item.source}</div>
                      <div className="tx-note">{item.note || "—"}</div>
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
                        <div className="tx-amount income">
                          +{fmt(item.amount)}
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
        <Modal title="Add Income" onClose={() => setModal(null)}>
          <TxForm
            type="income"
            onSave={handleAdd}
            onClose={() => setModal(null)}
            loading={saving}
          />
        </Modal>
      )}

      {/* Edit Modal */}
      {modal?.type === "edit" && (
        <Modal title="Edit Income" onClose={() => setModal(null)}>
          <TxForm
            type="income"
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
