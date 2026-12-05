import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';
import { AppShell } from './layout';


// Stock Form
const StockForm = ({ formData, setFormData, handleSubmit, editingStock, setShowForm, setEditingStock }) => (
    <form className="panel" onSubmit={handleSubmit} aria-labelledby="stock-form-title">
        <div className="panel-head">
            <h2 id="stock-form-title">{editingStock ? 'Edit stock' : 'New stock'}</h2>
        </div>
        <div className="panel-body">
            <div className="form-grid">
                {[
                    { field: 'name', label: 'Product name', type: 'text', required: true },
                    { field: 'sku', label: 'SKU', type: 'text', required: true },
                    { field: 'category', label: 'Category', type: 'text', required: true },
                    { field: 'quantity', label: 'Quantity', type: 'number', required: true },
                    { field: 'unit', label: 'Unit', type: 'text', required: true },
                    { field: 'price', label: 'Price ($)', type: 'number', required: true },
                    { field: 'lowStockThreshold', label: 'Low stock threshold', type: 'number', required: true },
                    { field: 'description', label: 'Description', type: 'text', required: false, full: true },
                ].map(({ field, label, type, required, full }) => (
                    <div key={field} className={`field${full ? ' full' : ''}`}>
                        <label htmlFor={`stock-${field}`}>{label}</label>
                        <input
                            id={`stock-${field}`}
                            type={type}
                            value={formData[field]}
                            onChange={(e) => setFormData({ ...formData, [field]: e.target.value })}
                            required={required}
                        />
                    </div>
                ))}
            </div>
        </div>
        <div className="panel-foot">
            <button type="submit" className="btn">
                {editingStock ? 'Save changes' : 'Add stock'}
            </button>
            <button
                type="button"
                className="btn btn-secondary"
                onClick={() => { setShowForm(false); setEditingStock(null); }}
            >
                Cancel
            </button>
        </div>
    </form>
);

function Stocks() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [stocks, setStocks] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingStock, setEditingStock] = useState(null);
    const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
    const [error, setError] = useState('');
    const [formData, setFormData] = useState({
        name: '', sku: '', category: '', quantity: '', unit: '', price: '', lowStockThreshold: '', description: ''
    });

    const fetchStocks = async () => {
        try {
            const { data } = await API.get('/stocks');
            setStocks(data);
        } catch {
            setError('Failed to fetch stocks');
        }
    };

    useEffect(() => {
        fetchStocks();
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingStock) {
                await API.put(`/stocks/${editingStock._id}`, formData);
            } else {
                await API.post('/stocks', formData);
            }
            setShowForm(false);
            setEditingStock(null);
            setFormData({ name: '', sku: '', category: '', quantity: '', unit: '', price: '', lowStockThreshold: '', description: '' });
            fetchStocks();
        } catch (err) {
            setError(err.response?.data?.message || 'Operation failed');
        }
    };

    const handleEdit = (stock) => {
        setEditingStock(stock);
        setFormData({
            name: stock.name,
            sku: stock.sku,
            category: stock.category,
            quantity: stock.quantity,
            unit: stock.unit,
            price: stock.price,
            lowStockThreshold: stock.lowStockThreshold,
            description: stock.description || '',
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this item?')) {
            try {
                await API.delete(`/stocks/${id}`);
                fetchStocks();
            } catch {
                setError('Failed to delete stock');
            }
        }
    };

    const filteredStocks = stocks.filter(stock =>
        stock.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stock.sku?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        stock.category?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AppShell activePath="/stocks">
            <div className="page-head">
                <div>
                    <h1>Stock management</h1>
                    <p>Items on hand, with those at or below their low-stock threshold marked Low.</p>
                </div>
                <div className="toolbar">
                    <div className="search">
                        <Search size={16} aria-hidden="true" />
                        <input
                            placeholder="Search stocks"
                            aria-label="Search stocks"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/Inbound')}>
                        Inbound order
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/Outbound')}>
                        Outbound order
                    </button>
                    {user?.role === 'admin' && (
                        <button
                            type="button"
                            className="btn"
                            onClick={() => {
                                setShowForm(!showForm);
                                setEditingStock(null);
                                setFormData({ name: '', sku: '', category: '', quantity: '', unit: '', price: '', lowStockThreshold: '', description: '' });
                            }}
                        >
                            <Plus size={16} aria-hidden="true" />
                            Add stock
                        </button>
                    )}
                </div>
            </div>

            {error && <p className="notice notice-error" role="alert">{error}</p>}

            {showForm && (
                <div className="section">
                    <StockForm
                        formData={formData}
                        setFormData={setFormData}
                        handleSubmit={handleSubmit}
                        editingStock={editingStock}
                        setShowForm={setShowForm}
                        setEditingStock={setEditingStock}
                    />
                </div>
            )}

            <div className="panel table-wrap">
                {filteredStocks.length === 0 ? (
                    <p className="empty">No stocks found</p>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th className="sku">SKU</th>
                                <th>Category</th>
                                <th className="r">Quantity</th>
                                <th>Unit</th>
                                <th className="r">Price</th>
                                <th>Status</th>
                                {user?.role === 'admin' && <th>Actions</th>}
                            </tr>
                        </thead>
                        <tbody>
                            {filteredStocks.map((stock) => {
                                const isLow = stock.quantity <= stock.lowStockThreshold;
                                return (
                                    <tr key={stock._id}>
                                        <td>{stock.name}</td>
                                        <td className="sku">{stock.sku}</td>
                                        <td className="muted">{stock.category}</td>
                                        <td className={`r num${isLow ? ' qty-low' : ''}`}>{stock.quantity}</td>
                                        <td className="muted">{stock.unit}</td>
                                        <td className="r num">${stock.price}</td>
                                        <td>
                                            {isLow
                                                ? <span className="badge badge-danger">Low</span>
                                                : <span className="badge badge-ok">OK</span>}
                                        </td>
                                        {user?.role === 'admin' && (
                                            <td className="actions">
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(stock)}>
                                                    Edit
                                                </button>
                                                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(stock._id)}>
                                                    Delete
                                                </button>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                )}
            </div>
        </AppShell>
    );
}

export default Stocks;
