import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/useAuth';

const roleDashboard = {
  customer: '/dashboard/customer',
  administrator: '/dashboard/administrator',
  seller: '/dashboard/seller',
  delivery_partner: '/dashboard/delivery_partner',
};

function AuthPage({ mode: routeMode }) {
  const { mode: pathMode } = useParams();
  const location = useLocation();
  const mode = routeMode || pathMode || 'login';
  const isRegister = mode === 'register' || location.pathname === '/register';
  const isAdminLogin = mode === 'admin';
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirmPassword: '', role: 'customer' });
  const { login, loginAdmin, register } = useAuth();
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (isRegister && form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      const user = isRegister
        ? await register(form)
        : await (isAdminLogin ? loginAdmin : login)({ email: form.email, password: form.password });
      toast.success(isRegister ? 'Account created successfully' : 'Welcome back');
      navigate(roleDashboard[user.role] || '/');
    } catch (error) {
      toast.error(error.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-brand"><span>V</span><div><strong>VYNZO</strong><small>One smart destination</small></div></div>
        <h1>{isRegister ? 'Create your account' : isAdminLogin ? 'Administrator sign in' : 'Welcome back'}</h1>
        <p>{isRegister ? 'Join VYNZO for a smarter shopping experience.' : isAdminLogin ? 'Secure access for authorized VYNZO administrators.' : 'Sign in to your VYNZO account.'}</p>
        <form onSubmit={submit}>
          {isRegister && (
            <>
              <label><span>Full name</span><div><UserRound size={17} /><input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required minLength="2" placeholder="Enter your name" /></div></label>
              <label><span>Mobile number</span><div><Phone size={17} /><input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required pattern="[+]?[0-9]{7,15}" title="Enter 7 to 15 digits, optionally starting with +" placeholder="+919876543210" /></div></label>
              <label><span>Account type</span><div><select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="customer">Customer</option><option value="seller">Seller</option></select></div></label>
            </>
          )}
          <label><span>Email address</span><div><Mail size={17} /><input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required placeholder="you@example.com" /></div></label>
          <label><span>Password</span><div><LockKeyhole size={17} /><input type={showPassword ? 'text' : 'password'} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required minLength="8" placeholder="Minimum 8 characters" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label="Toggle password">{showPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>
          {isRegister && <label><span>Confirm password</span><div><LockKeyhole size={17} /><input type={showConfirmPassword ? 'text' : 'password'} value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} required minLength="8" placeholder="Re-enter your password" /><button type="button" onClick={() => setShowConfirmPassword((visible) => !visible)} aria-label="Toggle confirm password">{showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>}
          {!isRegister && <Link className="forgot-link" to="/forgot-password">Forgot password?</Link>}
          <button className="auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait...' : isRegister ? 'Create account' : 'Sign in'}</button>
        </form>
        {!isAdminLogin && <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to VYNZO?' } <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create account'}</Link></div>}
        {isAdminLogin && <div className="auth-switch">Not an administrator? <Link to="/login">Customer sign in</Link></div>}
        {!isRegister && !isAdminLogin && <div className="auth-admin-link"><Link to="/admin/login">Administrator sign in</Link></div>}
      </div>
    </div>
  );
}

export default AuthPage;
