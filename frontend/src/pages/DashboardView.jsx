import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DesktopSidebar, MobileBottomNav, MobileHeader } from './layout';

const useIsMobile = () => {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 768);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return isMobile;
};

// stats: [{ label, value, path, alert? }]; lowStock: active alerts with populated stock
function DashboardView({ stats, lowStock, loading, error }) {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const [query, setQuery] = useState('');

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleSearch = (e) => {
        e.preventDefault();
        const q = query.trim();
        if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
    };

    const rows = lowStock
        .filter(a => a.stock)
        .sort((a, b) => (a.stock.quantity / (a.threshold || 1)) - (b.stock.quantity / (b.threshold || 1)))
        .slice(0, 8);

    const content = (
        <>
            <div className="page-head">
                <div>
                    <h1>Overview</h1>
                    <p>Signed in as {user?.name}</p>
                </div>
                <form className="search" onSubmit={handleSearch} role="search">
                    <Search size={16} aria-hidden="true" />
                    <input
                        placeholder="Search items, SKUs, suppliers"
                        aria-label="Search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </form>
            </div>

            <div className="panel stats">
                {stats.map(s => (
                    <button
                        key={s.label}
                        type="button"
                        className={`stat${s.alert && s.value > 0 ? ' is-alert' : ''}`}
                        onClick={() => navigate(s.path)}
                    >
                        <span>{s.label}</span>
                        <strong className="num">{loading ? '–' : s.value.toLocaleString()}</strong>
                    </button>
                ))}
            </div>

            <section className="panel">
                <div className="panel-head">
                    <h2>Below threshold</h2>
                    <button type="button" className="link" onClick={() => navigate('/alerts')}>View all alerts</button>
                </div>
                {rows.length === 0 ? (
                    <p className="empty">{loading ? 'Loading…' : error ? 'Couldn’t load stock data. Check that the server is running, then reload the page.' : 'Every item is above its low-stock threshold.'}</p>
                ) : (
                    <table className="table">
                        <thead>
                            <tr>
                                <th>Item</th>
                                <th className="sku">SKU</th>
                                <th className="r">On hand</th>
                                <th className="r">Threshold</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map(a => (
                                <tr key={a._id}>
                                    <td>{a.stock.name}</td>
                                    <td className="sku">{a.stock.sku}</td>
                                    <td className="r num qty-low">{a.stock.quantity}</td>
                                    <td className="r num">{a.threshold}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </>
    );

    if (isMobile) {
        return (
            <div className="mobile-shell">
                <MobileHeader user={user} handleLogout={handleLogout} />
                <main className="mobile-main">{content}</main>
                <MobileBottomNav navigate={navigate} user={user} />
            </div>
        );
    }

    return (
        <div>
            <DesktopSidebar navigate={navigate} handleLogout={handleLogout} user={user} activePath="/dashboard" />
            <main className="main">{content}</main>
        </div>
    );
}

export default DashboardView;
