import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';
import { AppShell, StatusBadge } from './layout';

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

function Users() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [users, setUsers] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        if (user?.role !== 'admin') {
            navigate('/dashboard');
            return;
        }
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await API.get('/users');
            setUsers(data);
        } catch (err) {
            setError('Couldn’t load users.');
        }
    };

    const handleRoleChange = async (id, newRole) => {
        setError('');
        try {
            await API.put(`/users/${id}/role`, { role: newRole });
            setSuccess('Role updated.');
            fetchUsers();
            setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
            setError(err.response?.data?.message || 'Couldn’t update role.');
        }
    };

    const filteredUsers = users.filter(u =>
        u.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <AppShell activePath="/users">
            <div className="page-head">
                <div>
                    <h1>Users</h1>
                    <p>Staff and admin accounts. Admins can change roles.</p>
                </div>
                <div className="toolbar">
                    <div className="search">
                        <Search size={16} aria-hidden="true" />
                        <input
                            placeholder="Search by name or email"
                            aria-label="Search users"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {error && <p className="notice notice-error" role="alert">{error}</p>}
            {success && <p className="notice notice-ok">{success}</p>}

            <div className="panel table-wrap">
                <table className="table">
                    <thead>
                        <tr>
                            {['Name', 'Email', 'Phone', 'Status', 'Role', 'Action'].map(h => (
                                <th key={h}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.length === 0 ? (
                            <tr><td colSpan={6} className="empty">No users found</td></tr>
                        ) : (
                            filteredUsers.map((u) => (
                                <tr key={u._id}>
                                    <td>{u.name}</td>
                                    <td className="muted">{u.email}</td>
                                    <td className="muted">{u.phone || '-'}</td>
                                    <td><StatusBadge status={u.status} /></td>
                                    <td>
                                        <span className={`badge${u.role === 'admin' ? ' badge-info' : ''}`}>
                                            {capitalize(u.role)}
                                        </span>
                                    </td>
                                    <td className="actions">
                                        {u._id === user?.id ? (
                                            <span className="muted">You</span>
                                        ) : (
                                            <div className="field" style={{ margin: 0, display: 'inline-block', width: 140 }}>
                                                <select
                                                    aria-label={`Role for ${u.name}`}
                                                    value={u.role}
                                                    onChange={(e) => handleRoleChange(u._id, e.target.value)}
                                                >
                                                    <option value="staff">Staff</option>
                                                    <option value="admin">Admin</option>
                                                </select>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </AppShell>
    );
}

export default Users;
