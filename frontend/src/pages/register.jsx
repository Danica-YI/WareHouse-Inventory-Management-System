import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../service/api';

function Register() {
    const [formData, setFormData] = useState({
        email: '', name: '', phone: '', password: '', confirmPassword: '',
    });
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // validate password correction
        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }
        try {
            await API.post('/auth/register', {
                name: formData.name,
                email: formData.email,
                password: formData.password,
                phone: formData.phone,
            });
            setSuccess('Registration successful! Redirecting to login...');
            setTimeout(() => navigate('/login'), 2000);
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed');
        }
    };

    return (
        <div className="auth">
            <div className="auth-box">
                <p className="auth-brand">WIMS <span>Warehouse inventory</span></p>
                <div className="panel">
                    <h1>Sign up</h1>
                    {error && <p className="form-error" role="alert">{error}</p>}
                    {success && <p className="notice notice-ok" role="status">{success}</p>}
                    <form onSubmit={handleSubmit}>
                        <div className="field">
                            <label htmlFor="email">Email</label>
                            <input id="email" type="email" name="email" autoComplete="email"
                                value={formData.email} onChange={handleChange} required />
                        </div>
                        <div className="form-grid">
                            <div className="field">
                                <label htmlFor="name">User name</label>
                                <input id="name" type="text" name="name" autoComplete="username"
                                    value={formData.name} onChange={handleChange} required />
                            </div>
                            <div className="field">
                                <label htmlFor="phone">Contact number</label>
                                <input id="phone" type="text" name="phone" autoComplete="tel"
                                    value={formData.phone} onChange={handleChange} />
                            </div>
                        </div>
                        <div className="field">
                            <label htmlFor="password">Password</label>
                            <input id="password" type="password" name="password" autoComplete="new-password"
                                value={formData.password} onChange={handleChange} required />
                        </div>
                        <div className="field">
                            <label htmlFor="confirmPassword">Confirm password</label>
                            <input id="confirmPassword" type="password" name="confirmPassword" autoComplete="new-password"
                                value={formData.confirmPassword} onChange={handleChange} required />
                        </div>
                        <button type="submit" className="btn" style={{ width: '100%', marginTop: 4 }}>Create account</button>
                    </form>
                </div>
                <p className="auth-alt">Already have an account? <Link to="/login">Sign in</Link></p>
            </div>
        </div>
    );
}

export default Register;
