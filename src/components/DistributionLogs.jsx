import { useState, useEffect } from 'react';
import { getDistributionLogs } from '../firebase/firestore';
import './DistributionLogs.css';

function DistributionLogs() {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchRegNo, setSearchRegNo] = useState('');
    const [dateFilter, setDateFilter] = useState('');
    const [filteredLogs, setFilteredLogs] = useState([]);

    useEffect(() => {
        loadLogs();
    }, []);

    useEffect(() => {
        filterLogs();
    }, [logs, searchRegNo, dateFilter]);

    const loadLogs = async () => {
        setLoading(true);
        const result = await getDistributionLogs({ limit: 500 });
        if (result.success) {
            setLogs(result.data);
        }
        setLoading(false);
    };

    const filterLogs = () => {
        let filtered = [...logs];

        if (searchRegNo) {
            filtered = filtered.filter(log =>
                log.regNo.toLowerCase().includes(searchRegNo.toLowerCase()) ||
                (log.name && log.name.toLowerCase().includes(searchRegNo.toLowerCase()))
            );
        }

        if (dateFilter) {
            filtered = filtered.filter(log => log.date === dateFilter);
        }

        setFilteredLogs(filtered);
    };

    const formatDateTime = (timestamp) => {
        if (!timestamp) return '';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
        });
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric'
        });
    };

    const clearFilters = () => {
        setSearchRegNo('');
        setDateFilter('');
    };

    // Group logs by date
    const groupedLogs = filteredLogs.reduce((groups, log) => {
        const date = log.date;
        if (!groups[date]) {
            groups[date] = [];
        }
        groups[date].push(log);
        return groups;
    }, {});

    const sortedDates = Object.keys(groupedLogs).sort((a, b) => b.localeCompare(a));

    // Get stats
    const totalCount = filteredLogs.length;
    const uniqueRegNos = new Set(filteredLogs.map(l => l.regNo)).size;

    return (
        <div className="logs-page">
            <div className="page-header">
                <h2>Distribution Logs</h2>
                <button className="btn-refresh" onClick={loadLogs} disabled={loading}>
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={loading ? 'spinning' : ''}>
                        <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
                    </svg>
                    Refresh
                </button>
            </div>

            <div className="filter-section">
                <div className="filter-row">
                    <div className="search-box">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by Reg No or Name..."
                            value={searchRegNo}
                            onChange={(e) => setSearchRegNo(e.target.value)}
                        />
                    </div>
                    <input
                        type="date"
                        className="date-input"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                    />
                    {(searchRegNo || dateFilter) && (
                        <button className="btn-clear" onClick={clearFilters}>
                            Clear
                        </button>
                    )}
                </div>

                <div className="filter-stats">
                    <span>{totalCount} distribution{totalCount !== 1 ? 's' : ''}</span>
                    <span className="separator">•</span>
                    <span>{uniqueRegNos} unique registration{uniqueRegNos !== 1 ? 's' : ''}</span>
                </div>
            </div>

            <div className="logs-container">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner-large"></div>
                        <p>Loading logs...</p>
                    </div>
                ) : filteredLogs.length === 0 ? (
                    <div className="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M13 3c-4.97 0-9 4.03-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42C8.27 19.99 10.51 21 13 21c4.97 0 9-4.03 9-9s-4.03-9-9-9zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" />
                        </svg>
                        <p>No logs found</p>
                        <span>{searchRegNo || dateFilter ? 'Try adjusting your filters' : 'Distributions will appear here'}</span>
                    </div>
                ) : (
                    sortedDates.map(date => (
                        <div key={date} className="date-group">
                            <div className="date-header">
                                <span className="date-label">{formatDate(date)}</span>
                                <span className="date-count">{groupedLogs[date].length} distribution{groupedLogs[date].length !== 1 ? 's' : ''}</span>
                            </div>
                            <div className="logs-list">
                                {groupedLogs[date].map(log => (
                                    <div key={log.id} className="log-item">
                                        <div className="log-avatar">
                                            {log.regNo.substring(0, 2)}
                                        </div>
                                        <div className="log-info">
                                            <span className="log-regno">{log.regNo}</span>
                                            {log.name && <span className="log-name">{log.name}</span>}
                                        </div>
                                        <div className="log-meta">
                                            <span className="log-time">{formatDateTime(log.timestamp)}</span>
                                            {log.distributedBy && (
                                                <span className="log-admin">{log.distributedBy.split('@')[0]}</span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default DistributionLogs;
