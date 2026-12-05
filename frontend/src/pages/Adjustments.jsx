import { useState, useEffect } from 'react';
import { Search, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';
import { AppShell, StatusBadge } from './layout';

// Two columns on desktop, one column on mobile (auto-fit wraps).
const gridStyle = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
    gap: 16,
    alignItems: 'start',
};

const signed = (n) => `${n > 0 ? '+' : ''}${n}`;

// Submit adjustment form. Defined outside the page so its inputs keep focus while typing.
const SubmitAdjustmentForm = ({ selectedStock, formData, setFormData, handleSubmit, onBack, error, success }) => {
    const difference = Number(formData.actualQty) - selectedStock.quantity;

    return (
        <section className="panel">
            <div className="panel-head">
                <h2>Submit adjustment request</h2>
                <button type="button" className="icon-btn" onClick={onBack} aria-label="Back to stock count">
                    <ArrowLeft size={16} aria-hidden="true" />
                </button>
            </div>

            <div className="panel-body">
                <div className="form-grid">
                    <div className="field">
                        <label htmlFor="adj-sku">Product ID</label>
                        <input id="adj-sku" type="text" value={selectedStock.sku} readOnly />
                    </div>

                    <div className="field">
                        <label htmlFor="adj-name">Product name</label>
                        <input id="adj-name" type="text" value={selectedStock.name} readOnly />
                    </div>

                    <div className="field">
                        <label htmlFor="adj-current">Current system stock</label>
                        <input id="adj-current" type="number" value={selectedStock.quantity} readOnly />
                    </div>

                    <div className="field">
                        <label htmlFor="adj-proposed">Proposed new stock</label>
                        <input
                            id="adj-proposed"
                            type="number"
                            min="0"
                            value={formData.actualQty}
                            onChange={(e) => setFormData({ ...formData, actualQty: e.target.value })}
                        />
                    </div>

                    {formData.actualQty !== '' && (
                        <div className="field full">
                            <p className="num">
                                {difference === 0
                                    ? 'No difference'
                                    : `Difference: ${signed(difference)} unit${Math.abs(difference) !== 1 ? 's' : ''}`}
                            </p>
                        </div>
                    )}

                    <div className="field full">
                        <label htmlFor="adj-reason">Reason for adjustment</label>
                        <input
                            id="adj-reason"
                            type="text"
                            placeholder="Explain the reason"
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                        />
                    </div>
                </div>

                {error && <p className="notice notice-error" role="alert">{error}</p>}
                {success && <p className="notice notice-ok" role="status">{success}</p>}
            </div>

            <div className="panel-foot">
                <button type="button" className="btn" onClick={handleSubmit}>Submit request</button>
                <button type="button" className="btn btn-secondary" onClick={onBack}>Cancel</button>
            </div>
        </section>
    );
};

// Inline reject form, shown in place of the Approve and Reject buttons.
const RejectForm = ({ rejectReason, setRejectReason, onConfirm, onCancel }) => (
    <div style={{ marginTop: 12 }}>
        <div className="field">
            <label htmlFor="reject-reason">Reason for rejection</label>
            <input
                id="reject-reason"
                type="text"
                placeholder="Explain the reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
            />
        </div>
        <div className="toolbar">
            <button type="button" className="btn btn-danger" onClick={onConfirm}>Confirm rejection</button>
            <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        </div>
    </div>
);

