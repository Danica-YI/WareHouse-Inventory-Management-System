import { useState, useEffect } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useIsMobile } from '../hooks/useIsMobile';
import API from '../service/api';
import { money } from '../utils/money';
import { AppShell, StatusBadge } from './layout';

const formatLongDate = (value) =>
    new Date(value).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });

// Order Detail Component
const OrderDetail = ({ order, onBack, onUpdateStatus, onAddTracking, user }) => {
    const [trackingData, setTrackingData] = useState({
        carrier: order.trackingInfo?.carrier || '',
        trackingNumber: order.trackingInfo?.trackingNumber || '',
        estimatedDelivery: order.trackingInfo?.estimatedDelivery
            ? new Date(order.trackingInfo.estimatedDelivery).toISOString().split('T')[0]
            : '',
        notes: order.trackingInfo?.notes || '',
    });
    const [trackingError, setTrackingError] = useState('');

    const steps = ['Draft', 'Pending', 'Approved', 'Shipped', 'Received'];
    const currentStep = steps.findIndex(s => s.toLowerCase() === order.status) + 1;

    const handleTrackingSubmit = async () => {
        setTrackingError('');
        if (!trackingData.carrier || !trackingData.trackingNumber) {
            return setTrackingError('Please fill in carrier and tracking number');
        }
        await onAddTracking(order._id, trackingData);
    };

    return (
        <>
            <div className="page-head">
                <div>
                    <h1>Order details</h1>
                </div>
                <div className="toolbar">
                    <button type="button" className="btn btn-secondary" onClick={onBack}>
                        <ArrowLeft size={14} aria-hidden="true" />
                        Back
                    </button>
                </div>
            </div>

            {/* Order Info */}
            <section className="panel section">
                <div className="panel-head">
                    <h2>{order.orderNumber}</h2>
                    <StatusBadge status={order.status} />
                </div>
                <div className="panel-body">
                    <p>Supplier: <strong>{order.supplier?.name}</strong></p>
                    <p className="muted">Date: {formatLongDate(order.createdAt)}</p>
                    <p className="muted">Items: {order.items?.length}</p>
                </div>
            </section>

            {/* Progress */}
            {order.status !== 'cancelled' && (
                <section className="panel section">
                    <div className="panel-head">
                        <h2>Order progress</h2>
                    </div>
                    <div className="panel-body">
                        <ol
                            aria-label="Order progress"
                            style={{ display: 'flex', flexWrap: 'wrap', gap: 8, listStyle: 'none', margin: 0, padding: 0 }}
                        >
                            {steps.filter(s => s !== 'Draft').map((step, i) => {
                                const stepIndex = i + 2;
                                const isCompleted = currentStep >= stepIndex;
                                const isCurrent = currentStep === stepIndex;
                                const tone = isCurrent ? ' badge-info' : isCompleted ? ' badge-ok' : '';
                                return (
                                    <li key={step} aria-current={isCurrent ? 'step' : undefined}>
                                        <span className={`badge${tone}`}>{step}</span>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </section>
            )}

            {/* Items */}
            <section className="panel section">
                <div className="panel-head">
                    <h2>Order items</h2>
                </div>
                <div className="table-wrap">
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th className="r">Quantity</th>
                                <th className="r">Unit price</th>
                            </tr>
                        </thead>
                        <tbody>
                            {order.items?.map((item, i) => (
                                <tr key={i}>
                                    <td>
                                        {item.stock?.name}
                                        <div className="muted">SKU: {item.stock?.sku}</div>
                                    </td>
                                    <td className="r num">{item.quantity}</td>
                                    <td className="r num">{money(item.unitPrice)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="panel-foot" style={{ justifyContent: 'space-between' }}>
                    <strong>Total</strong>
                    <strong className="num">{money(order.totalAmount)}</strong>
                </div>
            </section>

            {/* Tracking Info Display (shipped/received) */}
            {(order.status === 'shipped' || order.status === 'received') && order.trackingInfo?.trackingNumber && (
                <section className="panel section">
                    <div className="panel-head">
                        <h2>Tracking information</h2>
                    </div>
                    <div className="panel-body">
                        <p>Carrier: <strong>{order.trackingInfo.carrier}</strong></p>
                        <p>Tracking number: <strong>{order.trackingInfo.trackingNumber}</strong></p>
                        {order.trackingInfo.estimatedDelivery && (
                            <p>Estimated delivery: <strong>{formatLongDate(order.trackingInfo.estimatedDelivery)}</strong></p>
                        )}
                        {order.trackingInfo.notes && (
                            <p className="muted">Notes: {order.trackingInfo.notes}</p>
                        )}
                    </div>
                </section>
            )}

            {/* Admin Actions */}
            {user?.role === 'admin' && (
                <>
                    {/* Pending: approve or cancel */}
                    {order.status === 'pending' && (
                        <div className="toolbar">
                            <button type="button" className="btn" onClick={() => onUpdateStatus(order._id, 'approved')}>
                                Approve order
                            </button>
                            <button type="button" className="btn btn-danger" onClick={() => onUpdateStatus(order._id, 'cancelled')}>
                                Cancel order
                            </button>
                        </div>
                    )}

                    {/* Approved: add tracking */}
                    {order.status === 'approved' && (
                        <section className="panel">
                            <div className="panel-head">
                                <h2>Add tracking information</h2>
                            </div>
                            <div className="panel-body">
                                {trackingError && <p className="notice notice-error" role="alert">{trackingError}</p>}
                                <div className="form-grid">
                                    <div className="field">
                                        <label htmlFor="tracking-carrier">Carrier name</label>
                                        <input
                                            id="tracking-carrier"
                                            type="text"
                                            placeholder="e.g. DHL, FedEx, Australia Post"
                                            value={trackingData.carrier}
                                            onChange={(e) => setTrackingData({ ...trackingData, carrier: e.target.value })}
                                        />
                                    </div>
                                    <div className="field">
                                        <label htmlFor="tracking-number">Tracking number</label>
                                        <input
                                            id="tracking-number"
                                            type="text"
                                            placeholder="Enter tracking number"
                                            value={trackingData.trackingNumber}
                                            onChange={(e) => setTrackingData({ ...trackingData, trackingNumber: e.target.value })}
                                        />
                                    </div>
                                    <div className="field">
                                        <label htmlFor="tracking-delivery">Estimated delivery date</label>
                                        <input
                                            id="tracking-delivery"
                                            type="date"
                                            value={trackingData.estimatedDelivery}
                                            onChange={(e) => setTrackingData({ ...trackingData, estimatedDelivery: e.target.value })}
                                        />
                                    </div>
                                    <div className="field">
                                        <label htmlFor="tracking-notes">Notes (optional)</label>
                                        <input
                                            id="tracking-notes"
                                            type="text"
                                            placeholder="Any additional notes"
                                            value={trackingData.notes}
                                            onChange={(e) => setTrackingData({ ...trackingData, notes: e.target.value })}
                                        />
                                    </div>
                                </div>
                            </div>
                            <div className="panel-foot">
                                <button type="button" className="btn" onClick={handleTrackingSubmit}>
                                    Save tracking and mark as shipped
                                </button>
                            </div>
                        </section>
                    )}

                    {/* Shipped: mark received */}
                    {order.status === 'shipped' && (
                        <div className="toolbar">
                            <button type="button" className="btn" onClick={() => onUpdateStatus(order._id, 'received')}>
                                Mark as received
                            </button>
                        </div>
                    )}
                </>
            )}
        </>
    );
};

const CreateOrderForm = ({ formData, setFormData, suppliers, stocks, handleSubmit, handleSave, setShowCreateForm, resetForm, error, notice }) => {
    const addItem = () => {
        setFormData({ ...formData, items: [...formData.items, { stockId: '', quantity: '', unitPrice: '' }] });
    };

    const removeItem = (index) => {
        setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });
    };

    const updateItem = (index, field, value) => {
        const newItems = [...formData.items];
        newItems[index] = { ...newItems[index], [field]: value };
        if (field === 'stockId') {
            const stock = stocks.find(s => s._id === value);
            if (stock) newItems[index].unitPrice = stock.price;
        }
        setFormData({ ...formData, items: newItems });
    };

    const totalPrice = formData.items.reduce((sum, item) => {
        return sum + (Number(item.quantity) * Number(item.unitPrice) || 0);
    }, 0);

    const isEditing = !!formData.orderId;

    const closeForm = () => { setShowCreateForm(false); resetForm(); };

    return (
        <>
            <div className="page-head">
                <div>
                    <h1>{isEditing ? 'Edit order' : 'Create order'}</h1>
                </div>
                <div className="toolbar">
                    <button type="button" className="btn btn-secondary" onClick={closeForm}>
                        <ArrowLeft size={14} aria-hidden="true" />
                        Back
                    </button>
                </div>
            </div>

            {notice && <p className="notice notice-ok">{notice}</p>}

            <section className="panel section">
                <div className="panel-body">
                    {error && <p className="notice notice-error" role="alert">{error}</p>}
                    <div className="form-grid">
                        <div className="field full">
                            <label htmlFor="order-supplier">Supplier</label>
                            <select
                                id="order-supplier"
                                value={formData.supplierId}
                                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                            >
                                <option value="">Select supplier</option>
                                {suppliers.map(s => (
                                    <option key={s._id} value={s._id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            </section>

            <section className="panel">
                <div className="panel-head">
                    <h2>Items</h2>
                </div>
                {formData.items.map((item, index) => (
                    <div key={index} className="list-row">
                        <div className="list-row-top" style={{ marginBottom: 10 }}>
                            <span className="list-row-title">Item {index + 1}</span>
                            {formData.items.length > 1 && (
                                <button type="button" className="btn btn-danger btn-sm" onClick={() => removeItem(index)}>
                                    Remove
                                </button>
                            )}
                        </div>
                        <div className="form-grid">
                            <div className="field full">
                                <label htmlFor={`item-${index}-product`}>Product</label>
                                <select
                                    id={`item-${index}-product`}
                                    value={item.stockId}
                                    onChange={(e) => updateItem(index, 'stockId', e.target.value)}
                                >
                                    <option value="">Select product</option>
                                    {stocks.map(s => (
                                        <option key={s._id} value={s._id}>{s.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="field">
                                <label htmlFor={`item-${index}-quantity`}>Quantity</label>
                                <input
                                    id={`item-${index}-quantity`}
                                    type="number" min="1" value={item.quantity}
                                    onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                                />
                            </div>
                            <div className="field">
                                <label htmlFor={`item-${index}-price`}>Unit price ($)</label>
                                <input
                                    id={`item-${index}-price`}
                                    type="number" min="0" value={item.unitPrice}
                                    onChange={(e) => updateItem(index, 'unitPrice', e.target.value)}
                                />
                            </div>
                        </div>
                    </div>
                ))}

                <div className="panel-body">
                    <button type="button" className="btn btn-secondary btn-sm" onClick={addItem}>Add item</button>
                    <p style={{ marginTop: 16 }}>
                        <strong>Total price:</strong> <span className="num">${totalPrice.toFixed(2)}</span>
                    </p>
                </div>

                <div className="panel-foot">
                    <button type="button" className="btn" onClick={handleSubmit}>Submit order</button>
                    {!isEditing && (
                        <button type="button" className="btn btn-secondary" onClick={handleSave}>Save draft</button>
                    )}
                    <button type="button" className="btn btn-secondary" onClick={closeForm}>Cancel</button>
                </div>
            </section>
        </>
    );
};

function Orders() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const isMobile = useIsMobile();
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [stocks, setStocks] = useState([]);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    // set when the form was opened from a low stock alert's Reorder button
    const [reorder, setReorder] = useState(null);
    const [formData, setFormData] = useState({
        orderId: '', supplierId: '',
        items: [{ stockId: '', quantity: '', unitPrice: '' }],
    });

    // Reorder from Alerts: open the create form with that item filled in (needs the stock list for its price)
    const applyReorderPrefill = (stockList) => {
        const prefill = location.state?.prefill;
        if (!prefill?.stockId) return;
        const stock = stockList.find(s => s._id === prefill.stockId);
        setFormData({
            orderId: '', supplierId: '',
            items: [{ stockId: prefill.stockId, quantity: '', unitPrice: stock?.price ?? (prefill.unitPrice || '') }],
        });
        setReorder({ alertId: prefill.alertId, name: stock?.name || prefill.stockName });
        setSelectedOrder(null);
        setShowCreateForm(true);
        // drop the hand-off so a refresh or Back doesn't reopen the form
        navigate(location.pathname + location.search, { replace: true, state: null });
    };

    const fetchData = async () => {
        try {
            const [orderRes, supplierRes, stockRes] = await Promise.all([
                API.get('/orders'),
                API.get('/suppliers'),
                API.get('/stocks'),
            ]);
            setOrders(orderRes.data);
            setSuppliers(supplierRes.data);
            setStocks(stockRes.data);
            applyReorderPrefill(stockRes.data);
        } catch {
            setError('Failed to fetch data');
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    useEffect(() => {
        const openId = searchParams.get('openId');
        if (openId && orders.length > 0){
            const target = orders.find(o => o._id === openId);
            if (target) setSelectedOrder(target);
        }
    }, [orders, searchParams]);

    const resetForm = () => {
        setFormData({ orderId: '', supplierId: '', items: [{ stockId: '', quantity: '', unitPrice: '' }] });
        setReorder(null);
        setError('');
    };

    const handleSave = async () => {
        setError('');
        if (!formData.supplierId) return setError('Please select a supplier');
        if (formData.items.some(i => !i.stockId || !i.quantity || !i.unitPrice)) {
            return setError('Please fill in all item fields');
        }
        try {
            await API.post('/orders', {
                supplier: formData.supplierId,
                items: formData.items.map(i => ({
                    stock: i.stockId, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice),
                })),
            });
            setSuccess('Order saved as draft');
            setShowCreateForm(false);
            resetForm();
            fetchData();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save order');
        }
    };

    const handleSubmitOrder = async () => {
        setError('');
        if (!formData.supplierId) return setError('Please select a supplier');
        if (formData.items.some(i => !i.stockId || !i.quantity || !i.unitPrice)) {
            return setError('Please fill in all item fields');
        }
        try {
            let orderId = formData.orderId;
            if (orderId) {
                await API.put(`/orders/${orderId}`, {
                    supplier: formData.supplierId,
                    items: formData.items.map(i => ({
                        stock: i.stockId, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice),
                    })),
                });
            } else {
                const { data } = await API.post('/orders', {
                    supplier: formData.supplierId,
                    items: formData.items.map(i => ({
                        stock: i.stockId, quantity: Number(i.quantity), unitPrice: Number(i.unitPrice),
                    })),
                });
                orderId = data._id;
            }
            await API.put(`/orders/${orderId}/submit`);
            let message = 'Order submitted successfully';
            if (reorder?.alertId) {
                try {
                    await API.put(`/alerts/${reorder.alertId}/resolve`, { resolution: 'reorder', notes: `Purchase order ${orderId}` });
                    message = 'Order submitted. The low stock alert is marked as reordered.';
                } catch {
                    message = 'Order submitted, but the low stock alert could not be closed. Resolve it on the Alerts page.';
                }
            }
            setSuccess(message);
            setShowCreateForm(false);
            resetForm();
            fetchData();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to submit order');
        }
    };

    const handleEditOrder = (order) => {
        setFormData({
            orderId: order._id,
            supplierId: order.supplier?._id || '',
            items: order.items.map(i => ({
                stockId: i.stock?._id || '',
                quantity: i.quantity,
                unitPrice: i.unitPrice,
            })),
        });
        setShowCreateForm(true);
        setError('');
    };

    const handleUpdateStatus = async (orderId, status) => {
        try {
            await API.put(`/orders/${orderId}/status`, { status });
            setSuccess(`Order ${status} successfully`);
            fetchData();
            // refresh selected order
            const { data } = await API.get('/orders');
            setOrders(data);
            const updated = data.find(o => o._id === orderId);
            if (updated) setSelectedOrder(updated);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to update status');
        }
    };

    const handleAddTracking = async (orderId, trackingData) => {
        try {
            await API.put(`/orders/${orderId}/tracking`, {
                trackingNumber: trackingData.trackingNumber,
                carrier: trackingData.carrier,
                estimatedDelivery: trackingData.estimatedDelivery,
                notes: trackingData.notes,
            });
            // Auto mark as shipped after adding tracking
            await API.put(`/orders/${orderId}/status`, { status: 'shipped' });
            setSuccess('Tracking added and order marked as shipped');
            fetchData();
            const { data } = await API.get('/orders');
            setOrders(data);
            const updated = data.find(o => o._id === orderId);
            if (updated) setSelectedOrder(updated);
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to add tracking');
        }
    };

    const handleBack = () => {
        const openId = searchParams.get('openId');
        if (openId){
            navigate(-1); // by search bar, back to search page
        }
        else {
            setSelectedOrder(null); // by purchase order page, back to it
        }
    }

    const filteredOrders = orders.filter(o =>
        o.orderNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.supplier?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.status?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const canEdit = (order) => user?.role === 'admin' && order.status === 'draft';

    const mainContent = () => {
        if (showCreateForm) {
            return (
                <CreateOrderForm
                    formData={formData}
                    setFormData={setFormData}
                    suppliers={suppliers}
                    stocks={stocks}
                    handleSubmit={handleSubmitOrder}
                    handleSave={handleSave}
                    setShowCreateForm={setShowCreateForm}
                    resetForm={resetForm}
                    error={error}
                    notice={reorder ? `Reordering ${reorder.name} from a low stock alert. Choose a supplier and quantity. The alert closes when you submit the order.` : ''}
                />
            );
        }

        if (selectedOrder) {
            return (
                <OrderDetail
                    order={selectedOrder}
                    onBack={handleBack}
                    onUpdateStatus={handleUpdateStatus}
                    onAddTracking={handleAddTracking}
                    user={user}
                />
            );
        }

        return (
            <>
                <div className="page-head">
                    <div>
                        <h1>Purchase orders</h1>
                    </div>
                    <div className="toolbar">
                        <div className="search">
                            <Search size={16} aria-hidden="true" />
                            <input
                                placeholder="Search order no., supplier or status"
                                aria-label="Search orders"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        {user?.role === 'admin' && (
                            <button type="button" className="btn" onClick={() => { setShowCreateForm(true); resetForm(); }}>
                                Create order
                            </button>
                        )}
                    </div>
                </div>

                {error && <p className="notice notice-error" role="alert">{error}</p>}
                {success && <p className="notice notice-ok" role="status">{success}</p>}

                {filteredOrders.length === 0 ? (
                    <div className="panel">
                        <p className="empty">No orders found</p>
                    </div>
                ) : isMobile ? (
                    <div className="panel">
                        {filteredOrders.map(order => (
                            <div key={order._id} className="list-row">
                                <div className="list-row-top">
                                    <span className="list-row-title">{order.orderNumber}</span>
                                    <StatusBadge status={order.status} />
                                </div>
                                <p className="list-row-meta">{order.supplier?.name}</p>
                                <p className="list-row-meta">{order.items?.length} items, {money(order.totalAmount)}</p>
                                <p className="list-row-meta">
                                    {new Date(order.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' })}
                                </p>
                                <div className="list-row-actions">
                                    {canEdit(order) && (
                                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEditOrder(order)}>
                                            Edit
                                        </button>
                                    )}
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(order)}>
                                        View
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="panel table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Order no.</th>
                                    <th>Supplier</th>
                                    <th className="r">Items</th>
                                    <th className="r">Total</th>
                                    <th>Date</th>
                                    <th>Status</th>
                                    <th className="r">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map(order => (
                                    <tr key={order._id}>
                                        <td>{order.orderNumber}</td>
                                        <td>{order.supplier?.name}</td>
                                        <td className="r num">{order.items?.length}</td>
                                        <td className="r num">{money(order.totalAmount)}</td>
                                        <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                                        <td><StatusBadge status={order.status} /></td>
                                        <td className="actions">
                                            {canEdit(order) && (
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEditOrder(order)}>
                                                    Edit
                                                </button>
                                            )}
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(order)}>
                                                View
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </>
        );
    };

    return (
        <AppShell activePath="/orders">
            {mainContent()}
        </AppShell>
    );
}

export default Orders;
