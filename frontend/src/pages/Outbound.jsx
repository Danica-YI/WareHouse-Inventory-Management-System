import { useState, useEffect } from 'react';
import API from '../service/api';
import { useIsMobile } from '../hooks/useIsMobile';
import { AppShell } from './layout';

const OutboundForm = ({ formData, setFormData, handleSubmit, handleProductSearch, suppliers, error, success }) => (
    <section className="panel section" style={{ maxWidth: 720 }}>
        <div className="panel-head">
            <h2>Record outbound stock</h2>
        </div>

        <form onSubmit={handleSubmit}>
            <div className="panel-body">
                <div className="tabs" role="tablist" aria-label="Transaction type">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={formData.type === 'outbound_sale'}
                        className="tab"
                        onClick={() => setFormData({ ...formData, type: 'outbound_sale', supplierId: '' })}
                    >Sale</button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={formData.type === 'outbound_return'}
                        className="tab"
                        onClick={() => setFormData({ ...formData, type: 'outbound_return' })}
                    >Return</button>
                </div>

                {error && <p className="notice notice-error" role="alert">{error}</p>}
                {success && <p className="notice notice-ok" role="status">{success}</p>}

                <div className="form-grid">
                    <div className="field">
                        <label htmlFor="outbound-sku">Product ID (SKU)</label>
                        <input
                            id="outbound-sku"
                            type="text"
                            placeholder="Enter product ID"
                            value={formData.sku}
                            onChange={(e) => {
                                setFormData({ ...formData, sku: e.target.value, productName: '', stockId: '' });
                                handleProductSearch(e.target.value);
                            }}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="outbound-product-name">Product name</label>
                        <input
                            id="outbound-product-name"
                            type="text"
                            placeholder="Filled in from the SKU"
                            value={formData.productName}
                            readOnly
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="outbound-quantity">Quantity</label>
                        <input
                            id="outbound-quantity"
                            type="number"
                            min="1"
                            placeholder="Enter quantity"
                            value={formData.quantity}
                            onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="outbound-date">Date</label>
                        <input
                            id="outbound-date"
                            type="date"
                            value={formData.date}
                            onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                            required
                        />
                    </div>

                    {/* Supplier: only for returns */}
                    {formData.type === 'outbound_return' && (
                        <div className="field full">
                            <label htmlFor="outbound-supplier">Supplier</label>
                            <select
                                id="outbound-supplier"
                                value={formData.supplierId}
                                onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                                required
                            >
                                <option value="">Select supplier</option>
                                {suppliers.map(s => (
                                    <option key={s._id} value={s._id}>{s.name}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    <div className="field full">
                        <label htmlFor="outbound-reason">Reason (optional)</label>
                        <input
                            id="outbound-reason"
                            type="text"
                            placeholder="Enter reason"
                            value={formData.reason}
                            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            <div className="panel-foot">
                <button type="submit" className="btn">Record outbound</button>
            </div>
        </form>
    </section>
);

const typeLabel = (type) => (type === 'outbound_sale' ? 'Sale' : 'Return');
const typeBadge = (type) => `badge${type === 'outbound_sale' ? ' badge-info' : ' badge-warn'}`;

function Outbound() {
    const isMobile = useIsMobile();
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [recentMovements, setRecentMovements] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [formData, setFormData] = useState({
        type: 'outbound_sale',
        sku: '',
        stockId: '',
        productName: '',
        quantity: '',
        date: new Date().toISOString().split('T')[0],
        reason: '',
        supplierId: '',
    });

    const fetchData = async () => {
        try {
            const [movRes, supplierRes] = await Promise.all([
                API.get('/movements'),
                API.get('/suppliers'),
            ]);
            setRecentMovements(movRes.data.filter(m =>
                m.type === 'outbound_sale' || m.type === 'outbound_return'
            ).slice(0, 10));
            setSuppliers(supplierRes.data);
        } catch {
            console.error('Failed to fetch data');
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleProductSearch = async (sku) => {
        if (!sku) return;
        try {
            const { data } = await API.get('/stocks');
            const found = data.find(s => s.sku.toLowerCase() === sku.toLowerCase());
            if (found) {
                setFormData(prev => ({ ...prev, stockId: found._id, productName: found.name }));
            } else {
                setFormData(prev => ({ ...prev, stockId: '', productName: '' }));
            }
        } catch {
            console.error('Failed to search product');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (!formData.stockId) {
            return setError('Product not found. Check the SKU.');
        }
        if (formData.type === 'outbound_return' && !formData.supplierId) {
            return setError('Select a supplier for the return.');
        }
        try {
            await API.post('/movements', {
                stockId: formData.stockId,
                type: formData.type,
                quantity: Number(formData.quantity),
                reason: formData.reason,
                supplierId: formData.type === 'outbound_return' ? formData.supplierId : null,
            });
            setSuccess('Outbound recorded.');
            setFormData({
                type: 'outbound_sale',
                sku: '', stockId: '', productName: '',
                quantity: '', date: new Date().toISOString().split('T')[0],
                reason: '', supplierId: '',
            });
            fetchData();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to record outbound');
        }
    };

    return (
        <AppShell activePath="/outbound">
            <div className="page-head">
                <div>
                    <h1>Outbound</h1>
                    <p>Record sales and returns of stock leaving the warehouse.</p>
                </div>
            </div>

            <OutboundForm
                formData={formData}
                setFormData={setFormData}
                handleSubmit={handleSubmit}
                handleProductSearch={handleProductSearch}
                suppliers={suppliers}
                error={error}
                success={success}
            />

            <section className="panel table-wrap" aria-labelledby="outbound-records-title">
                <div className="panel-head">
                    <h2 id="outbound-records-title">Recent outbound records</h2>
                </div>
                {recentMovements.length === 0 ? (
                    <p className="empty">No outbound records yet.</p>
                ) : isMobile ? (
                    <div>
                        {recentMovements.map((m) => (
                            <div key={m._id} className="list-row">
                                <div className="list-row-top">
                                    <span className="list-row-title">{m.stock?.name}</span>
                                    <span className={typeBadge(m.type)}>{typeLabel(m.type)}</span>
                                </div>
                                <p className="list-row-meta">SKU: {m.stock?.sku}</p>
                                <p className="list-row-meta">Qty: {m.quantity}</p>
                                {m.supplier && <p className="list-row-meta">Supplier: {m.supplier?.name}</p>}
                                <p className="list-row-meta">{new Date(m.createdAt).toLocaleDateString()}</p>
                            </div>
                        ))}
                    </div>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Item</th>
                                <th>SKU</th>
                                <th>Type</th>
                                <th>Supplier</th>
                                <th className="r">Qty</th>
                            </tr>
                        </thead>
                        <tbody>
                            {recentMovements.map((m) => (
                                <tr key={m._id}>
                                    <td className="num">{new Date(m.createdAt).toLocaleDateString()}</td>
                                    <td>{m.stock?.name}</td>
                                    <td className="muted">{m.stock?.sku}</td>
                                    <td><span className={typeBadge(m.type)}>{typeLabel(m.type)}</span></td>
                                    <td>{m.supplier ? m.supplier.name : <span className="muted">None</span>}</td>
                                    <td className="r num">{m.quantity}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </AppShell>
    );
}

export default Outbound;
