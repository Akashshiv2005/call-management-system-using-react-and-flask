import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './ManagerDashboard.css';
import api from '../services/api';

/* ── Constants ── */
const NAV = [
  { key: 'dashboard', icon: '📊', label: 'Dashboard' },
  { key: 'assigned-tasks', icon: '📋', label: 'Assigned Tasks' },
  { key: 'employees', icon: '🧑‍💼', label: 'Employees' },
  { key: 'customers', icon: '👥', label: 'Customers' },
  { key: 'teams', icon: '🏢', label: 'Teams' },
  { key: 'completed', icon: '✅', label: 'Completed' },
  { key: 'pending', icon: '⏳', label: 'Pending' },
  { key: 'reassign', icon: '🔄', label: 'Reassign' },
];

const STATUS_COLOR = {
  Willing: { bg: '#d1fae5', color: '#065f46', dot: '#10b981' },
  Pending: { bg: '#fef3c7', color: '#92400e', dot: '#f59e0b' },
  'Not Interested': { bg: '#fee2e2', color: '#991b1b', dot: '#ef4444' },
  'Not Willing': { bg: '#fee2e2', color: '#991b1b', dot: '#ef4444' },
};

/* ── Helper UI Components ── */
function Toast({ msg, type, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3000);
    return () => clearTimeout(t);
  }, [onDone]);

  const typeClass = type === 'error' ? 'mgr-toast-error' : type === 'warn' ? 'mgr-toast-warn' : 'mgr-toast-success';

  return (
    <div className={`mgr-toast ${typeClass}`}>
      {msg}
    </div>
  );
}

