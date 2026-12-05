import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';
import DashboardView from './DashboardView';

function StaffDashboard() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [alerts, setAlerts] = useState([]);
    const [error, setError] = useState(false);
    const [counts, setCounts] = useState({
        totalStocks: 0,
        outboundList: 0,
        inboundList: 0,
        lowStockAlerts: 0,
        viewOrders: 0,
        submittedRequests: 0,
    });

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const [stocks, movements, active, orders, adjustments] = await Promise.all([
                    API.get('/stocks'),
                    API.get('/movements'),
                    API.get('/alerts/active'),
                    API.get('/orders'),
                    API.get('/adjustments'),
                ]);

                setAlerts(active.data);
                setCounts({
                    totalStocks: stocks.data.length,
                    outboundList: movements.data.filter(m =>
                        m.type === 'outbound_sale' || m.type === 'outbound_return'
                    ).length,
                    inboundList: orders.data.filter(o => o.status === 'shipped').length,
                    lowStockAlerts: active.data.length,
                    viewOrders: orders.data.length,
                    submittedRequests: adjustments.data.filter(a =>
                        a.requestedBy?._id === user?.id && a.status === 'pending'
                    ).length,
                });
            } catch (err) {
                console.error('Failed to fetch stats:', err);
                setError(true);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, [user?.id]);

    const stats = [
        { label: 'Stock items', value: counts.totalStocks, path: '/stocks' },
        { label: 'Outbound records', value: counts.outboundList, path: '/outbound' },
        { label: 'Shipments to receive', value: counts.inboundList, path: '/inbound' },
        { label: 'Low stock alerts', value: counts.lowStockAlerts, path: '/alerts', alert: true },
        { label: 'Orders', value: counts.viewOrders, path: '/orders' },
        { label: 'My pending adjustments', value: counts.submittedRequests, path: '/adjustments' },
    ];

    return <DashboardView stats={stats} lowStock={alerts} loading={loading} error={error} />;
}

export default StaffDashboard;
