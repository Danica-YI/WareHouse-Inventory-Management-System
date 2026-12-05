import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';
import { AppShell, StatusBadge } from './layout';

const alertTone = { active: 'danger', resolved: 'ok', ignored: '' };
import { useIsMobile } from '../hooks/useIsMobile';

const FILTERS = ['active', 'resolved', 'ignored', 'all'];


function Alerts() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [alerts, setAlerts] = useState([]);
    const [filter, setFilter] = useState('active');
    const [actionAlert, setActionAlert] = useState(null);
    const [actionType, setActionType] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        fetchAlerts();
    }, []);

    const fetchAlerts = async () => {
        try {
            const { data } = await API.get('/alerts');
            setAlerts(data);
        } catch {
            setError('Failed to fetch alerts');
        }
    };

    const handleResolve = async (alertId) => {
        try {
            await API.put(`/alerts/${alertId}/resolve`, {
                resolution: 'reorder',
                notes: notes,
            });
            setActionAlert(null);
            setActionType('');
            setNotes('');
            fetchAlerts();
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to resolve alert');
        }
    };

    const handleIgnore = async (alertId) => {
        try {
            await API.put(`/alerts/${alertId}/ignore`, {
                notes: notes,
            });
            setActionAlert(null);
            setActionType('');
            setNotes('');
            fetchAlerts();
        } catch(err) {
            setError(err.response?.data?.message || 'Failed to ignore alert');
        }
    };

    const filteredAlerts = alerts.filter(alert => {
        if (filter === 'all') return true;
        return alert.status === filter;
    });

    // Actions for an active alert: reorder, or ignore with an optional note.
    const renderActions = (alert) => (
        actionAlert === alert._id ? (
            <div>
                <div className="field" style={{ marginBottom: 8 }}>
                    <input
                        id="alert-note"
                        type="text"
                        aria-label="Note (optional)"
                        placeholder="Add a note (optional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </div>
                <div className="toolbar">
                    <button type="button" className="btn btn-sm" onClick={() => handleIgnore(alert._id)}>
                        Confirm ignore
                    </button>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => { setActionAlert(null); setNotes(''); }}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        ) : (
            <div className="toolbar">
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => navigate('/orders', {
                        state: {
                            prefill: {
                                stockId: alert.stock?._id,
                                stockName: alert.stock?.name,
                                unitPrice: alert.stock?.price || 0,
                                alertId: alert._id,
                            }
                        }
                    })}
                >
                    Reorder
                </button>
                <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => { setActionAlert(alert._id); setActionType('ignore'); setNotes(''); }}
                >
                    Ignore
                </button>
            </div>
        )
    );

    const emptyText = `No ${filter === 'all' ? '' : filter} alerts found`;

    return (
        <AppShell activePath="/alerts">
            <div className="page-head">
                <div>
                    <h1>Low stock alerts</h1>
                    <p>Items that fell below their low-stock threshold.</p>
                </div>
            </div>

            <div className="tabs" role="tablist" aria-label="Filter alerts">
                {FILTERS.map(f => (
                    <button
                        key={f}
                        type="button"
                        role="tab"
                        aria-selected={filter === f}
                        className="tab"
                        onClick={() => setFilter(f)}
                    >
                        {f.charAt(0).toUpperCase() + f.slice(1)}
                    </button>
                ))}
            </div>

            {error && <p className="notice notice-error" role="alert">{error}</p>}

            {filteredAlerts.length === 0 ? (
                <div className="panel">
                    <p className="empty">{emptyText}</p>
                </div>
            ) : isMobile ? (
                <div className="panel">
                    {filteredAlerts.map((alert) => (
                        <div key={alert._id} className="list-row">
                            <div className="list-row-top">
                                <div>
                                    <div className="list-row-title">{alert.stock?.name || 'Unknown product'}</div>
                                    <div className="list-row-meta">SKU: {alert.stock?.sku || 'N/A'}</div>
                                    <div className="list-row-meta">
                                        <span className="qty-low">Qty: {alert.stock?.quantity} / Threshold: {alert.threshold}</span>
                                    </div>
                                </div>
                                <StatusBadge status={alert.status} tone={alertTone[alert.status]} />
                            </div>

                            {alert.status !== 'active' && alert.resolvedBy && (
                                <>
                                    <p className="list-row-meta">
                                        {alert.resolution === 'reorder' ? 'Reordered' : 'Ignored'} by {alert.resolvedBy.name}
                                    </p>
                                    {alert.notes && <p className="list-row-meta">"{alert.notes}"</p>}
                                </>
                            )}

                            {user?.role === 'admin' && alert.status === 'active' && (
                                <div className="list-row-actions">{renderActions(alert)}</div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="panel table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th className="sku">SKU</th>
                                <th className="r">Current qty</th>
                                <th className="r">Threshold</th>
                                <th className="r">Qty at alert</th>
                                <th>Status</th>
                                <th>Resolved by</th>
                                {user?.role === 'admin' && <th className="actions">Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAlerts.map((alert) => (
                                <tr key={alert._id}>
                                    <td>{alert.stock?.name || 'Unknown'}</td>
                                    <td className="sku">{alert.stock?.sku || 'N/A'}</td>
                                    <td className="r num qty-low">{alert.stock?.quantity}</td>
                                    <td className="r num">{alert.threshold}</td>
                                    <td className="r num">{alert.quantityAtAlert}</td>
                                    <td><StatusBadge status={alert.status} tone={alertTone[alert.status]} /></td>
                                    <td>
                                        {alert.resolvedBy ? (
                                            <div>
                                                <span>{alert.resolvedBy.name}</span>
                                                {alert.notes && <p className="muted">"{alert.notes}"</p>}
                                            </div>
                                        ) : '—'}
                                    </td>
                                    {user?.role === 'admin' && (
                                        <td className="actions">
                                            {alert.status === 'active' ? (
                                                renderActions(alert)
                                            ) : (
                                                <span className="muted">
                                                    {alert.resolution === 'reorder' ? 'Reordered' : 'Ignored'}
                                                </span>
                                            )}
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </AppShell>
    );
}

export default Alerts;
