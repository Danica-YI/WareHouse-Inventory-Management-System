import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useIsMobile } from '../hooks/useIsMobile';
import API from '../service/api';
import { AppShell } from './layout';

// Supplier form
const SupplierForm = ({ formData, setFormData, handleSubmit, editingSupplier, setShowForm, setEditingSupplier, error }) => (
    <section className="panel section">
        <div className="panel-head">
            <h2>{editingSupplier ? 'Edit supplier' : 'Add supplier'}</h2>
        </div>

        <form onSubmit={handleSubmit}>
            <div className="panel-body">
                {error && <p className="notice notice-error" role="alert">{error}</p>}

                <div className="form-grid">
                    <div className="field full">
                        <label htmlFor="supplier-name">Company name</label>
                        <input
                            id="supplier-name"
                            type="text"
                            placeholder="Enter company name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="supplier-address">Location</label>
                        <input
                            id="supplier-address"
                            type="text"
                            placeholder="Enter location"
                            value={formData.address}
                            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="supplier-phone">Phone number</label>
                        <input
                            id="supplier-phone"
                            type="text"
                            placeholder="Enter phone number"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="supplier-contact">Contact person</label>
                        <input
                            id="supplier-contact"
                            type="text"
                            placeholder="Enter contact person name"
                            value={formData.contactPerson}
                            onChange={(e) => setFormData({ ...formData, contactPerson: e.target.value })}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="supplier-email">Email address</label>
                        <input
                            id="supplier-email"
                            type="email"
                            placeholder="Enter email address"
                            value={formData.contactEmail}
                            onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                            required
                        />
                    </div>

                    <div className="field full">
                        <label htmlFor="supplier-categories">Product categories (comma separated)</label>
                        <input
                            id="supplier-categories"
                            type="text"
                            placeholder="e.g. Electronics, Furniture, Food"
                            value={formData.categories}
                            onChange={(e) => setFormData({ ...formData, categories: e.target.value })}
                        />
                    </div>
                </div>
            </div>

            <div className="panel-foot">
                <button type="submit" className="btn">
                    {editingSupplier ? 'Save changes' : 'Save supplier'}
                </button>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => { setShowForm(false); setEditingSupplier(null); }}
                >
                    Cancel
                </button>
            </div>
        </form>
    </section>
);

function Suppliers() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [searchParams] = useSearchParams();
    const [suppliers, setSuppliers] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState(null);
    const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [formData, setFormData] = useState({
        name: '', address: '', phone: '', contactPerson: '', contactEmail: '', categories: '',
    });

    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/dashboard');
            return;
        }
        fetchSuppliers();
    }, []);

    const fetchSuppliers = async () => {
        try {
            const { data } = await API.get('/suppliers');
            setSuppliers(data);
        } catch {
            setError('Failed to fetch suppliers');
        }
    };

    const resetForm = () => {
        setFormData({ name: '', address: '', phone: '', contactPerson: '', contactEmail: '', categories: '' });
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const payload = {
                name: formData.name,
                contactPerson: formData.contactPerson,
                contactEmail: formData.contactEmail,
                phone: formData.phone,
                address: formData.address,
                categories: formData.categories.split(',').map(c => c.trim()).filter(c => c),
            };

            if (editingSupplier) {
                await API.put(`/suppliers/${editingSupplier._id}`, payload);
                setSuccess('Supplier updated.');
            } else {
                await API.post('/suppliers', payload);
                setSuccess('Supplier added.');
            }
            setShowForm(false);
            setEditingSupplier(null);
            resetForm();
            fetchSuppliers();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Operation failed');
        }
    };

    const handleEdit = (supplier) => {
        setEditingSupplier(supplier);
        setFormData({
            name: supplier.name || '',
            address: supplier.address || '',
            phone: supplier.phone || '',
            contactPerson: supplier.contactPerson || '',
            contactEmail: supplier.contactEmail || '',
            categories: supplier.categories?.join(', ') || '',
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this supplier?')) {
            try {
                await API.delete(`/suppliers/${id}`);
                setSuccess('Supplier deleted.');
                fetchSuppliers();
                setTimeout(() => setSuccess(''), 3000);
            } catch {
                setError('Failed to delete supplier');
            }
        }
    };

    const filteredSuppliers = suppliers.filter(s =>
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.contactPerson?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.contactEmail?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // On mobile the form replaces the list, as before; on desktop it sits above the list.
    const showList = !(isMobile && showForm);

    // Contact details as plain text lines, only the ones that are set.
    const contactLines = (s) => [s.contactPerson, s.contactEmail, s.phone, s.address].filter(Boolean);

    return (
        <AppShell activePath="/suppliers">
            <div className="page-head">
                <div>
                    <h1>Suppliers</h1>
                </div>
                {showList && (
                    <div className="toolbar">
                        <div className="search">
                            <Search size={16} aria-hidden="true" />
                            <input
                                placeholder="Search suppliers"
                                aria-label="Search suppliers"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <button
                            type="button"
                            className="btn"
                            onClick={() => { setShowForm(!showForm); resetForm(); setEditingSupplier(null); }}
                        >
                            Add supplier
                        </button>
                    </div>
                )}
            </div>

            {error && !showForm && <p className="notice notice-error" role="alert">{error}</p>}
            {success && <p className="notice notice-ok" role="status">{success}</p>}

            {showForm && (
                <SupplierForm
                    formData={formData}
                    setFormData={setFormData}
                    handleSubmit={handleSubmit}
                    editingSupplier={editingSupplier}
                    setShowForm={setShowForm}
                    setEditingSupplier={setEditingSupplier}
                    error={error}
                />
            )}

            {showList && (
                filteredSuppliers.length === 0 ? (
                    <section className="panel">
                        <p className="empty">No suppliers found.</p>
                    </section>
                ) : isMobile ? (
                    <section className="panel">
                        {filteredSuppliers.map(s => (
                            <div key={s._id} className="list-row">
                                <div className="list-row-top">
                                    <span className="list-row-title">{s.name}</span>
                                    <span className="tag-list">
                                        {s.categories?.map(c => <span key={c} className="badge">{c}</span>)}
                                    </span>
                                </div>
                                <p className="list-row-meta">
                                    {s.contactPerson}
                                    {s.contactPerson && s.phone && ', '}
                                    {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a>}
                                </p>
                                {s.contactEmail && <p className="list-row-meta"><a href={`mailto:${s.contactEmail}`}>{s.contactEmail}</a></p>}
                                {s.address && <p className="list-row-meta">{s.address}</p>}
                                <div className="list-row-actions">
                                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(s)}>Edit</button>
                                    <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)}>Delete</button>
                                </div>
                            </div>
                        ))}
                    </section>
                ) : (
                    <div className="panel table-wrap">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Supplier</th>
                                    <th>Contact</th>
                                    <th>Categories</th>
                                    <th className="r">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSuppliers.map(s => (
                                    <tr key={s._id}>
                                        <td>{s.name}</td>
                                        <td>
                                            {contactLines(s).map((line, i) => (
                                                <div key={i}>{line}</div>
                                            ))}
                                        </td>
                                        <td className="muted">{s.categories?.join(', ')}</td>
                                        <td className="actions">
                                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => handleEdit(s)}>Edit</button>
                                            <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s._id)}>Delete</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            )}
        </AppShell>
    );
}

export default Suppliers;