function Adjustments() {
    const { user } = useAuth();
    const [stocks, setStocks] = useState([]);
    const [adjustments, setAdjustments] = useState([]);
    const [selectedStock, setSelectedStock] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [actualCounts, setActualCounts] = useState({});
    const [rejectingId, setRejectingId] = useState(null);
    const [rejectReason, setRejectReason] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [formData, setFormData] = useState({ actualQty: '', reason: '' });

    const fetchData = async () => {
        try {
            const [stockRes, adjRes] = await Promise.all([
                API.get('/stocks'),
                API.get('/adjustments'),
            ]);
            setStocks(stockRes.data);
            setAdjustments(adjRes.data);
        } catch {
            setError('Failed to fetch data');
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleSelectStock = (stock) => {
        setSelectedStock(stock);
        setFormData({
            actualQty: actualCounts[stock._id] || '',
            reason: '',
        });
        setError('');
        setSuccess('');
    };

    const handleSubmitAdjustment = async () => {
        setError('');
        if (!formData.actualQty) return setError('Please enter proposed new stock');
        if (!formData.reason) return setError('Please enter a reason');
        if (Number(formData.actualQty) === selectedStock.quantity) {
            return setError('Proposed stock is same as current stock');
        }
        try {
            await API.post('/adjustments', {
                stock: selectedStock._id,
                current_qty: selectedStock.quantity,
                actual_qty: Number(formData.actualQty),
                reason: formData.reason,
            });
            setSuccess('Adjustment request submitted');
            setActualCounts({ ...actualCounts, [selectedStock._id]: formData.actualQty });
            fetchData();
            setTimeout(() => {
                setSuccess('');
                setSelectedStock(null);
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit');
        }
    };

    const handleApprove = async (adjId) => {
        try {
            await API.put(`/adjustments/${adjId}`, { status: 'approved' });
            setSuccess('Adjustment approved');
            fetchData();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to approve');
        }
    };

    const handleReject = async (adjId) => {
        if (!rejectReason) return setError('Please enter a reason for rejection');
        try {
            await API.put(`/adjustments/${adjId}`, { status: 'rejected', notes: rejectReason });
            setSuccess('Adjustment rejected');
            setRejectingId(null);
            setRejectReason('');
            fetchData();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to reject');
        }
    };

    const filteredStocks = stocks.filter(s =>
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.sku?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const pendingAdjustments = adjustments.filter(a => a.status === 'pending');
    const historyAdjustments = adjustments.filter(a => a.status !== 'pending');

    // Staff: stock count list
    const stockCount = (
        <section className="panel">
            <div className="panel-head">
                <h2>Stock count</h2>
            </div>

            {filteredStocks.length === 0 ? (
                <p className="empty">No items match the search</p>
            ) : (
                filteredStocks.map((stock) => {
                    const actual = actualCounts[stock._id];
                    const isConsistent = actual !== undefined && Number(actual) === stock.quantity;
                    const isInconsistent = actual !== undefined && Number(actual) !== stock.quantity;

                    return (
                        <div key={stock._id} className="list-row">
                            <div className="list-row-top">
                                <div>
                                    <div className="list-row-title">{stock.sku}</div>
                                    <div className="list-row-meta">{stock.name}</div>
                                </div>
                                <div className="list-row-meta">
                                    System stock: <strong className="num">{stock.quantity}</strong>
                                </div>
                            </div>

                            <div className="field" style={{ maxWidth: 220, marginTop: 10, marginBottom: 0 }}>
                                <label htmlFor={`actual-${stock._id}`}>Actual count</label>
                                <input
                                    id={`actual-${stock._id}`}
                                    type="number"
                                    min="0"
                                    placeholder={String(stock.quantity)}
                                    value={actualCounts[stock._id] || ''}
                                    onChange={(e) => setActualCounts({ ...actualCounts, [stock._id]: e.target.value })}
                                />
                            </div>

                            {(isConsistent || isInconsistent) && (
                                <div className="list-row-actions">
                                    {isConsistent && <span className="badge badge-ok">Consistent</span>}
                                    {isInconsistent && (
                                        <>
                                            <span className="badge badge-danger">Inconsistent</span>
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => handleSelectStock(stock)}
                                            >
                                                Request adjustment
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })
            )}
        </section>
    );

    // Staff: own submitted requests
    const myRequests = (
        <section className="panel">
            <div className="panel-head">
                <h2>My submitted requests</h2>
            </div>

            {adjustments.length === 0 ? (
                <p className="empty">No requests submitted yet</p>
            ) : (
                adjustments.map((adj) => (
                    <div key={adj._id} className="list-row">
                        <div className="list-row-top">
                            <div>
                                <div className="list-row-title">{adj.stock?.sku}</div>
                                <div className="list-row-meta">{adj.stock?.name}</div>
                            </div>
                            <StatusBadge status={adj.status} />
                        </div>
                        <div className="list-row-meta">Current: {adj.current_qty}, proposed: {adj.actual_qty}</div>
                        <div className="list-row-meta">Reason: {adj.reason}</div>
                        <div className="list-row-meta">{new Date(adj.createdAt).toLocaleDateString()}</div>
                    </div>
                ))
            )}
        </section>
    );

    // Admin: pending requests to approve or reject
    const pendingList = (
        <section className="panel">
            <div className="panel-head">
                <h2>Pending requests</h2>
            </div>

            {pendingAdjustments.length === 0 ? (
                <p className="empty">No pending adjustment requests</p>
            ) : (
                pendingAdjustments.map((adj) => {
                    const difference = adj.actual_qty - adj.current_qty;

                    return (
                        <div key={adj._id} className="list-row">
                            <div className="list-row-top">
                                <div>
                                    <div className="list-row-title">{adj.stock?.sku}</div>
                                    <div className="list-row-meta">{adj.stock?.name}</div>
                                </div>
                                <StatusBadge status={adj.status} />
                            </div>
                            <div className="list-row-meta">
                                Requested by: <strong>{adj.requestedBy?.name}</strong>
                            </div>
                            <div className="list-row-meta">
                                Current: <strong className="num">{adj.current_qty}</strong>,
                                proposed: <strong className="num">{adj.actual_qty}</strong>,
                                difference: <strong className="num">{signed(difference)}</strong>
                            </div>
                            <div className="list-row-meta">Reason: {adj.reason}</div>

                            {rejectingId !== adj._id ? (
                                <div className="list-row-actions">
                                    <button type="button" className="btn btn-sm" onClick={() => handleApprove(adj._id)}>
                                        Approve
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        onClick={() => { setRejectingId(adj._id); setRejectReason(''); }}
                                    >
                                        Reject
                                    </button>
                                </div>
                            ) : (
                                <RejectForm
                                    rejectReason={rejectReason}
                                    setRejectReason={setRejectReason}
                                    onConfirm={() => handleReject(adj._id)}
                                    onCancel={() => { setRejectingId(null); setRejectReason(''); }}
                                />
                            )}
                        </div>
                    );
                })
            )}
        </section>
    );

    // Admin: decided requests
    const historyList = (
        <section className="panel">
            <div className="panel-head">
                <h2>History</h2>
            </div>

            {historyAdjustments.length === 0 ? (
                <p className="empty">No history yet</p>
            ) : (
                historyAdjustments.map((adj) => (
                    <div key={adj._id} className="list-row">
                        <div className="list-row-top">
                            <div>
                                <div className="list-row-title">{adj.stock?.sku}</div>
                                <div className="list-row-meta">{adj.stock?.name}</div>
                            </div>
                            <StatusBadge status={adj.status} />
                        </div>
                        <div className="list-row-meta">Current: {adj.current_qty}, proposed: {adj.actual_qty}</div>
                        <div className="list-row-meta">{new Date(adj.createdAt).toLocaleDateString()}</div>
                    </div>
                ))
            )}
        </section>
    );

    return (
        <AppShell activePath="/adjustments">
            <div className="page-head">
                <div>
                    <h1>{user?.role === 'admin' ? 'Adjustment requests' : 'Stock adjustment'}</h1>
                    <p>
                        {user?.role === 'staff'
                            ? 'Count stock and request changes where the count differs from the system.'
                            : 'Approve or reject stock adjustment requests from staff.'}
                    </p>
                </div>

                {user?.role === 'staff' && !selectedStock && (
                    <div className="toolbar">
                        <div className="search">
                            <Search size={16} aria-hidden="true" />
                            <input
                                placeholder="Search by product ID or name"
                                aria-label="Search stock"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>
                )}
            </div>

            {/* Form-level notices show inside the submit form instead */}
            {!selectedStock && error && <p className="notice notice-error" role="alert">{error}</p>}
            {!selectedStock && success && <p className="notice notice-ok" role="status">{success}</p>}

            {user?.role === 'staff' ? (
                <div style={gridStyle}>
                    {selectedStock ? (
                        <SubmitAdjustmentForm
                            selectedStock={selectedStock}
                            formData={formData}
                            setFormData={setFormData}
                            handleSubmit={handleSubmitAdjustment}
                            onBack={() => { setSelectedStock(null); setError(''); setSuccess(''); }}
                            error={error}
                            success={success}
                        />
                    ) : stockCount}
                    {myRequests}
                </div>
            ) : (
                <div style={gridStyle}>
                    {pendingList}
                    {historyList}
                </div>
            )}
        </AppShell>
    );
}

export default Adjustments;
