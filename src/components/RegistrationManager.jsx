import { useState, useEffect } from 'react';
import {
    subscribeToRegistrations,
    addRegistration,
    bulkAddRegistrations,
    updateRegistration,
    toggleRegistrationStatus,
    deleteAllRegistrations
} from '../firebase/firestore';
import './RegistrationManager.css';

function RegistrationManager() {
    const [registrations, setRegistrations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [showBulkModal, setShowBulkModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingReg, setEditingReg] = useState(null);
    const [filter, setFilter] = useState('all');
    const [isListExpanded, setIsListExpanded] = useState(false);
    const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);
    const [deleteConfirmText, setDeleteConfirmText] = useState('');

    // Form states
    const [newRegNo, setNewRegNo] = useState('');
    const [newName, setNewName] = useState('');
    const [bulkText, setBulkText] = useState('');
    const [formError, setFormError] = useState('');
    const [formSuccess, setFormSuccess] = useState('');
    const [formLoading, setFormLoading] = useState(false);

    useEffect(() => {
        const unsubscribe = subscribeToRegistrations((regs) => {
            setRegistrations(regs);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const filteredRegistrations = registrations.filter(reg => {
        const matchesSearch = reg.regNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (reg.name && reg.name.toLowerCase().includes(searchQuery.toLowerCase()));

        if (filter === 'active') return matchesSearch && reg.isActive;
        if (filter === 'disabled') return matchesSearch && !reg.isActive;
        return matchesSearch;
    });

    const handleAddSingle = async (e) => {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setFormLoading(true);

        const result = await addRegistration(newRegNo, newName);

        if (result.success) {
            setFormSuccess('Registration added successfully');
            setNewRegNo('');
            setNewName('');
            setTimeout(() => {
                setShowAddModal(false);
                setFormSuccess('');
            }, 1500);
        } else {
            setFormError(result.error);
        }
        setFormLoading(false);
    };

    const handleBulkAdd = async (e) => {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setFormLoading(true);

        // Parse bulk text - support comma, newline, or space separated
        const lines = bulkText.split(/[\n,]+/).map(line => line.trim()).filter(Boolean);
        const registrations = lines.map(line => {
            const parts = line.split(/\t|,/).map(p => p.trim());
            return {
                regNo: parts[0],
                name: parts[1] || ''
            };
        });

        const result = await bulkAddRegistrations(registrations);

        if (result.success) {
            setFormSuccess(`Added ${result.added} registrations${result.skipped > 0 ? `, ${result.skipped} skipped (already exist)` : ''}`);
            setBulkText('');
            setTimeout(() => {
                setShowBulkModal(false);
                setFormSuccess('');
            }, 2000);
        } else {
            setFormError(result.error);
        }
        setFormLoading(false);
    };

    const handleEdit = async (e) => {
        e.preventDefault();
        setFormError('');
        setFormSuccess('');
        setFormLoading(true);

        const result = await updateRegistration(editingReg.regNo, { name: editingReg.name });

        if (result.success) {
            setFormSuccess('Updated successfully');
            setTimeout(() => {
                setShowEditModal(false);
                setEditingReg(null);
                setFormSuccess('');
            }, 1500);
        } else {
            setFormError(result.error);
        }
        setFormLoading(false);
    };

    const handleToggleStatus = async (regNo, currentStatus) => {
        await toggleRegistrationStatus(regNo, !currentStatus);
    };

    const openEditModal = (reg) => {
        setEditingReg({ ...reg });
        setFormError('');
        setFormSuccess('');
        setShowEditModal(true);
    };

    const closeModals = () => {
        setShowAddModal(false);
        setShowBulkModal(false);
        setShowEditModal(false);
        setShowDeleteAllModal(false);
        setEditingReg(null);
        setFormError('');
        setFormSuccess('');
        setNewRegNo('');
        setNewName('');
        setBulkText('');
        setDeleteConfirmText('');
    };

    const handleDeleteAll = async () => {
        if (deleteConfirmText !== 'DELETE ALL') {
            setFormError('Please type DELETE ALL to confirm');
            return;
        }
        setFormLoading(true);
        setFormError('');
        const result = await deleteAllRegistrations();
        if (result.success) {
            setFormSuccess(`Deleted ${result.deleted} registrations`);
            setTimeout(() => {
                closeModals();
            }, 1500);
        } else {
            setFormError(result.error);
        }
        setFormLoading(false);
    };

    const stats = {
        total: registrations.length,
        active: registrations.filter(r => r.isActive).length,
        disabled: registrations.filter(r => !r.isActive).length
    };

    return (
        <div className="registration-page">
            <div className="page-header">
                <h2>Registration Manager</h2>
                <div className="header-actions">
                    {registrations.length > 0 && (
                        <button className="btn-danger" onClick={() => setShowDeleteAllModal(true)}>
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                            </svg>
                            Delete All
                        </button>
                    )}
                    <button className="btn-secondary" onClick={() => setShowBulkModal(true)}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                        </svg>
                        Bulk Add
                    </button>
                    <button className="btn-primary" onClick={() => setShowAddModal(true)}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                        </svg>
                        Add New
                    </button>
                </div>
            </div>

            <div className="stats-row">
                <div className="stat-item">
                    <span className="stat-value">{stats.total}</span>
                    <span className="stat-label">Total</span>
                </div>
                <div className="stat-item active">
                    <span className="stat-value">{stats.active}</span>
                    <span className="stat-label">Active</span>
                </div>
                <div className="stat-item disabled">
                    <span className="stat-value">{stats.disabled}</span>
                    <span className="stat-label">Disabled</span>
                </div>
            </div>

            <div className="filter-bar">
                <div className="search-box">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search by Reg No or Name..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="filter-tabs">
                    <button
                        className={filter === 'all' ? 'active' : ''}
                        onClick={() => setFilter('all')}
                    >
                        All
                    </button>
                    <button
                        className={filter === 'active' ? 'active' : ''}
                        onClick={() => setFilter('active')}
                    >
                        Active
                    </button>
                    <button
                        className={filter === 'disabled' ? 'active' : ''}
                        onClick={() => setFilter('disabled')}
                    >
                        Disabled
                    </button>
                </div>
            </div>

            <div className="registration-list">
                {loading ? (
                    <div className="loading-state">
                        <div className="spinner-large"></div>
                        <p>Loading registrations...</p>
                    </div>
                ) : filteredRegistrations.length === 0 ? (
                    <div className="empty-state">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                        </svg>
                        <p>{searchQuery ? 'No registrations found' : 'No registrations yet'}</p>
                        {!searchQuery && <span>Add registration numbers to get started</span>}
                    </div>
                ) : (
                    <>
                        {(isListExpanded ? filteredRegistrations : filteredRegistrations.slice(0, 5)).map((reg) => (
                            <div key={reg.regNo} className={`registration-item ${!reg.isActive ? 'disabled' : ''}`}>
                                <div className="reg-info">
                                    <span className="reg-no">{reg.regNo}</span>
                                    {reg.name && <span className="reg-name">{reg.name}</span>}
                                </div>
                                <div className="reg-actions">
                                    <span className={`status-badge ${reg.isActive ? 'active' : 'disabled'}`}>
                                        {reg.isActive ? 'Active' : 'Disabled'}
                                    </span>
                                    <button className="action-btn edit" onClick={() => openEditModal(reg)} title="Edit">
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                                        </svg>
                                    </button>
                                    <button
                                        className={`action-btn ${reg.isActive ? 'disable' : 'enable'}`}
                                        onClick={() => handleToggleStatus(reg.regNo, reg.isActive)}
                                        title={reg.isActive ? 'Disable' : 'Enable'}
                                    >
                                        {reg.isActive ? (
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 7c2.76 0 5 2.24 5 5 0 .65-.13 1.26-.36 1.83l2.92 2.92c1.51-1.26 2.7-2.89 3.43-4.75-1.73-4.39-6-7.5-11-7.5-1.4 0-2.74.25-3.98.7l2.16 2.16C10.74 7.13 11.35 7 12 7zM2 4.27l2.28 2.28.46.46C3.08 8.3 1.78 10.02 1 12c1.73 4.39 6 7.5 11 7.5 1.55 0 3.03-.3 4.38-.84l.42.42L19.73 22 21 20.73 3.27 3 2 4.27zM7.53 9.8l1.55 1.55c-.05.21-.08.43-.08.65 0 1.66 1.34 3 3 3 .22 0 .44-.03.65-.08l1.55 1.55c-.67.33-1.41.53-2.2.53-2.76 0-5-2.24-5-5 0-.79.2-1.53.53-2.2zm4.31-.78l3.15 3.15.02-.16c0-1.66-1.34-3-3-3l-.17.01z" />
                                            </svg>
                                        ) : (
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>
                        ))}
                        {filteredRegistrations.length > 5 && (
                            <button
                                className="expand-list-btn"
                                onClick={() => setIsListExpanded(!isListExpanded)}
                            >
                                {isListExpanded ? (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z" />
                                        </svg>
                                        Show Less
                                    </>
                                ) : (
                                    <>
                                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor">
                                            <path d="M16.59 8.59L12 13.17 7.41 8.59 6 10l6 6 6-6z" />
                                        </svg>
                                        Show All ({filteredRegistrations.length})
                                    </>
                                )}
                            </button>
                        )}
                    </>
                )}
            </div>

            {/* Add Single Modal */}
            {showAddModal && (
                <div className="modal-overlay" onClick={closeModals}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add Registration</h3>
                            <button className="close-btn" onClick={closeModals}>×</button>
                        </div>
                        <form onSubmit={handleAddSingle}>
                            {formError && <div className="form-error">{formError}</div>}
                            {formSuccess && <div className="form-success">{formSuccess}</div>}
                            <div className="form-group">
                                <label>Registration Number *</label>
                                <input
                                    type="text"
                                    value={newRegNo}
                                    onChange={(e) => setNewRegNo(e.target.value.toUpperCase())}
                                    placeholder="e.g., 23BCE11422"
                                    required
                                />
                            </div>
                            <div className="form-group">
                                <label>Name (Optional)</label>
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder="e.g., John Doe"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={closeModals}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={formLoading}>
                                    {formLoading ? 'Adding...' : 'Add Registration'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Bulk Add Modal */}
            {showBulkModal && (
                <div className="modal-overlay" onClick={closeModals}>
                    <div className="modal modal-large" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Bulk Add Registrations</h3>
                            <button className="close-btn" onClick={closeModals}>×</button>
                        </div>
                        <form onSubmit={handleBulkAdd}>
                            {formError && <div className="form-error">{formError}</div>}
                            {formSuccess && <div className="form-success">{formSuccess}</div>}
                            <div className="form-group">
                                <label>Registration Numbers</label>
                                <p className="form-hint">Enter one per line. Optionally add name separated by comma or tab.</p>
                                <textarea
                                    value={bulkText}
                                    onChange={(e) => setBulkText(e.target.value)}
                                    placeholder="23BCE11422, John Doe&#10;23BCE11423, Jane Smith&#10;23BCE11424"
                                    rows={8}
                                    required
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={closeModals}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={formLoading}>
                                    {formLoading ? 'Processing...' : 'Add All'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Modal */}
            {showEditModal && editingReg && (
                <div className="modal-overlay" onClick={closeModals}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Edit Registration</h3>
                            <button className="close-btn" onClick={closeModals}>×</button>
                        </div>
                        <form onSubmit={handleEdit}>
                            {formError && <div className="form-error">{formError}</div>}
                            {formSuccess && <div className="form-success">{formSuccess}</div>}
                            <div className="form-group">
                                <label>Registration Number</label>
                                <input type="text" value={editingReg.regNo} disabled />
                            </div>
                            <div className="form-group">
                                <label>Name</label>
                                <input
                                    type="text"
                                    value={editingReg.name}
                                    onChange={(e) => setEditingReg({ ...editingReg, name: e.target.value })}
                                    placeholder="e.g., John Doe"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={closeModals}>Cancel</button>
                                <button type="submit" className="btn-primary" disabled={formLoading}>
                                    {formLoading ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete All Confirmation Modal */}
            {showDeleteAllModal && (
                <div className="modal-overlay" onClick={closeModals}>
                    <div className="modal modal-danger" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>⚠️ Delete All Registrations</h3>
                            <button className="close-btn" onClick={closeModals}>×</button>
                        </div>
                        <div className="modal-body">
                            {formError && <div className="form-error">{formError}</div>}
                            {formSuccess && <div className="form-success">{formSuccess}</div>}
                            <p className="danger-text">
                                This will permanently delete <strong>{registrations.length}</strong> registrations.
                                This action cannot be undone!
                            </p>
                            <div className="form-group">
                                <label>Type <strong>DELETE ALL</strong> to confirm:</label>
                                <input
                                    type="text"
                                    value={deleteConfirmText}
                                    onChange={(e) => setDeleteConfirmText(e.target.value.toUpperCase())}
                                    placeholder="DELETE ALL"
                                />
                            </div>
                            <div className="modal-actions">
                                <button type="button" className="btn-cancel" onClick={closeModals}>Cancel</button>
                                <button
                                    type="button"
                                    className="btn-danger"
                                    onClick={handleDeleteAll}
                                    disabled={formLoading || deleteConfirmText !== 'DELETE ALL'}
                                >
                                    {formLoading ? 'Deleting...' : 'Delete All'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default RegistrationManager;
