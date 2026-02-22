import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './Login.css';
import api from '../services/api';

const ROLE_META = {
    Employee: { icon: '👤', color: '#3b82f6', light: '#eff6ff', route: '/employee' },
    Manager: { icon: '📊', color: '#10b981', light: '#f0fdf4', route: '/manager' },
    CEO: { icon: '🏆', color: '#8b5cf6', light: '#faf5ff', route: '/ceo' },
};

export default function Login() {
    const navigate = useNavigate();
    const [role, setRole] = useState('Employee');
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPass, setShowPass] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [shake, setShake] = useState(false);

    const meta = ROLE_META[role];

    const handleRoleClick = (r) => {
        setRole(r);
        setError('');
        // Demo auto-fill
        if (r === 'CEO') { setUsername('admin_ceo'); setPassword('ceo123'); }
        if (r === 'Manager') { setUsername('alex_mgr'); setPassword('mgr123'); }
        if (r === 'Employee') { setUsername('gokull_emp'); setPassword('emp123'); }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await api.login({ username, password, role });
            if (res.status === 'success') {
                localStorage.setItem('user', JSON.stringify(res.user));
                navigate(ROLE_META[res.user.role].route);
            } else {
                setError(res.message || 'Invalid credentials. Please try again.');
                setShake(true);
                setTimeout(() => setShake(false), 500);
            }
        } catch (err) {
            setError('Server error. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="lp-root">
            <div className="lp-left" style={{ '--accent': meta.color }}>
                <div className="lp-left-blur lp-blur1" />
                <div className="lp-left-blur lp-blur2" />
                <div className="lp-left-blur lp-blur3" />

                <button className="lp-back" onClick={() => navigate('/')}>← Back</button>

                <div className="lp-brand">
                    <div className="lp-logo">📞</div>
                    <h1>CMS Portal</h1>
                    <p>Your all-in-one Call Management System</p>
                </div>

                <div className="lp-info-cards">
                    {[
                        { icon: '📞', label: 'Calls Tracked', val: '1,200+' },
                        { icon: '👥', label: 'Teams Active', val: '45+' },
                        { icon: '📈', label: 'Success Rate', val: '98%' },
                    ].map((c, i) => (
                        <div className="lp-info-card" key={i}>
                            <span className="lp-info-icon">{c.icon}</span>
                            <div>
                                <div className="lp-info-val">{c.val}</div>
                                <div className="lp-info-lbl">{c.label}</div>
                            </div>
                        </div>
                    ))}
                </div>

                <p className="lp-tagline">"Empowering teams to connect better, every day."</p>
            </div>

            <div className="lp-right">
                <div className={`lp-card ${shake ? 'lp-shake' : ''}`}>
                    <div className="lp-role-header">
                        <div>
                            <h2 className="lp-title">Portal Access</h2>
                            <p className="lp-subtitle">Please authenticate to continue as <strong>{role}</strong></p>
                        </div>
                    </div>

                    <div className="lp-role-tabs">
                        {Object.entries(ROLE_META).map(([r, m]) => (
                            <button
                                key={r}
                                type="button"
                                className={`lp-role-tab ${role === r ? 'lp-tab-active' : ''}`}
                                onClick={() => handleRoleClick(r)}
                            >
                                {r}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleLogin} className="lp-form">
                        <div className="lp-field">
                            <label>Professional ID</label>
                            <div className="lp-input-wrap">
                                <span className="lp-input-icon">👤</span>
                                <input
                                    type="text"
                                    placeholder="Enter username"
                                    value={username}
                                    onChange={e => setUsername(e.target.value)}
                                    required
                                    autoComplete="username"
                                />
                            </div>
                        </div>

                        <div className="lp-field">
                            <label>Secure Password</label>
                            <div className="lp-input-wrap">
                                <span className="lp-input-icon">🔒</span>
                                <input
                                    type={showPass ? 'text' : 'password'}
                                    placeholder="Enter password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                    autoComplete="current-password"
                                />
                                <button type="button" className="lp-eye" onClick={() => setShowPass(!showPass)} style={{ right: 10, position: 'absolute', background: 'transparent', border: 'none', cursor: 'pointer', opacity: 0.5 }}>
                                    {showPass ? '🙈' : '👁️'}
                                </button>
                            </div>
                        </div>

                        {error && (
                            <div className="lp-error" style={{ background: 'var(--danger-bg)', color: 'var(--danger)', border: '1px solid var(--danger-border)', padding: '10px', borderRadius: 'var(--radius-md)', fontSize: '0.85rem' }}>
                                <span>⚠️</span> {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="lp-submit"
                            disabled={loading}
                        >
                            {loading ? <span className="lp-spinner" /> : `Sign In as ${role}`}
                        </button>
                    </form>

                    <div style={{ marginTop: '2rem', textAlign: 'center' }}>
                        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Protected by Enterprise Security Group. &copy; 2024 CMS Corp.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
