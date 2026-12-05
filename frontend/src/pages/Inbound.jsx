import { useState, useEffect } from 'react';
import API from '../service/api';
import { AppShell, StatusBadge } from './layout';


function Inbound() {
    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [receivedQty, setReceivedQty] = useState({});
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const fetchOrders = async () => {
        try {
            const { data } = await API.get('/orders');
            // Show shipped and received orders for inbound
            setOrders(data.filter(o => o.status === 'shipped' || o.status === 'received'));
        } catch {
            setError('Failed to fetch orders');
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const handleConfirm = async () => {
        try {
            await API.put(`/orders/${selectedOrder._id}/status`, { status: 'received' });
            setSuccess('Order marked as received.');
            setSelectedOrder(null);
            fetchOrders();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to confirm order');
        }
    };

    const shippedOrders = orders.filter(o => o.status === 'shipped');
    const receivedOrders = orders.filter(o => o.status === 'received');

    return (
        <AppShell activePath="/inbound">
            <div className="page-head">
                <div>
                    <h1>Inbound</h1>
                    <p>Receive shipped orders and review received history.</p>
                </div>
                {selectedOrder && (
                    <div className="toolbar">
                        <button type="button" className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>
                            Back to list
                        </button>
                    </div>
                )}
            </div>

            {error && <p className="notice notice-error" role="alert">{error}</p>}
            {success && <p className="notice notice-ok" role="status">{success}</p>}

            {selectedOrder ? (
                <>
                    <section className="panel section">
                        <div className="panel-head">
                            <h2>Inbound order details</h2>
                            <StatusBadge status={selectedOrder.status} />
                        </div>
                        <div className="panel-body">
                            <p><strong>{selectedOrder.orderNumber}</strong></p>
                            <p className="muted">Supplier: {selectedOrder.supplier?.name}</p>
                            <p className="muted">Items: {selectedOrder.items?.length}</p>
                            <p className="muted">
                                Date: {new Date(selectedOrder.createdAt).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' })}
                            </p>
                        </div>
                    </section>

                    <section className="panel section">
                        <div className="panel-head">
                            <h2>Items</h2>
                        </div>
                        {selectedOrder.items?.map((item, index) => (
                            <div key={index} className="list-row">
                                <div className="list-row-top">
                                    <span className="list-row-title">{item.stock?.name}</span>
                                </div>
                                <p className="list-row-meta">Product ID: {item.stock?.sku}</p>
                                <p className="list-row-meta">Qty ordered: {item.quantity}</p>
                                <div className="field" style={{ maxWidth: 160, marginTop: 10, marginBottom: 0 }}>
                                    <label htmlFor={`qty-received-${index}`}>Qty received</label>
                                    <input
                                        id={`qty-received-${index}`}
                                        type="number"
                                        min="0"
                                        max={item.quantity}
                                        value={receivedQty[item.stock?._id] || ''}
                                        onChange={(e) => setReceivedQty({ ...receivedQty, [item.stock?._id]: e.target.value })}
                                    />
                                </div>
                            </div>
                        ))}
                        <div className="panel-foot">
                            <button type="button" className="btn" onClick={handleConfirm}>Confirm receipt</button>
                        </div>
                    </section>
                </>
            ) : (
                <>
                    <section className="panel section">
                        <div className="panel-head">
                            <h2>Pending receipt</h2>
                        </div>
                        {shippedOrders.length === 0 ? (
                            <p className="empty">No shipped orders waiting to be received</p>
                        ) : (
                            shippedOrders.map((order) => (
                                <div key={order._id} className="list-row">
                                    <div className="list-row-top">
                                        <span className="list-row-title">{order.orderNumber}</span>
                                        <StatusBadge status={order.status} />
                                    </div>
                                    <p className="list-row-meta">Supplier: {order.supplier?.name}</p>
                                    <p className="list-row-meta">{order.items?.length} items, ${order.totalAmount}</p>
                                    <p className="list-row-meta">{new Date(order.createdAt).toLocaleDateString()}</p>
                                    <div className="list-row-actions">
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => { setSelectedOrder(order); setReceivedQty({}); }}
                                        >
                                            Receive order
                                        </button>
                                    </div>
                                </div>
                            ))
                        )}
                    </section>

                    <section className="panel section">
                        <div className="panel-head">
                            <h2>Received history</h2>
                        </div>
                        {receivedOrders.length === 0 ? (
                            <p className="empty">No received orders yet</p>
                        ) : (
                            receivedOrders.map((order) => (
                                <div key={order._id} className="list-row">
                                    <div className="list-row-top">
                                        <span className="list-row-title">{order.orderNumber}</span>
                                        <StatusBadge status={order.status} />
                                    </div>
                                    <p className="list-row-meta">Supplier: {order.supplier?.name}</p>
                                    <p className="list-row-meta">{order.items?.length} items, ${order.totalAmount}</p>
                                    <p className="list-row-meta">{new Date(order.createdAt).toLocaleDateString()}</p>
                                </div>
                            ))
                        )}
                    </section>
                </>
            )}
        </AppShell>
    );
}


export default Inbound;
