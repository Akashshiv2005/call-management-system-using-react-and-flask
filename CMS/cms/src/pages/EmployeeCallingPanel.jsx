import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import CustomerCard from "../components/CustomerCard";
import "./EmployeeCallingPanel.css";
import api from "../services/api";

const STATUS_COLOR = {
  Willing: { bg: "#d1fae5", text: "#065f46", dot: "#10b981" },
  "Not Interested": { bg: "#fee2e2", text: "#991b1b", dot: "#ef4444" },
  "Not Reachable": { bg: "#ede9fe", text: "#5b21b6", dot: "#8b5cf6" },
  Pending: { bg: "#fef3c7", text: "#92400e", dot: "#f59e0b" },
};

function StatCard({ icon, value, label, color, delay }) {
  const [displayed, setDisplayed] = useState(0);
  useEffect(() => {
    const timer = setTimeout(() => {
      let start = 0;
      const end = value;
      if (end === 0) { setDisplayed(0); return; }
      const step = Math.ceil(end / 20);
      const interval = setInterval(() => {
        start += step;
        if (start >= end) { setDisplayed(end); clearInterval(interval); }
        else setDisplayed(start);
      }, 50);
      return () => clearInterval(interval);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return (
    <div className="ecp-stat-card" style={{ "--sc": color, animationDelay: `${delay}ms` }}>
      <div className="ecp-stat-glow" />
      <div className="ecp-stat-icon">{icon}</div>
      <div className="ecp-stat-value">{displayed}</div>
      <div className="ecp-stat-label">{label}</div>
    </div>
  );
}

export default function EmployeeCallingPanel() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [notification, setNotification] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [callHistory, setCallHistory] = useState([]);
  const [stats, setStats] = useState({ total: 0, willing: 0, not_interested: 0, not_reachable: 0, total_assigned: 0, avg_duration: 0, completed: 0 });
  const [time, setTime] = useState(new Date());

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    const fetchData = async () => {
      if (!user.id) return;
      try {
        const res = await api.getEmpDashboard(user.id);
        setCustomers(res.customers);
        setCallHistory(res.history);
        setStats(res.stats);
      } catch (err) {
        console.error("Failed to fetch employee data:", err);
      }
    };
    fetchData();
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => { clearInterval(t); };
  }, [user.id]);

  const showNotification = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 3200);
  };

  const handleSaveCall = async (customerData, status, duration, feedback) => {
    try {
      const res = await api.saveCall({
        employee_id: user.id,
        customer_id: customerData.id,
        status,
        duration: status === "Willing" ? duration : null,
        feedback
      });

      if (res.status === 'success') {
        const updatedRes = await api.getEmpDashboard(user.id);
        setCustomers(updatedRes.customers);
        setCallHistory(updatedRes.history);
        setStats(updatedRes.stats);
        showNotification(`✅ Call with ${customerData.name} saved!`, "success");
      }
    } catch (err) {
      console.error("Failed to save call:", err);
      showNotification("❌ Error saving call record", "error");
    }
  };

  const handleDownload = (call) => {
    const blob = new Blob(
      [`Customer: ${call.name}\nPhone: ${call.phone}\nDate: ${call.date}\nStatus: ${call.status}\nDuration: ${call.duration || "N/A"}\nFeedback: ${call.feedback}`],
      { type: "text/plain" }
    );
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `${call.name}_${call.date}.txt` });
    a.click();
    showNotification(`📥 Downloaded ${call.name}'s record`, "info");
  };

  // Build a set of customer IDs that have call history on the selected date
  const calledOnDate = selectedDate
    ? new Set(callHistory.filter(h => (h.date || '').startsWith(selectedDate)).map(h => h.customer_id ?? callHistory.indexOf(h)))
    : null;

  // Use `customers` from API state, NOT dummyCustomers
  const filtered = customers.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase());
    const matchesDate = !selectedDate || calledOnDate?.has(c.id);
    return matchesSearch && matchesDate;
  });

  // Derived — only for date-filtered history list below
  const today = new Date().toISOString().split("T")[0];
  const todayCalls = callHistory.filter(c => (c.date || '').startsWith(today));

  // Stats come from backend (already correctly computed by employee_id)
  const totalToday = stats.total;
  const willing = stats.willing || 0;
  const notInterested = stats.not_interested || 0;
  const avgDur = stats.avg_duration;
  const totalAssigned = stats.total_assigned;
  const completed = stats.completed;
  const remaining = totalAssigned - completed;

  return (
    <div className="ecp-root">
      {/* ── Toast Notification ── */}
      {notification && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 9999,
          background: notification.type === 'success' ? 'var(--success-bg)' : 'var(--danger-bg)',
          color: notification.type === 'success' ? 'var(--success)' : 'var(--danger)',
          padding: '12px 24px', borderRadius: 'var(--radius-md)', fontWeight: 600,
          border: `1px solid ${notification.type === 'success' ? 'var(--success-border)' : 'var(--danger-border)'}`,
          boxShadow: 'var(--shadow-lg)', animation: 'fadeUp 0.3s ease'
        }}>
          {notification.msg}
        </div>
      )}

      {/* ── Header ── */}
      <header className="ecp-header">
        <div className="ecp-header-left">
          <div className="ecp-avatar">{user.name?.[0] || 'U'}</div>
          <div>
            <div className="ecp-header-name">{user.name}</div>
            <span className="ecp-badge-active">Online</span>
          </div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div className="ecp-clock">{time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</div>
          <div className="ecp-date">{time.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        </div>

        <button className="nav-link" onClick={() => navigate('/login')} style={{ border: 'none', background: 'transparent', color: 'var(--danger-light)', cursor: 'pointer' }}>
          🚪 Logout
        </button>
      </header>

      <main className="ecp-main">
        {/* ── Hero ── */}
        <div className="ecp-hero">
          <h1 className="ecp-hero-title">
            Enterprise <span>Calling Dashboard</span>
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '1.1rem' }}>Manage your assigned customers and log interactions with precision.</p>
        </div>

        {/* ── Stats ── */}
        <div className="ecp-stats-row">
          <div className="ecp-stat-card">
            <div className="ecp-stat-value">{totalAssigned}</div>
            <div className="ecp-stat-label">Assigned</div>
          </div>
          <div className="ecp-stat-card">
            <div className="ecp-stat-value" style={{ color: 'var(--success)' }}>{completed}</div>
            <div className="ecp-stat-label">Completed</div>
          </div>
          <div className="ecp-stat-card">
            <div className="ecp-stat-value" style={{ color: 'var(--warning)' }}>{remaining}</div>
            <div className="ecp-stat-label">Remaining</div>
          </div>
          <div className="ecp-stat-card">
            <div className="ecp-stat-value" style={{ color: 'var(--info)' }}>{avgDur || 0}m</div>
            <div className="ecp-stat-label">Avg Duration</div>
          </div>
        </div>

        {/* ── Filters ── */}
        <div className="ecp-filters">
          <div style={{ flex: 1, position: 'relative' }}>
            <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }}>🔍</span>
            <input
              type="text"
              placeholder="Search by customer name..."
              className="ecp-search"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <input
            type="date"
            className="ceo-select"
            style={{ width: 'auto' }}
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
          />
          {selectedDate && <button className="nav-link" onClick={() => setSelectedDate("")}>Clear</button>}
        </div>

        {/* ── Customer List ── */}
        <div className="section-tag">📋 Active Assignments <span className="badge">{filtered.length}</span></div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24, marginBottom: '3rem' }}>
          {filtered.map(c => (
            <CustomerCard key={c.id} data={c} onSave={handleSaveCall} />
          ))}
          {filtered.length === 0 && (
            <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '4rem', background: 'var(--surface)', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎐</div>
              <h3 style={{ color: '#fff', marginBottom: '0.5rem' }}>No assignments found</h3>
              <p style={{ color: 'var(--text-secondary)' }}>You are all caught up or no customers match your filters.</p>
            </div>
          )}
        </div>

        {/* ── History ── */}
        <div className="ecp-history-box">
          <div className="ecp-history-header">
            <h3>📞 Interaction Logs</h3>
          </div>
          <div className="data-grid-wrap">
            <table className="data-grid">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Status</th>
                  <th>Duration</th>
                  <th>Feedback</th>
                  <th>Timestamp</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {callHistory.map((call, i) => {
                  const sc = STATUS_COLOR[call.status] || STATUS_COLOR.Pending;
                  return (
                    <tr key={i}>
                      <td><strong>{call.name}</strong></td>
                      <td>
                        <span className="badge" style={{ background: sc.bg, color: sc.text }}>
                          {call.status}
                        </span>
                      </td>
                      <td>{call.duration || "-"}</td>
                      <td><div className="ecp-feedback">{call.feedback || "No notes provided"}</div></td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{new Date(call.date).toLocaleString()}</td>
                      <td>
                        <button className="nav-link" onClick={() => handleDownload(call)} style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                          📥 Export
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
