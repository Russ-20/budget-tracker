// src/components/MonthPicker.jsx
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default function MonthPicker({ year, month, onChange }) {
  const go = (dir) => {
    let m = month + dir;
    let y = year;
    if (m > 12) {
      m = 1;
      y++;
    }
    if (m < 1) {
      m = 12;
      y--;
    }

    // Don't allow future months
    const now = new Date();
    if (
      y > now.getFullYear() ||
      (y === now.getFullYear() && m > now.getMonth() + 1)
    )
      return;

    onChange(y, m);
  };

  const isCurrentMonth = () => {
    const now = new Date();
    return year === now.getFullYear() && month === now.getMonth() + 1;
  };

  return (
    <div className="month-picker">
      <button className="month-btn" onClick={() => go(-1)}>
        <FiChevronLeft />
      </button>
      <span className="month-label">
        {MONTHS[month - 1]} {year}
      </span>
      <button
        className="month-btn"
        onClick={() => go(1)}
        disabled={isCurrentMonth()}
        style={{ opacity: isCurrentMonth() ? 0.3 : 1 }}
      >
        <FiChevronRight />
      </button>
    </div>
  );
}