function SectionHeader({ title, subtitle }) {
  return (
    <div className="mgr-section-hdr">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}

function Card({ title, children, icon }) {
  return (
    <div className="mgr-card">
      {title && (
        <h3 className="mgr-card-title">
          {icon && <span>{icon}</span>}
          {title}
        </h3>
      )}
      {children}
    </div>
  );
}

function StatCard({ label, value, color }) {
  return (
    <div className="mgr-stat" style={{ borderTopColor: color }}>
      <div className="mgr-stat-val" style={{ color }}>{value}</div>
      <div className="mgr-stat-lbl">{label}</div>
    </div>
  );
}

/* ── Main Component ── */
export default function ManagerDashboard() {
  const navigate = useNavigate();
  const [section, setSection] = useState('dashboard');
  const [customers, setCustomers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [teams, setTeams] = useState([]);
  const [stats, setStats] = useState({});
  const [toast, setToast] = useState(null);
  const [clearConfirm, setClearConfirm] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [assignedTasks, setAssignedTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [mgrUploadStatus, setMgrUploadStatus] = useState('');
  const [mgrAutoStatus, setMgrAutoStatus] = useState('');
  const [mgrManualStatus, setMgrManualStatus] = useState('');
  const [parsedMgrCustomers, setParsedMgrCustomers] = useState([]);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const refreshData = async () => {
    try {
      const res = await api.getMgrDashboard();
      setEmployees(res.employees || []);
      setTeams(res.teams || []);
      setStats(res.stats || {});
      setCustomers(res.customers || []);
    } catch (err) {
      console.error('Failed to fetch manager data:', err);
    }
  };

  const fetchAssignedTasks = async () => {
    setTasksLoading(true);
    try {
      const res = await api.getMgrAssignedTasks(user.id);
      setAssignedTasks(res.tasks || []);
    } catch (err) {
      console.error('Failed to fetch assigned tasks:', err);
    } finally {
      setTasksLoading(false);
    }
  };

  useEffect(() => { refreshData(); fetchAssignedTasks(); }, []);

  /* ── Handlers ── */
  const handleAddEmployee = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.createEmployee({
        name: fd.get('name'), phone: fd.get('phone'),
        username: fd.get('username'), password: fd.get('password'),
        team_id: null
      });
      e.target.reset();
      showToast(`✅ Employee "${fd.get('name')}" added!`);
      refreshData();
    } catch { showToast('❌ Failed to add employee', 'error'); }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.addCustomer({
        name: fd.get('cust_name'), phone: fd.get('cust_phone'), email: fd.get('cust_email')
      });
      e.target.reset();
      showToast(`✅ Customer "${fd.get('cust_name')}" added!`);
      refreshData();
    } catch { showToast('❌ Failed to add customer', 'error'); }
  };

  // Parse CSV helper
  const parseMgrCSV = (text) => {
    const lines = text.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    return lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const obj = {};
      headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
      return { name: obj['name'] || obj['customer name'] || vals[0], phone: obj['phone'] || vals[1], email: obj['email'] || vals[2] };
    }).filter(c => c.name);
  };

  const handleMgrFileChange = (e) => {
    const file = e.target.files[0];
    setUploadFile(file);
    setMgrUploadStatus(''); setMgrAutoStatus(''); setMgrManualStatus('');
    setParsedMgrCustomers([]);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const parsed = parseMgrCSV(ev.target.result);
      setParsedMgrCustomers(parsed);
      setMgrUploadStatus(parsed.length > 0
        ? `✅ ${parsed.length} customers parsed from "${file.name}"`
        : '❌ No valid rows found.');
    };
    reader.readAsText(file);
  };

  const handleAutoAssignMgr = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const teamId = fd.get('auto_team_id');
    if (parsedMgrCustomers.length === 0) return setMgrAutoStatus('⚠️ Upload a CSV file first (Step 1).');
    if (!teamId) return setMgrAutoStatus('⚠️ Select a team.');
    setMgrAutoStatus('⏳ Auto-assigning...');
    try {
      const res = await api.uploadAndAssign({ manager_id: user.id, customers: parsedMgrCustomers });
      if (res.status === 'success') {
        setMgrAutoStatus(`✅ ${res.message}`);
        setUploadFile(null); setParsedMgrCustomers([]);
        refreshData();
      } else { setMgrAutoStatus(`❌ ${res.message}`); }
    } catch { setMgrAutoStatus('❌ Auto-assign failed.'); }
  };

  const handleManualAssignMgr = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const empId = fd.get('manual_emp_id');
    if (parsedMgrCustomers.length === 0) return setMgrManualStatus('⚠️ Upload a CSV file first (Step 1).');
    if (!empId) return setMgrManualStatus('⚠️ Select an employee.');
    setMgrManualStatus('⏳ Assigning...');
    try {
      const res = await api.manualAssign({ employee_id: empId, customers: parsedMgrCustomers });
      if (res.status === 'success') {
        setMgrManualStatus(`✅ ${res.message}`);
        setUploadFile(null); setParsedMgrCustomers([]);
        refreshData();
      } else { setMgrManualStatus(`❌ ${res.message}`); }
    } catch { setMgrManualStatus('❌ Manual assign failed.'); }
  };

  const handleUploadExcel = (e) => {
    e.preventDefault();
    if (!uploadFile) return showToast('⚠️ Please select a file', 'warn');
    showToast(`📂 "${uploadFile.name}" uploaded & assigned!`);
    setUploadFile(null);
    e.target.reset();
  };

  const handleCreateTeam = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.addTeam({ name: fd.get('team_name'), manager_id: user.id });
      e.target.reset();
      showToast(`✅ Team "${fd.get('team_name')}" created!`);
      refreshData();
    } catch { showToast('❌ Failed to create team', 'error'); }
  };

  const handleAssignMember = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.assignTeamMember({ team_id: fd.get('team_id'), employee_id: fd.get('employee_id') });
      e.target.reset();
      showToast('✅ Employee assigned to team!');
      refreshData();
    } catch { showToast('❌ Failed to assign employee', 'error'); }
  };

  const handleReassign = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    try {
      await api.reassignCustomer({ customer_id: fd.get('customer_id'), team_id: fd.get('team_id') });
      e.target.reset();
      showToast('🔄 Customer reassigned successfully!');
      refreshData();
    } catch { showToast('❌ Failed to reassign customer', 'error'); }
  };

  const handleClearHistory = async () => {
    try {
      await api.clearHistory();
      showToast('🧹 Call history cleared!');
      setClearConfirm(false);
    } catch { showToast('❌ Failed to clear history', 'error'); }
  };

  /* ── Render Helpers ── */
  const renderCustomerTable = (list, title) => (
    <Card title={title}>
      <div className="data-grid-wrap">
        <table className="data-grid">
          <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Email</th><th>Status</th></tr></thead>
          <tbody>
            {list.map((c, i) => {
              const sc = STATUS_COLOR[c.status] || STATUS_COLOR.Pending;
              return (
                <tr key={c.id || i}>
                  <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.phone}</td>
                  <td style={{ color: 'var(--text-muted)' }}>{c.email}</td>
                  <td>
                    <span className="mgr-badge" style={{ background: sc.bg, color: sc.color }}>
                      <span className="mgr-dot" style={{ background: sc.dot }} />
                      {c.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30 }}>No records found</td></tr>}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const renderDashboard = () => (
    <div className="mgr-content-inner">
      <header className="mgr-section-hdr">
        <h1>Manager Workspace</h1>
        <p>Operational Dashboard & Team Performance Controls</p>
      </header>

      <div className="mgr-stats-row">
        <StatCard label="Total Customers" value={customers.length} color="var(--primary-light)" />
        <StatCard label="Employees" value={employees.length} color="var(--success)" />
        <StatCard label="Teams" value={teams.length} color="var(--info)" />
        <StatCard label="Assigned Tasks" value={assignedTasks.length} color="var(--warning)" />
      </div>

      <div className="mgr-two-col">
        <Card title="Add Employee" icon="➕">
          <form onSubmit={handleAddEmployee} className="mgr-form">
            <input className="mgr-input" name="name" placeholder="Full Name" required />
            <input className="mgr-input" name="phone" placeholder="Phone Number" required />
            <input className="mgr-input" name="username" placeholder="Login Username" required />
            <input className="mgr-input" name="password" type="password" placeholder="Password" required />
            <button className="btn-primary" style={{ width: '100%' }}>Add Employee</button>
          </form>
        </Card>
        <Card title="Add Customer" icon="➕">
          <form onSubmit={handleAddCustomer} className="mgr-form">
            <input className="mgr-input" name="cust_name" placeholder="Customer Name" required />
            <input className="mgr-input" name="cust_phone" placeholder="Phone Number" required />
            <input className="mgr-input" name="cust_email" type="email" placeholder="Email" required />
            <button className="btn-primary" style={{ width: '100%', background: 'var(--success)' }}>Add Customer</button>
          </form>
        </Card>
      </div>

      {/* Distribution Pipeline section */}
      <div className="mgr-pipeline-section">
        <h3 className="mgr-pipeline-title">📤 Distribution Pipeline</h3>
        <div className="mgr-pipeline-grid">

          {/* Step 1: Upload CSV */}
          <div className="mgr-assignment-step">
            <div className="step-hdr">
              <div className="step-icon">📤</div>
              <div className="step-title">Step 1 — Ingestion</div>
            </div>
            <label className={`file-drop-area ${uploadFile ? 'ready' : ''}`}>
              <input type="file" accept=".csv,.xlsx,.xls" style={{ display: 'none' }} onChange={handleMgrFileChange} />
              {uploadFile ? <span>📄 <strong>{uploadFile.name}</strong></span> : '📁 Select Customer File'}
            </label>
            {mgrUploadStatus && (
              <div className={`mgr-status-msg ${mgrUploadStatus.startsWith('✅') ? 'mgr-status-success' : 'mgr-status-danger'}`}>
                {mgrUploadStatus}
              </div>
            )}
          </div>

          {/* Step 2: Auto Assign */}
          <div className="mgr-assignment-step">
            <div className="step-hdr">
              <div className="step-icon">🤖</div>
              <div className="step-title">Step 2 — Smart Split</div>
            </div>
            <form onSubmit={handleAutoAssignMgr} className="mgr-step-form">
              <select className="mgr-select" name="auto_team_id" required>
                <option value="">-- Select Team --</option>
                {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {mgrAutoStatus && (
                <div className={`mgr-status-msg ${mgrAutoStatus.startsWith('✅') ? 'mgr-status-success' : 'mgr-status-danger'}`}>
                  {mgrAutoStatus}
                </div>
              )}
              <button className="btn-primary" style={{ width: '100%' }}>Auto Assign to Team</button>
            </form>
          </div>

          {/* Step 3: Manual Assign */}
          <div className="mgr-assignment-step">
            <div className="step-hdr">
              <div className="step-icon">👤</div>
              <div className="step-title">Step 3 — Direct Assign</div>
            </div>
            <form onSubmit={handleManualAssignMgr} className="mgr-step-form">
              <select className="mgr-select" name="manual_emp_id" required>
                <option value="">-- Select Employee --</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
              {mgrManualStatus && (
                <div className={`mgr-status-msg ${mgrManualStatus.startsWith('✅') ? 'mgr-status-success' : 'mgr-status-danger'}`}>
                  {mgrManualStatus}
                </div>
              )}
              <button className="btn-primary" style={{ width: '100%' }}>Manually Assign</button>
            </form>
          </div>

        </div>
      </div>

      {renderCustomerTable(customers, 'All Customers')}
    </div>
  );

  const renderEmployees = () => (
    <div className="mgr-content-inner">
      <SectionHeader title="Employee Management" subtitle="Manage and monitor your team members" />
      <div className="mgr-two-col">
        <Card title="Add Employee" icon="➕">
          <form onSubmit={handleAddEmployee} className="mgr-form">
            <input className="mgr-input" name="name" placeholder="Full Name" required />
            <input className="mgr-input" name="phone" placeholder="Phone Number" required />
            <input className="mgr-input" name="username" placeholder="Login Username" required />
            <input className="mgr-input" name="password" type="password" placeholder="Password" required />
            <button className="btn-primary" style={{ width: '100%' }}>Add Employee</button>
          </form>
        </Card>
        <Card title="Employee List" icon="👥">
          <div className="data-grid-wrap">
            <table className="data-grid">
              <thead><tr><th>#</th><th>Name</th><th>Phone</th><th>Username</th><th>Team</th></tr></thead>
              <tbody>
                {employees.map((e, i) => (
                  <tr key={e.id || i}>
                    <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                    <td><strong>{e.name}</strong></td>
                    <td>{e.phone}</td>
                    <td><code>{e.username}</code></td>
                    <td>
                      {e.team_name
                        ? <span className="mgr-badge" style={{ background: 'var(--primary-bg)', color: 'var(--primary-light)' }}>🏢 {e.team_name}</span>
                        : <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>}
                    </td>
                  </tr>
                ))}
                {employees.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 20 }}>No employees found</td></tr>}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderAssignedTasks = () => (
    <div className="mgr-content-inner">
      <SectionHeader
        title="Tasks Assigned by CEO"
        subtitle="Review and manage customers assigned to your team from corporate leadership"
      />
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'flex-end' }}>
        <button className="btn-primary" style={{ width: 'auto', padding: '8px 18px' }} onClick={fetchAssignedTasks}>
          🔄 Refresh
        </button>
      </div>
      {tasksLoading ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>⏳ Loading tasks...</div>
      ) : (
        <Card>
          <div className="data-grid-wrap">
            <table className="data-grid">
              <thead>
                <tr>
                  <th>#</th><th>Customer Name</th><th>Phone</th><th>Email</th>
                  <th>Assigned To</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {assignedTasks.map((t, i) => {
                  const sc = STATUS_COLOR[t.status] || STATUS_COLOR.Pending;
                  return (
                    <tr key={t.id || i}>
                      <td style={{ color: 'var(--text-muted)' }}>{i + 1}</td>
                      <td><strong>{t.name}</strong></td>
                      <td>{t.phone}</td>
                      <td style={{ color: 'var(--text-muted)' }}>{t.email}</td>
                      <td>
                        <span className="mgr-badge" style={{ background: 'var(--primary-bg)', color: 'var(--primary-light)' }}>
                          🧑‍💼 {t.employee || 'Unassigned'}
                        </span>
                      </td>
                      <td>
                        <span className="mgr-badge" style={{ background: sc.bg, color: sc.color }}>
                          <span className="mgr-dot" style={{ background: sc.dot }} />
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {assignedTasks.length === 0 && (
                  <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 30 }}>
                    📮 No tasks assigned yet. Ask CEO to upload a CSV and assign to your team.
                  </td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 15, color: 'var(--text-muted)', fontSize: 13 }}>
            Total: <strong>{assignedTasks.length}</strong> records assigned to your team
          </div>
        </Card>
      )}
    </div>
  );

  const renderCustomers = () => (
    <div className="mgr-content-inner">
      <SectionHeader title="Customer Repository" subtitle="Centralized view of all customer data" />
      {renderCustomerTable(customers, 'All Customers')}
    </div>
  );

  const renderTeams = () => (
    <div className="mgr-content-inner">
      <SectionHeader title="Team Management" subtitle="Create teams and assign employees" />
      <div className="mgr-two-col">
        <Card title="Create Team" icon="🏢">
          <form onSubmit={handleCreateTeam} className="mgr-form">
            <input className="mgr-input" name="team_name" placeholder="Team Name" required />
            <button className="mgr-btn mgr-btn-purple">+ Create Team</button>
          </form>
          <div className="mgr-divider" />
          <div className="mgr-team-list">
            {teams.map(t => (
              <div key={t.id} className="mgr-team-chip">🏢 {t.name}</div>
            ))}
          </div>
        </Card>
        <Card title="Assign Employee to Team" icon="👤">
          <form onSubmit={handleAssignMember} className="mgr-form">
            <select className="mgr-select" name="team_id" required>
              <option value="">-- Select Team --</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select className="mgr-select" name="employee_id" required>
              <option value="">-- Select Employee --</option>
              {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <button className="mgr-btn mgr-btn-green">Assign Employee</button>
          </form>
        </Card>
      </div>
    </div>
  );

  const renderReassign = () => (
    <div className="mgr-content-inner">
      <SectionHeader title="Service Orchestration" subtitle="Fluidly reallocate resources and manage data integrity" />
      <div className="mgr-two-col">
        <Card title="Transfer Customer" icon="🔄">
          <form onSubmit={handleReassign} className="mgr-form">
            <select className="mgr-select" name="customer_id" required>
              <option value="">-- Select Customer --</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select className="mgr-select" name="team_id" required>
              <option value="">-- Select New Team --</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button className="mgr-btn mgr-btn-purple">🔁 Reassign customer</button>
          </form>
        </Card>

        <Card title="Clear Call History">
          <div className="mgr-warn-box">
            <div className="mgr-warn-title">⚠️ Danger Zone</div>
            <p className="mgr-warn-text">This will permanently delete all call history records. This action cannot be undone.</p>
          </div>
          {!clearConfirm
            ? <button className="mgr-btn mgr-btn-red" style={{ marginTop: '16px' }} onClick={() => setClearConfirm(true)}>❌ Clear All Call History</button>
            : <div className="mgr-confirm-box">
              <p>Are you absolutely sure?</p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
                <button className="mgr-btn mgr-btn-red" onClick={handleClearHistory}>Yes, Clear All</button>
                <button className="mgr-btn mgr-btn-ghost" onClick={() => setClearConfirm(false)}>Cancel</button>
              </div>
            </div>
          }
        </Card>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (section) {
      case 'dashboard': return renderDashboard();
      case 'assigned-tasks': return renderAssignedTasks();
      case 'employees': return renderEmployees();
      case 'customers': return renderCustomers();
      case 'teams': return renderTeams();
      case 'completed': {
        const completedCount = customers.filter(c => c.status === 'Willing').length;
        return (
          <div className="mgr-content-inner">
            <SectionHeader
              title="Completed Interactions"
              subtitle={`Total of ${completedCount} successfully completed records`}
            />
            {renderCustomerTable(customers.filter(c => c.status === 'Willing'), 'Success List')}
          </div>
        );
      }
      case 'pending': {
        const pendingCount = customers.filter(c => c.status === 'Pending').length;
        return (
          <div className="mgr-content-inner">
            <SectionHeader
              title="Pending Queue"
              subtitle={`Currently tracking ${pendingCount} pending interactions`}
            />
            {renderCustomerTable(customers.filter(c => c.status === 'Pending'), 'Pending List')}
          </div>
        );
      }
      case 'reassign': return renderReassign();
      default: return null;
    }
  };

  return (
    <div className="mgr-root">
      {toast && <Toast msg={toast.msg} type={toast.type || 'success'} onDone={() => setToast(null)} />}

      {/* ── Sidebar ── */}
      <aside className="mgr-sidebar">
        <div className="mgr-sidebar-brand">
          <span className="mgr-brand-icon">💼</span>
          <div>
            <div className="mgr-brand-title">Manager CRM</div>
            <div className="mgr-brand-sub">Enterprise Portal</div>
          </div>
        </div>

        <nav className="mgr-nav">
          {NAV.map(n => (
            <button
              key={n.key}
              className={`nav-link${section === n.key ? ' active' : ''}`}
              onClick={() => setSection(n.key)}
            >
              <span className="mgr-nav-icon">{n.icon}</span>
              {n.label}
              {(n.key === 'assigned-tasks' || n.key === 'completed' || n.key === 'pending') && (
                <span className="mgr-nav-badge">
                  {n.key === 'assigned-tasks' ? assignedTasks.length :
                    n.key === 'completed' ? customers.filter(c => c.status === 'Willing').length :
                      customers.filter(c => c.status === 'Pending').length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="mgr-sidebar-footer">
          <button className="nav-link mgr-logout-btn" onClick={() => navigate('/login')}>
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* ── Main ── */}
      <main className="mgr-main">
        {renderContent()}
      </main>
    </div>
  );
}
