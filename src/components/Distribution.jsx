import { useState, useEffect, useRef } from 'react';
import { verifyAndDistribute, subscribeTodayDistributions, resetTodayDistributions } from '../firebase/firestore';
import './Distribution.css';

function Distribution({ user }) {
    const [regNo, setRegNo] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [todayDistributions, setTodayDistributions] = useState([]);
    const [showResetModal, setShowResetModal] = useState(false);
    const [resetLoading, setResetLoading] = useState(false);
    const [resetResult, setResetResult] = useState(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const unsubscribe = subscribeTodayDistributions((distributions) => {
            setTodayDistributions(distributions);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        // Auto-focus input
        inputRef.current?.focus();
    }, [result]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!regNo.trim()) return;

        setLoading(true);
        setResult(null);

        const response = await verifyAndDistribute(regNo.trim(), user?.email || 'admin');

        setResult(response);
        setLoading(false);

        if (response.success) {
            setRegNo('');
            // Clear success message after 3 seconds
            setTimeout(() => setResult(null), 3000);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter') {
            handleSubmit(e);
        }
    };

    const handleResetToday = async () => {
        setResetLoading(true);
        setResetResult(null);
        const result = await resetTodayDistributions();
        if (result.success) {
            setResetResult({ success: true, message: `Reset ${result.deleted} distributions` });
            setTimeout(() => {
                setShowResetModal(false);
                setResetResult(null);
            }, 1500);
        } else {
            setResetResult({ success: false, message: result.error });
        }
        setResetLoading(false);
    };

    const getStatusIcon = () => {
        if (!result) return null;

        if (result.success) {
            return (
                <div className="status-icon success">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                    </svg>
                </div>
            );
        }

        return (
            <div className="status-icon error">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12 19 6.41z" />
                </svg>
            </div>
        );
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

    return (
        <div className="distribution-page">
            <div className="distribution-main">
                <div className="scan-section">
                    <h2>Distribute Item</h2>
                    <p className="scan-instruction">Enter or scan registration number</p>

                    <form onSubmit={handleSubmit} className="scan-form">
                        <div className="scan-input-wrapper">
                            <input
                                ref={inputRef}
                                type="text"
                                value={regNo}
                                onChange={(e) => setRegNo(e.target.value.toUpperCase())}
                                onKeyDown={handleKeyDown}
                                placeholder="23BCE11422"
                                disabled={loading}
                                className={`scan-input ${result ? (result.success ? 'success' : 'error') : ''}`}
                                autoComplete="off"
                                autoFocus
                            />
                            <button type="submit" className="scan-btn" disabled={loading || !regNo.trim()}>
                                {loading ? (
                                    <span className="spinner"></span>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                                    </svg>
                                )}
                            </button>
                        </div>
                    </form>

                    {result && (
                        <div className={`result-card ${result.success ? 'success' : 'error'}`}>
                            {getStatusIcon()}
                            <div className="result-content">
                                <h3>{result.success ? 'Success!' : 'Cannot Distribute'}</h3>
                                <p>{result.message}</p>
                                {result.success && result.data?.name && (
                                    <span className="result-name">{result.data.name}</span>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="today-stats">
                    <div className="stats-card">
                        <div className="stats-number">{todayDistributions.length}</div>
                        <div className="stats-label">Distributed Today</div>
                        {todayDistributions.length > 0 && (
                            <button
                                className="reset-btn"
                                onClick={() => setShowResetModal(true)}
                            >
                                Reset Today
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="recent-section">
                <h3>Recent Distributions</h3>
                <div className="recent-list">
                    {todayDistributions.length === 0 ? (
                        <div className="empty-state">
                            <p>No distributions yet today</p>
                        </div>
                    ) : (
                        todayDistributions.slice(0, 10).map((dist) => (
                            <div key={dist.id} className="recent-item">
                                <div className="recent-info">
                                    <span className="recent-regno">{dist.regNo}</span>
                                    {dist.name && <span className="recent-name">{dist.name}</span>}
                                </div>
                                <span className="recent-time">{formatTime(dist.timestamp)}</span>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Reset Today Modal */}
            {showResetModal && (
                <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
                    <div className="modal modal-danger" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Reset Today's Distributions</h3>
                            <button className="close-btn" onClick={() => setShowResetModal(false)}>×</button>
                        </div>
                        <div className="modal-body">
                            {resetResult && (
                                <div className={`form-${resetResult.success ? 'success' : 'error'}`}>
                                    {resetResult.message}
                                </div>
                            )}
                            <p className="danger-text">
                                This will delete <strong>{todayDistributions.length}</strong> distribution records for today.
                                People who already collected can collect again after reset.
                            </p>
                            <div className="modal-actions">
                                <button className="btn-cancel" onClick={() => setShowResetModal(false)}>Cancel</button>
                                <button
                                    className="btn-danger"
                                    onClick={handleResetToday}
                                    disabled={resetLoading}
                                >
                                    {resetLoading ? 'Resetting...' : 'Reset Today'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Distribution;

