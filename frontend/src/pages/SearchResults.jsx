import { useState, useEffect } from "react";
import { useNavigate, useSearchParams} from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {useAuth} from '../context/AuthContext';
import API from '../service/api';
import { AppShell, StatusBadge } from './layout';

// Result rows are real buttons, so reset the browser button look and keep the list-row border.
function SearchResults(){
    const { user } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const query = (searchParams.get('q') || '').trim();

    const [stocks, setStocks] = useState([]);
    const [orders, setOrders] = useState([]);
    const [suppliers, setSuppliers] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
      const fetchAll = async () => {
        setLoading(true);
        try{
            const [stockRes, orderRes, supplierRes] = await Promise.all([
                API.get('/stocks'),
                API.get('/orders'),
                API.get('/suppliers'),
            ]);
            setStocks(stockRes.data);
            setOrders(orderRes.data);
            setSuppliers(supplierRes.data);
        } catch(err){
            console.error('Search fetch failed:', err);
        } finally {
            setLoading(false);
        }
      };
      fetchAll();
    }, [query]);

    const q = query.toLowerCase();

    const matchedStocks = q
        ? stocks.filter(s =>
            s.name?.toLowerCase().includes(q) ||
            s.sku?.toLowerCase().includes(q))
        : [];

    const matchedOrders = q
        ? orders.filter(o =>
            o.orderNumber?.toLowerCase().includes(q) ||
            o.supplier?.name?.toLowerCase().includes(q))
        : [];

    const matchedSuppliers = q
        ? suppliers.filter(s =>
            s.name?.toLowerCase().includes(q) ||
            s.contactEmail?.toLowerCase().includes(q))
        : [];

    const totalResults = matchedStocks.length + matchedOrders.length + matchedSuppliers.length;

    const ResultRow = ({ title, subtitle, status, onClick }) => (
        <button type="button" className="list-row" onClick={onClick}>
            <span className="list-row-top">
                <span className="list-row-title">{title}</span>
                {status && <StatusBadge status={status} />}
            </span>
            <span className="list-row-meta" style={{ display: 'block' }}>{subtitle}</span>
        </button>
    );

    const Section = ({ label, children }) => (
        <section className="panel section">
            <div className="panel-head"><h2>{label}</h2></div>
            {children}
        </section>
    );

    return (
        <AppShell activePath="/search">
            <div className="page-head">
                <div>
                    <h1>Search results</h1>
                    <p>{query ? `Results for "${query}"` : 'Enter a search term'}</p>
                </div>
                <div className="toolbar">
                    <button type="button" className="btn btn-secondary" onClick={() => navigate('/dashboard')}>
                        <ArrowLeft size={14} aria-hidden="true" />
                        Back to overview
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="panel">
                    <p className="empty">Searching…</p>
                </div>
            ) : !query ? (
                <div className="panel">
                    <p className="empty">Type something in the search bar to search.</p>
                </div>
            ) : totalResults === 0 ? (
                <div className="panel">
                    <p className="empty">{`No results found for "${query}"`}</p>
                </div>
            ) : (
                <>
                    {matchedStocks.length > 0 && (
                        <Section label={`Products (${matchedStocks.length})`}>
                            {matchedStocks.map(s => (
                                <ResultRow
                                    key={s._id}
                                    title={s.name}
                                    subtitle={`SKU: ${s.sku}, qty: ${s.quantity}`}
                                    onClick={() => navigate(`/stocks?q=${encodeURIComponent(s.name)}`)}
                                />
                            ))}
                        </Section>
                    )}

                    {matchedOrders.length > 0 && (
                        <Section label={`Orders (${matchedOrders.length})`}>
                            {matchedOrders.map(o => (
                                <ResultRow
                                    key={o._id}
                                    title={o.orderNumber}
                                    status={o.status}
                                    subtitle={`Supplier: ${o.supplier?.name || '-'}`}
                                    onClick={() => navigate(`/orders?openId=${o._id}`)}
                                />
                            ))}
                        </Section>
                    )}

                    {user?.role === 'admin' && matchedSuppliers.length > 0 && (   // confirm admin or staff
                        <Section label={`Suppliers (${matchedSuppliers.length})`}>
                            {matchedSuppliers.map(s => (
                                <ResultRow
                                    key={s._id}
                                    title={s.name}
                                    subtitle={s.contactEmail || ''}
                                    onClick={() => navigate(`/suppliers?q=${encodeURIComponent(s.name)}`)}
                                />
                            ))}
                        </Section>
                    )}
                </>
            )}
        </AppShell>
    );
}

export default SearchResults;
