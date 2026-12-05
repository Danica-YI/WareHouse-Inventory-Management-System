import { createElement } from 'react';
import { useIsMobile } from '../hooks/useIsMobile';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutGrid, Boxes, ClipboardList, Truck, Users, PackagePlus,
    PackageMinus, TriangleAlert, SlidersHorizontal, LogOut,
} from 'lucide-react';

const navItems = (role) => [
    { icon: LayoutGrid, label: 'Overview', short: 'Overview', path: '/dashboard' },
    { icon: Boxes, label: 'Stock', short: 'Stock', path: '/stocks' },
    ...(role === 'admin' ? [
        { icon: ClipboardList, label: 'Purchase orders', short: 'Orders', path: '/orders' },
        { icon: Truck, label: 'Suppliers', short: 'Suppliers', path: '/suppliers' },
        { icon: Users, label: 'Users', short: 'Users', path: '/users', desktopOnly: true },
    ] : [
        { icon: PackagePlus, label: 'Inbound', short: 'Inbound', path: '/inbound', desktopOnly: true },
        { icon: PackageMinus, label: 'Outbound', short: 'Outbound', path: '/outbound', desktopOnly: true },
        { icon: ClipboardList, label: 'Orders', short: 'Orders', path: '/orders' },
    ]),
    { icon: TriangleAlert, label: 'Low stock alerts', short: 'Alerts', path: '/alerts' },
    { icon: SlidersHorizontal, label: 'Adjustments', short: 'Adjust', path: '/adjustments' },
];

const navIcon = (icon, size) => createElement(icon, { size, strokeWidth: 1.75, 'aria-hidden': true });

const isActive = (path, current) => path.toLowerCase() === (current || '').toLowerCase();

export const MobileBottomNav = ({ navigate, user }) => {
    const { pathname } = useLocation();
    return (
        <nav className="bottom-nav" aria-label="Main">
            {navItems(user?.role).filter(i => !i.desktopOnly).map(({ icon, short, path }) => (
                <button
                    key={path}
                    type="button"
                    onClick={() => navigate(path)}
                    aria-current={isActive(path, pathname) ? 'page' : undefined}
                >
                    {navIcon(icon, 20)}
                    {short}
                </button>
            ))}
        </nav>
    );
};

export const MobileHeader = ({ user, handleLogout }) => (
    <header className="mobile-header">
        <strong>WIMS</strong>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 13, color: 'var(--muted)' }}>{user?.name}</span>
            <button type="button" className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
                <LogOut size={16} aria-hidden="true" />
            </button>
        </div>
    </header>
);

export const DesktopSidebar = ({ navigate, handleLogout, user, activePath }) => {
    const { pathname } = useLocation();
    const current = activePath || pathname;
    return (
        <aside className="sidebar">
            <div className="sidebar-brand">
                <strong>WIMS</strong>
                <span>Warehouse inventory</span>
            </div>

            <nav className="sidebar-nav" aria-label="Main">
                {navItems(user?.role).map(({ icon, label, path }) => (
                    <button
                        key={path}
                        type="button"
                        className="nav-item"
                        onClick={() => navigate(path)}
                        aria-current={isActive(path, current) ? 'page' : undefined}
                    >
                        {navIcon(icon, 16)}
                        {label}
                    </button>
                ))}
            </nav>

            <div className="sidebar-user">
                <div>
                    <p>{user?.name}</p>
                    <span>{user?.role}</span>
                </div>
                <button type="button" className="icon-btn" onClick={handleLogout} aria-label="Log out" title="Log out">
                    <LogOut size={16} aria-hidden="true" />
                </button>
            </div>
        </aside>
    );
};

// Page frame for every signed-in page: sidebar on desktop, header + bottom nav on mobile.
export const AppShell = ({ children, activePath }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const isMobile = useIsMobile();
    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    if (isMobile) {
        return (
            <div className="mobile-shell">
                <MobileHeader user={user} handleLogout={handleLogout} />
                <main className="mobile-main">{children}</main>
                <MobileBottomNav navigate={navigate} user={user} />
            </div>
        );
    }
    return (
        <div>
            <DesktopSidebar navigate={navigate} handleLogout={handleLogout} user={user} activePath={activePath} />
            <main className="main">{children}</main>
        </div>
    );
};

const badgeTone = {
    active: 'ok', approved: 'ok', received: 'ok', resolved: 'ok', delivered: 'ok',
    pending: 'warn', draft: '', shipped: 'info', ordered: 'info',
    rejected: 'danger', cancelled: 'danger', suspended: 'danger',
    ignored: '', inactive: '',
};

// tone overrides the default mapping, e.g. an *active* alert is bad, not good
export const StatusBadge = ({ status, children, tone: toneOverride }) => {
    const tone = toneOverride ?? badgeTone[String(status).toLowerCase()];
    const label = children ?? String(status || '').replace(/_/g, ' ');
    return <span className={`badge${tone ? ` badge-${tone}` : ''}`}>{label.charAt(0).toUpperCase() + label.slice(1)}</span>;
};
