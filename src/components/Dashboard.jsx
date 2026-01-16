import { useState, useEffect } from 'react';
import { getDistributionStats, subscribeTodayDistributions } from '../firebase/firestore';
import './Dashboard.css';

function Dashboard({ onNavigate }) {
    const [stats, setStats] = useState({
        todayCount: 0,
        monthCount: 0,
        totalRegistrations: 0,
        activeRegistrations: 0
    });
    const [loading, setLoading] = useState(true);
    const [recentDistributions, setRecentDistributions] = useState([]);

    useEffect(() => {
        loadStats();

        const unsubscribe = subscribeTodayDistributions((distributions) => {
            setRecentDistributions(distributions);
            // Update today count from real-time data
            setStats(prev => ({ ...prev, todayCount: distributions.length }));
        });

        return () => unsubscribe();
    }, []);

    const loadStats = async () => {
        const result = await getDistributionStats();
        if (result.success) {
            setStats(result.data);
        }
        setLoading(false);
    };

    const formatTime = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const today = new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });

    return (
        <div className="dashboard-page">
            <div className="dashboard-header">
                <div className="greeting">
                    <h1>Dashboard</h1>
                    <p>{today}</p>
                </div>
            </div>

            <div className="stats-grid">
                <div className="stat-card primary">
                    <div className="stat-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14h-2V9h-2V7h4v10z" />
                        </svg>
                    </div>
                    <div className="stat-content">
                        <span className="stat-number">{loading ? '-' : stats.todayCount}</span>
                        <span className="stat-label">Distributed Today</span>
                    </div>
                </div>

                <div className="stat-card accent">
                    <div className="stat-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V9h14v10z" />
                        </svg>
                    </div>
                    <div className="stat-content">
                        <span className="stat-number">{loading ? '-' : stats.monthCount}</span>
                        <span className="stat-label">This Month</span>
                    </div>
                </div>

                <div className="stat-card success">
                    <div className="stat-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                        </svg>
                    </div>
                    <div className="stat-content">
                        <span className="stat-number">{loading ? '-' : stats.activeRegistrations}</span>
                        <span className="stat-label">Active Registrations</span>
                    </div>
                </div>

                <div className="stat-card info">
                    <div className="stat-icon">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                        </svg>
                    </div>
                    <div className="stat-content">
                        <span className="stat-number">{loading ? '-' : stats.totalRegistrations}</span>
                        <span className="stat-label">Total Registrations</span>
                    </div>
                </div>
            </div>

            <div className="quick-actions">
                <h3>Quick Actions</h3>
                <div className="actions-grid">
                    <button className="action-card" onClick={() => onNavigate('distribute')}>
                        <div className="action-icon distribute">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                            </svg>
                        </div>
                        <span>Distribute Item</span>
                    </button>
                    <button className="action-card" onClick={() => onNavigate('registrations')}>
                        <div className="action-icon registrations">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                            </svg>
                        </div>
                        <span>Manage Registrations</span>
                    </button>
                    <button className="action-card" onClick={() => onNavigate('logs')}>
                        <div className="action-icon logs">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
                            </svg>
                        </div>
                        <span>View Logs</span>
                    </button>
                </div>
            </div>

            <div className="recent-activity">
                <div className="section-header">
                    <h3>Live Distribution Feed</h3>
                    <span className="live-badge">
                        <span className="pulse"></span>
                        Live
                    </span>
                </div>
                <div className="activity-list">
                    {recentDistributions.length === 0 ? (
                        <div className="empty-activity">
                            <p>No distributions yet today</p>
                        </div>
                    ) : (
                        recentDistributions.slice(0, 8).map((dist) => (
                            <div key={dist.id} className="activity-item">
                                <div className="activity-avatar">
                                    {dist.regNo.substring(0, 2)}
                                </div>
                                <div className="activity-info">
                                    <span className="activity-regno">{dist.regNo}</span>
                                    {dist.name && <span className="activity-name">{dist.name}</span>}
                                </div>
                                <span className="activity-time">{formatTime(dist.timestamp)}</span>
                            </div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
