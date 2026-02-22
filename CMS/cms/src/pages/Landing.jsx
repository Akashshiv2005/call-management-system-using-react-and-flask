import { useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import './Landing.css';

const features = [
    { icon: '📞', title: 'Smart Call Tracking', desc: 'Log every call with status, duration, and notes in real time.' },
    { icon: '📊', title: 'Live Analytics', desc: 'Managers and CEOs get instant charts and performance insights.' },
    { icon: '👥', title: 'Team Management', desc: 'Create teams, assign employees, and distribute customers effortlessly.' },
    { icon: '🔄', title: 'Customer Reassignment', desc: 'Seamlessly reassign customers between teams with one click.' },
    { icon: '📥', title: 'Excel Import', desc: 'Bulk-upload customer lists via Excel and auto-assign to teams.' },
    { icon: '🔒', title: 'Role-Based Access', desc: 'Employee, Manager, and CEO dashboards — each with the right access.' },
];

const stats = [
    { value: 1200, label: 'Calls Managed', suffix: '+' },
    { value: 98, label: 'Uptime', suffix: '%' },
    { value: 45, label: 'Teams Created', suffix: '+' },
    { value: 300, label: 'Customers', suffix: '+' },
];

function useCountUp(target, duration = 1800, start = false) {
    const [count, setCount] = useState(0);
    useEffect(() => {
        if (!start) return;
        let startTime = null;
        const step = (ts) => {
            if (!startTime) startTime = ts;
            const progress = Math.min((ts - startTime) / duration, 1);
            setCount(Math.floor(progress * target));
            if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }, [target, duration, start]);
    return count;
}

function StatCard({ value, label, suffix, animate }) {
    const count = useCountUp(value, 1600, animate);
    return (
        <div className="landing-stat-card">
            <div className="landing-stat-number">{animate ? count : 0}{suffix}</div>
            <div className="landing-stat-label">{label}</div>
        </div>
    );
}

function Landing() {
    const navigate = useNavigate();
    const statsRef = useRef(null);
    const [animateStats, setAnimateStats] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => { if (entry.isIntersecting) setAnimateStats(true); },
            { threshold: 0.3 }
        );
        if (statsRef.current) observer.observe(statsRef.current);
        return () => observer.disconnect();
    }, []);

    return (
        <div className="landing-root">
            {/* Navbar */}
            <nav className="landing-nav">
                <div className="landing-nav-brand">📞 CMS Portal</div>
                <button className="landing-nav-btn" onClick={() => navigate('/login')}>Login →</button>
            </nav>

            {/* Hero */}
            <section className="landing-hero">
                <div className="landing-hero-content">
                    <span className="landing-badge">Enterprise Release v2.4</span>
                    <h1 className="landing-hero-title">
                        Excellence in <br />
                        <span className="landing-gradient-text">Communication Management</span>
                    </h1>
                    <p className="landing-hero-sub">
                        Unified platform for enterprise teams to track, manage, and optimize every interaction.
                        Precision-engineered for Employees, Managers, and Corporate Leadership.
                    </p>
                    <div className="landing-hero-actions">
                        <button className="landing-cta-primary" onClick={() => navigate('/login')}>
                            Access Dashboard
                        </button>
                        <a className="landing-cta-secondary" href="#features">Explore Platform Features →</a>
                    </div>
                </div>
            </section>

            {/* Stats */}
            <section className="landing-stats-section" ref={statsRef}>
                {stats.map((s, i) => (
                    <StatCard key={i} {...s} animate={animateStats} />
                ))}
            </section>

            {/* Features */}
            <section className="landing-features" id="features">
                <h2 className="landing-section-title">Everything you need, built in</h2>
                <p className="landing-section-sub">Three role-specific dashboards. One unified platform.</p>
                <div className="landing-features-grid">
                    {features.map((f, i) => (
                        <div className="landing-feature-card" key={i}>
                            <div className="landing-feature-icon">{f.icon}</div>
                            <h3>{f.title}</h3>
                            <p>{f.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Roles */}
            <section className="landing-roles">
                <h2 className="landing-section-title" style={{ color: '#fff' }}>Built for every role</h2>
                <div className="landing-roles-grid">
                    {[
                        { icon: '👤', role: 'Employee', color: '#3b82f6', desc: 'Call customers, log outcomes, track personal history.' },
                        { icon: '📊', role: 'Manager', color: '#10b981', desc: 'Manage teams, upload customers, view call analytics.' },
                        { icon: '🏆', role: 'CEO', color: '#8b5cf6', desc: 'Company-wide reports, pie charts, full visibility.' },
                    ].map((r, i) => (
                        <div className="landing-role-card" key={i} style={{ borderTop: `4px solid ${r.color}` }}>
                            <div className="landing-role-icon" style={{ background: r.color + '20', color: r.color }}>{r.icon}</div>
                            <h3>{r.role}</h3>
                            <p>{r.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {/* CTA Banner */}
            <section className="landing-cta-banner">
                <h2>Ready to streamline your calls?</h2>
                <p>Login now and take control of your team's performance.</p>
                <button className="landing-cta-primary large" onClick={() => navigate('/login')}>
                    Login to Dashboard →
                </button>
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <span>📞 CMS Portal © 2024</span>
                <span>Built with React &amp; Vite</span>
            </footer>
        </div>
    );
}

export default Landing;
