// src/components/Layout.jsx
import { useState, createContext, useContext } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  FiHome,
  FiTrendingUp,
  FiTrendingDown,
  FiTarget,
  FiBarChart2,
  FiClock,
  FiLogOut,
  FiPlus,
  FiX,
} from "react-icons/fi";
import QuickAddModal from "./QuickAddModal";

// Context so any page can trigger a refresh after Quick Add
export const RefreshContext = createContext(() => {});
export const useRefresh = () => useContext(RefreshContext);

const NAV_ITEMS = [
  { path: "/", icon: <FiHome />, label: "Home" },
  { path: "/income", icon: <FiTrendingUp />, label: "Income" },
  { path: "/expenses", icon: <FiTrendingDown />, label: "Expenses" },
  { path: "/budget", icon: <FiTarget />, label: "Budget" },
  { path: "/reports", icon: <FiBarChart2 />, label: "Reports" },
  { path: "/timeline", icon: <FiClock />, label: "Timeline" },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [fabOpen, setFabOpen] = useState(false);
  const [quickAdd, setQuickAdd] = useState(null);
  const [refreshFn, setRefreshFn] = useState(() => () => {});

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const openQuickAdd = (type) => {
    setQuickAdd(type);
    setFabOpen(false);
  };

  // Pages register their refresh function via this
  const registerRefresh = (fn) => setRefreshFn(() => fn);

  return (
    <RefreshContext.Provider value={registerRefresh}>
      <div className="shell">
        {/* ── Topbar ── */}
        <header className="topbar">
          <div className="topbar-logo">
            <div className="topbar-logo-icon">💰</div>
            <span>BudgetWise</span>
          </div>
          <div className="topbar-right">
            <span className="topbar-username">{user?.name}</span>
            <div className="topbar-avatar">{user?.name?.[0].toUpperCase()}</div>
            <button className="topbar-logout" onClick={handleLogout}>
              <FiLogOut /> Logout
            </button>
          </div>
        </header>

        {/* ── Page Content ── */}
        <main className="main-content">
          <div className="content-inner">{children}</div>
        </main>

        {/* ── FAB Quick Add ── */}
        {fabOpen && (
          <div className="fab-menu">
            <button
              className="fab-option"
              onClick={() => openQuickAdd("income")}
            >
              <span>Add Income</span>
              <div className="fab-dot income">
                <FiTrendingUp />
              </div>
            </button>
            <button
              className="fab-option"
              onClick={() => openQuickAdd("expense")}
            >
              <span>Add Expense</span>
              <div className="fab-dot expense">
                <FiTrendingDown />
              </div>
            </button>
          </div>
        )}

        <button
          className={`fab ${fabOpen ? "fab-open" : ""}`}
          onClick={() => setFabOpen((o) => !o)}
        >
          {fabOpen ? <FiX /> : <FiPlus />}
        </button>

        {/* ── Bottom Nav ── */}
        <nav className="bottom-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname === item.path ? "active" : ""}`}
              onClick={() => {
                navigate(item.path);
                setFabOpen(false);
              }}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </button>
          ))}
        </nav>

        {/* ── Quick Add Modal ── */}
        {quickAdd && (
          <QuickAddModal
            type={quickAdd}
            onClose={() => setQuickAdd(null)}
            onSaved={() => {
              refreshFn();
              setQuickAdd(null);
            }}
          />
        )}
      </div>
    </RefreshContext.Provider>
  );
}
