import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../services/api';

function PasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [sent, setSent] = useState(false);
  const [localResetToken, setLocalResetToken] = useState('');

  const submitForgot = async (event) => {
    event.preventDefault();
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (data.resetToken) setLocalResetToken(data.resetToken);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const submitReset = async (event) => {
    event.preventDefault();
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password reset successful');
      navigate('/login');
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (token) return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Set a new password</h1>
        <form onSubmit={submitReset}>
          <label><span>Reset token</span><input value={token} onChange={(event) => setToken(event.target.value)} required /></label>
          <label><span>New password</span><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength="8" /></label>
          <label><span>Confirm password</span><input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required minLength="8" /></label>
          <button className="auth-submit" type="submit">Reset password</button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>Forgot password</h1>
        {sent ? (
          <>
            <p>If the account exists, password reset instructions have been generated.</p>
            {localResetToken && (
              <button type="button" className="auth-submit" onClick={() => navigate(`/reset-password?token=${encodeURIComponent(localResetToken)}`)}>
                Continue with local reset
              </button>
            )}
          </>
        ) : (
          <form onSubmit={submitForgot}>
            <label><span>Email address</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
            <button className="auth-submit" type="submit">Continue</button>
          </form>
        )}
        <Link className="forgot-link" to="/login">Back to sign in</Link>
      </div>
    </div>
  );
}

export default PasswordPage;
