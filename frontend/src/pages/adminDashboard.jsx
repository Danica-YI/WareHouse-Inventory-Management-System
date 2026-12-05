import { useState, useEffect } from 'react';
import API from '../service/api';
import DashboardView from './DashboardView';

function AdminDashboard() {
    const [loading, setLoading] = useState(true);
    const [alerts, setAlerts] = useState([]);
    const [error, setError] = useState(false);
    const [counts, setCounts] = useState({
        totalStocks: 0,
        purchaseOrders: 0,
        totalSuppliers: 0,
        lowStockAlerts: 0,
        totalUsers: 0,
        adjustmentRequests: 0,
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [stocks, orders, suppliers, active, adjustments, users] = await Promise.all([
                    API.get('/stocks'),
                    API.get('/orders'),
                    API.get('/suppliers'),
                    API.get('/alerts/active'),
                    API.get('/adjustments'),
                    API.get('/users'),
                ]);

                setAlerts(active.data);
                setCounts({
                    totalStocks: stocks.data.length,
                    purchaseOrders: orders.data.length,
                    totalSuppliers: suppliers.data.length,
                    lowStockAlerts: active.data.length,
                    totalUsers: users.data.length,
                    adjustmentRequests: adjustments.data.filter(a => a.status === 'pending').length,
                });
            } catch (err) {
                console.error('Failed to fetch stats:', err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    const stats = [
        { label: 'Stock items', value: counts.totalStocks, path: '/stocks' },
        { label: 'Purchase orders', value: counts.purchaseOrders, path: '/orders' },
        { label: 'Suppliers', value: counts.totalSuppliers, path: '/suppliers' },
        { label: 'Low stock alerts', value: counts.lowStockAlerts, path: '/alerts', alert: true },
        { label: 'Users', value: counts.totalUsers, path: '/users' },
        { label: 'Adjustments to review', value: counts.adjustmentRequests, path: '/adjustments', alert: true },
    ];

    return <DashboardView stats={stats} lowStock={alerts} loading={loading} error={error} />;
}

export default AdminDashboard;
