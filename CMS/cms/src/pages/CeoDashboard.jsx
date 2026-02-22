import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Chart from 'chart.js/auto';
import './CeoDashboard.css';
import api from '../services/api';

function CeoDashboard() {
    const pieChartRef = useRef(null);
    const barChartRef = useRef(null);
    const pieChartInstance = useRef(null);
    const barChartInstance = useRef(null);
    const [selectedStatus, setSelectedStatus] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [uploadFile, setUploadFile] = useState(null);

    const [dashboardData, setDashboardData] = useState({
        summary: { total: 0, willing: 0, not_willing: 0, pending: 0 },
        teams: [],
        customers: [],
        managers: [],
        employees: [],
        history: []
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const res = await api.getCeoDashboard();
                setDashboardData(res);
            } catch (err) {
                console.error("Failed to fetch dashboard data:", err);
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => {
            if (pieChartRef.current && dashboardData.summary.total > 0) {
                if (pieChartInstance.current) pieChartInstance.current.destroy();
                pieChartInstance.current = new Chart(pieChartRef.current, {
                    type: 'pie',
                    data: {
                        labels: ['Willing', 'Not Willing', 'Pending'],
                        datasets: [{
                            data: [
                                dashboardData.summary.willing,
                                dashboardData.summary.not_willing,
                                dashboardData.summary.pending
                            ],
                            backgroundColor: ['#16a34a', '#dc2626', '#2563eb']
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { position: 'bottom' } }
                    }
                });
            }

            if (barChartRef.current && dashboardData.teams.length > 0) {
                if (barChartInstance.current) barChartInstance.current.destroy();
                barChartInstance.current = new Chart(barChartRef.current, {
                    type: 'bar',
                    data: {
                        labels: dashboardData.teams.map(t => t.name),
                        datasets: [{
                            label: 'Team Performance',
                            data: dashboardData.teams.map(t => t.performance),
                            backgroundColor: '#667eea'
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        scales: { y: { beginAtZero: true, max: 100 } }
                    }
                });
            }
        }, 100);

        return () => {
            clearTimeout(timer);
            if (pieChartInstance.current) pieChartInstance.current.destroy();
            if (barChartInstance.current) barChartInstance.current.destroy();
        };
    }, [dashboardData]);

    const getStatusClass = (status) => {
        if (status === 'Willing') return 'status-badge status-willing';
        if (status === 'Not Willing') return 'status-badge status-not-willing';
        return 'status-badge status-pending';
    };

    const handleCardClick = (status) => {
        setSelectedStatus(status);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedStatus(null);
        setSearchTerm('');
    };

    const downloadCSV = () => {
        const headers = ["ID", "Name", "Phone", "Email", "Status", "Employee"];
        const rows = dashboardData.customers.map(c => [c.id, c.name, c.phone, c.email, c.status, c.employee]);
        const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", "customer_report.csv");
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredCustomers = dashboardData.customers.filter(c => {
        const matchesStatus = selectedStatus ? c.status === selectedStatus : true;
        const matchesSearch = c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (c.email || '').toLowerCase().includes(searchTerm.toLowerCase());
        return matchesStatus && matchesSearch;
    });

    const [uploadStatus, setUploadStatus] = useState('');
    const [assignStatus, setAssignStatus] = useState('');
    const [autoAssignStatus, setAutoAssignStatus] = useState('');
    const [parsedCustomers, setParsedCustomers] = useState([]);

    const parseCSV = (text) => {
        const lines = text.trim().split('\n');
        const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
        return lines.slice(1).map(line => {
            const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
            const obj = {};
            headers.forEach((h, i) => { obj[h] = vals[i] || ''; });
            return { name: obj['name'] || obj['customer name'] || obj['company'] || vals[1], phone: obj['phone'] || vals[2], email: obj['email'] || vals[3] };
        }).filter(c => c.name);
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        setUploadFile(file);
        setUploadStatus('');
        setAssignStatus('');
        setAutoAssignStatus('');
        setParsedCustomers([]);
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            const parsed = parseCSV(ev.target.result);
            setParsedCustomers(parsed);
            setUploadStatus(parsed.length > 0
                ? `✅ ${parsed.length} customers parsed from "${file.name}"`
                : '❌ No valid rows found in file.');
        };
        reader.readAsText(file);
    };

    /** Step 2 — Assign to Manager (no employee distribution) */
    const handleAssignToManager = async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const managerId = fd.get('manager_id_assign');
        const manager = dashboardData.managers.find(m => m.id === parseInt(managerId));
        if (parsedCustomers.length === 0) return setAssignStatus('⚠️ Upload a CSV first (Step 1).');
        if (!managerId) return setAssignStatus('⚠️ Please select a manager.');
        setAssignStatus('⏳ Assigning...');
        try {
            const res = await api.assignToManager({ manager_id: managerId, customers: parsedCustomers });
            if (res.status === 'success') {
                setAssignStatus(`✅ ${res.message}`);
                const updated = await api.getCeoDashboard();
                setDashboardData(updated);
            } else {
                setAssignStatus(`❌ ${res.message}`);
            }
        } catch (err) {
            setAssignStatus('❌ Failed. Check console.');
            console.error(err);
        }
    };

    /** Step 3 — Global Auto Assign to Employees (round-robin) */
    const handleAutoAssign = async (e) => {
        e.preventDefault();
        if (parsedCustomers.length === 0) return setAutoAssignStatus('⚠️ Upload a CSV first (Step 1).');
        setAutoAssignStatus('⏳ Distributing customers...');
        try {
            const res = await api.globalAutoAssign({ customers: parsedCustomers });
            if (res.status === 'success') {
                setAutoAssignStatus(`✅ ${res.message}`);
                setUploadFile(null); setParsedCustomers([]);
                const updated = await api.getCeoDashboard();
                setDashboardData(updated);
            } else {
                setAutoAssignStatus(`❌ ${res.message}`);
            }
        } catch (err) {
            setAutoAssignStatus('❌ Failed. Check console.');
            console.error(err);
        }
    };

    return (
        <div className="ceo-crm-container">
            {/* SIDEBAR */}
            <aside className="ceo-sidebar">
                <div className="ceo-sidebar-brand" style={{ padding: '2rem 1.5rem', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontSize: '1.5rem' }}>🎯</span>
                    <div style={{ fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.5px' }}>CEO CRM</div>
                </div>

                <nav className="ceo-nav" style={{ flex: 1, padding: '0 0.75rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <a href="#dashboard" className="nav-link active">📊 Dashboard</a>
                    <a href="#teams" className="nav-link">👥 Teams</a>
                    <a href="#history" className="nav-link">📞 Call History</a>
                </nav>

                <div className="ceo-sidebar-footer" style={{ padding: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                    <button className="ceo-download-btn" style={{ width: '100%', marginBottom: '1rem' }} onClick={downloadCSV}>📥 Download CSV</button>
                    <Link to="/" className="nav-link" style={{ color: 'var(--danger-light)' }}>🏠 Back to Home</Link>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <div className="ceo-main-content">
                {/* HEADER */}
                <header className="ceo-top-header" id="dashboard" style={{
                    background: 'rgba(30, 41, 59, 0.4)',
                    borderBottom: '1px solid var(--border)',
                    padding: '2rem',
                    marginBottom: '2.5rem',
                    borderRadius: 'var(--radius-lg)'
                }}>
                    <h1 style={{ fontWeight: 800, fontSize: '2rem', marginBottom: '0.5rem' }}>CEO Dashboard</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '1rem' }}>Enterprise Intelligence & Global Assignment Control</p>
                </header>

                {/* SUMMARY CARDS */}
                <div className="ceo-summary-grid">
                    <div className="ceo-summary-card blue clickable" onClick={() => handleCardClick(null)}>
                        <h3>Total Customers</h3>
                        <p>{dashboardData.summary.total}</p>
                    </div>
                    <div className="ceo-summary-card green clickable" onClick={() => handleCardClick('Willing')}>
                        <h3>Willing</h3>
                        <p>{dashboardData.summary.willing}</p>
                    </div>
                    <div className="ceo-summary-card red clickable" onClick={() => handleCardClick('Not Willing')}>
                        <h3>Not Willing</h3>
                        <p>{dashboardData.summary.not_willing}</p>
                    </div>
                    <div className="ceo-summary-card yellow clickable" onClick={() => handleCardClick('Pending')}>
                        <h3>Pending</h3>
                        <p>{dashboardData.summary.pending}</p>
                    </div>
                </div>

                {/* CHARTS */}
                <div className="ceo-charts-row">
                    <div className="ceo-box half">
                        <h2>📌 Customer Status Chart</h2>
                        <div className="ceo-chart-box">
                            <canvas ref={pieChartRef}></canvas>
                        </div>
                    </div>
                    <div className="ceo-box half">
                        <h2>📊 Team Performance Chart</h2>
                        <div className="ceo-chart-box">
                            <canvas ref={barChartRef}></canvas>
                        </div>
                    </div>
                </div>

                {/* TEAM LIST */}
                <div className="ceo-box" id="teams">
                    <h2>👥 Teams & Members List</h2>
                    <table className="ceo-table">
                        <thead>
                            <tr>
                                <th>Team Name</th>
                                <th>Manager</th>
                                <th>Team Members</th>
                            </tr>
                        </thead>
                        <tbody>
                            {dashboardData.teams.map(team => (
                                <tr key={team.id}>
                                    <td><b>{team.name}</b></td>
                                    <td>{team.manager}</td>
                                    <td>
                                        {dashboardData.employees
                                            .filter(emp => emp[5] === team.id)
                                            .map((emp, idx) => (
                                                <div key={idx}>👤 {emp[1]}</div>
                                            ))}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* MANAGER PERFORMANCE */}
                <div className="ceo-box">
                    <h2>📊 Manager Conversion Rate</h2>
                    <div className="data-grid-wrap">
                        <table className="data-grid">
                            <thead>
                                <tr>
                                    <th>Manager</th>
                                    <th>Team</th>
                                    <th>Conv.</th>
                                    <th>Performance</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dashboardData.managers.map(mgr => (
                                    <tr key={mgr.id}>
                                        <td><strong>{mgr.name}</strong></td>
                                        <td>{mgr.team}</td>
                                        <td>{mgr.conversion}</td>
                                        <td>
                                            <div className="ceo-perf-bar-bg">
                                                <div className="ceo-perf-bar-fill" style={{ width: `${mgr.performance}%` }}></div>
                                            </div>
                                            <span className="ceo-perf-text">{mgr.performance}%</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* UPLOAD + ASSIGN + AUTO ASSIGN — PROFESSIONAL PIPELINE */}
                <div className="ceo-box">
                    <h2>📂 Assign Work Control</h2>
                    <div className="ceo-assignment-grid">

                        {/* ── Step 1: Upload CSV ── */}
                        <div className="step-card">
                            <div className="step-header">
                                <div className="step-icon">📤</div>
                                <div className="step-title">
                                    <h4>Step 1 — Data Ingestion</h4>
                                    <span>Select & parse customer file</span>
                                </div>
                            </div>
                            <label className={`file-drop-area ${uploadFile ? 'ready' : ''}`}>
                                <input type="file" accept=".csv" style={{ display: 'none' }} onChange={handleFileChange} />
                                {uploadFile ? <span>📄 <strong>{uploadFile.name}</strong></span> : '📁 Click to upload CSV file'}
                            </label>
                            {uploadStatus && (
                                <div style={{
                                    padding: '7px 10px', borderRadius: 7, fontSize: 12, fontWeight: 600, textAlign: 'center',
                                    background: uploadStatus.startsWith('✅') ? 'var(--success-bg)' : 'var(--danger-bg)',
                                    color: uploadStatus.startsWith('✅') ? 'var(--success)' : 'var(--danger)',
                                    border: `1px solid ${uploadStatus.startsWith('✅') ? 'var(--success-border)' : 'var(--danger-border)'}`
                                }}>{uploadStatus}</div>
                            )}
                        </div>

                        {/* ── Step 2: Assign to Manager ── */}
                        <div className="step-card">
                            <div className="step-header">
                                <div className="step-icon">👤</div>
                                <div className="step-title">
                                    <h4>Step 2 — Manager Direct</h4>
                                    <span>Save customers under a specific team</span>
                                </div>
                            </div>
                            <form onSubmit={handleAssignToManager}>
                                <div className="ceo-form-group" style={{ marginBottom: '1rem' }}>
                                    <select className="ceo-select" name="manager_id_assign" required>
                                        <option value="">-- Select Manager --</option>
                                        {dashboardData.managers.map(m => <option key={m.id} value={m.id}>{m.name} ({m.team})</option>)}
                                    </select>
                                </div>
                                {assignStatus && (
                                    <div style={{
                                        padding: '7px 10px', borderRadius: 7, fontSize: 12, fontWeight: 600, marginBottom: 8, textAlign: 'center',
                                        background: assignStatus.startsWith('✅') ? 'var(--success-bg)' : 'var(--danger-bg)',
                                        color: assignStatus.startsWith('✅') ? 'var(--success)' : 'var(--danger)',
                                        border: `1px solid ${assignStatus.startsWith('✅') ? 'var(--success-border)' : 'var(--danger-border)'}`
                                    }}>{assignStatus}</div>
                                )}
                                <button className="btn-primary" style={{ width: '100%' }}>
                                    👤 Assign to Manager
                                </button>
                            </form>
                        </div>

                        {/* ── Step 3: Global Auto Assign ── */}
                        <div className="step-card">
                            <div className="step-header">
                                <div className="step-icon">🤖</div>
                                <div className="step-title">
                                    <h4>Step 3 — Smart Assign</h4>
                                    <span>Equally distribute across all teams</span>
                                </div>
                            </div>
                            <form onSubmit={handleAutoAssign}>
                                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                                    Round-robin distribution among all active managers and their employees.
                                </p>
                                {autoAssignStatus && (
                                    <div style={{
                                        padding: '7px 10px', borderRadius: 7, fontSize: 12, fontWeight: 600, marginBottom: 8, textAlign: 'center',
                                        background: autoAssignStatus.startsWith('✅') ? 'var(--success-bg)' : 'var(--danger-bg)',
                                        color: autoAssignStatus.startsWith('✅') ? 'var(--success)' : 'var(--danger)',
                                        border: `1px solid ${autoAssignStatus.startsWith('✅') ? 'var(--success-border)' : 'var(--danger-border)'}`
                                    }}>{autoAssignStatus}</div>
                                )}
                                <button className="btn-primary" style={{ width: '100%' }} disabled={parsedCustomers.length === 0}>
                                    🤖 Auto Assign to Everyone
                                </button>
                            </form>
                        </div>

                    </div>
                </div>

                {/* CALL HISTORY */}
                <div className="ceo-box" id="history">
                    <h2>📞 Call History Report</h2>
                    <div className="data-grid-wrap">
                        <table className="data-grid">
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Employee</th>
                                    <th>Customer</th>
                                    <th>Status</th>
                                    <th>Notes</th>
                                    <th>Call Time</th>
                                </tr>
                            </thead>
                            <tbody>
                                {dashboardData.history.map((h, index) => (
                                    <tr key={index}>
                                        <td>{h[0]}</td>
                                        <td>{h[1]}</td>
                                        <td>{h[2]}</td>
                                        <td><span className={getStatusClass(h[3])}>{h[3]}</span></td>
                                        <td style={{ maxWidth: '250px' }}>{h[5]}</td>
                                        <td>{h[4]}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* CUSTOMER MODAL */}
            {isModalOpen && (
                <div className="ceo-modal-overlay" onClick={closeModal}>
                    <div className="ceo-modal-content" onClick={e => e.stopPropagation()}>
                        <div className="ceo-modal-header">
                            <h2>{selectedStatus ? `${selectedStatus} Customers` : 'Total Customers View'}</h2>
                            <button className="ceo-modal-close" onClick={closeModal}>&times;</button>
                        </div>
                        <div className="ceo-modal-toolbar-simple">
                            <input
                                className="ceo-search-input"
                                placeholder="Search customers..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                            <button className="ceo-btn-download" onClick={downloadCSV}>Download CSV</button>
                        </div>
                        <div className="ceo-modal-body">
                            <table className="ceo-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Phone</th>
                                        <th>Email</th>
                                        <th>Employee</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCustomers.map(customer => (
                                        <tr key={customer.id}>
                                            <td><b>{customer.name}</b></td>
                                            <td>{customer.phone}</td>
                                            <td>{customer.email}</td>
                                            <td>{customer.employee}</td>
                                            <td><span className={getStatusClass(customer.status)}>{customer.status}</span></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default CeoDashboard;
