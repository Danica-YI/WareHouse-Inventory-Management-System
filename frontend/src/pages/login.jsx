import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import API from '../service/api';

const FormContent = ({ email, setEmail, password, setPassword, error, handleSubmit }) => (
    <div className="auth-box">
        <p className="auth-brand">WIMS <span>Warehouse inventory</span></p>
        <div className="panel">
            <h1>Sign in</h1>
            {error && <p className="form-error" role="alert">{error}</p>}
            <form onSubmit={handleSubmit}>
                <div className="field">
                    <label htmlFor="email">Email</label>
                    <input id="email" type="email" autoComplete="email" value={email}
                        onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div className="field">
                    <label htmlFor="password">Password</label>
                    <input id="password" type="password" autoComplete="current-password" value={password}
                        onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <button type="submit" className="btn" style={{ width: '100%', marginTop: 4 }}>Sign in</button>
            </form>
        </div>
        <p className="auth-alt">No account yet? <Link to="/register">Create one</Link></p>
    </div>
);

function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const { data } = await API.post('/auth/login', { email, password });
            login(data);
            navigate('/dashboard');
        } catch (err) {
            setError(err.response?.data?.message || 'Login failed');
        }
    };

    return (
        <div className="auth">
            <FormContent
                email={email}
                setEmail={setEmail}
                password={password}
                setPassword={setPassword}
                error={error}
                handleSubmit={handleSubmit}
            />
        </div>
    );
}

export default Login;