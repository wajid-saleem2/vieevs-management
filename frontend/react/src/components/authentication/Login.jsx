import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../../api.config';
import Swal from 'sweetalert2';
import logo from '../../assets/logo.svg';
import { Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const COMPANY_EMAIL_DOMAIN = '@veeivs.com';

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = () => {
    const { email, password } = formData;

    if (!email) {
      setError('Email is required');
      return false;
    }

    if (!email.includes('@')) {
      setError('Please enter a valid email address');
      return false;
    }

    if (!password) {
      setError('Password is required');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await API.login(formData.email, formData.password);
      

      // Check user type and profile completion status
      const user = response.user;

      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Login successful',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });

      // Admin/Superuser (no role) - go directly to dashboard
      if (!user.role) {
        navigate('/dashboard');
        return;
      }

      // Regular user (HR/PM/Employee) - check profile completion
      if (!user.is_profile_completed) {
        // Profile incomplete - redirect to complete profile form
        navigate('/complete-profile');
      } else {
        // Profile complete - go to dashboard
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.message || 'Invalid email or password. Please try again.');
      const errorMessage = err && err.message ? err.message : 'Login failed';
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: errorMessage,
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  const emailLocalPart = formData.email ? formData.email.replace(/@.*/, '') : '';
  const fullEmailPreview = emailLocalPart ? `${emailLocalPart}${COMPANY_EMAIL_DOMAIN}` : `username${COMPANY_EMAIL_DOMAIN}`;

  return (
    <div className="min-h-screen bg-white flex justify-center mt-20 p-6">
      <div className="w-full max-w-md">
        <div className="mb-8 ">
          <img src={logo} alt="VEEIVS" className="h-32 w-auto mb-10 " />
          <h1 className="mt-6 text-3xl font-extrabold text-gray-900 flex items-center gap-2">
            Welcome <span role="img" aria-label="waving hand">👋</span>
          </h1>
          <p className="text-gray-400 mt-1">Please login here</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <label className="absolute top-2 left-4 px-1 text-xs font-semibold text-blue-600 pointer-events-none">
              Email Address
            </label>
            <div className="flex h-16 border rounded-xl border-blue-200 bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 shadow-sm">
              <input
                type="text"
                value={emailLocalPart}
                onChange={(e) => {
                  const value = e.target.value.replace(/\s/g, '').split('@')[0];
                  handleChange('email', value ? `${value}${COMPANY_EMAIL_DOMAIN}` : '');
                }}
                onKeyPress={handleKeyPress}
                placeholder="username"
                className="flex-1 px-4 pt-5 bg-transparent outline-none text-black placeholder-black "
                disabled={loading}
                autoComplete="username"
              />
              <span className="flex items-center px-3 text-sm text-black " aria-hidden>
                {COMPANY_EMAIL_DOMAIN}
              </span>
            </div>
            <p className="mt-1 text-xs text-gray-500">Full email: {fullEmailPreview}</p>
          </div>

          <div className="relative">
            <label className="absolute top-2 left-4 px-1 text-xs font-semibold text-blue-600 pointer-events-none">
              Password
            </label>
            <input
              type={showPassword ? 'text' : 'password'}
              value={formData.password}
              onChange={(e) => handleChange('password', e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="••••••••••"
              className="w-full h-18 px-4 pt-5 pr-12 border rounded-xl border-blue-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm text-black placeholder-black"
              disabled={loading}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-black p-0 border-0 outline-none focus:outline-none focus:ring-0 ring-0 shadow-none appearance-none accent-gray-400"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-5 h-5 text-black" /> : <Eye className="w-5 h-5 bg-none  text-black" />}
            </button>
          </div>

          <div className="flex items-center justify-between text-sm mt-2">
            <label className="inline-flex items-center gap-3 select-none">
              <input
                type="checkbox"
                className="h-5 w-5 rounded border-gray-300 accent-blue-600"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              <span className="text-gray-700">Remember Me</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-6 bg-blue-600 text-white py-3 px-6 rounded-2xl font-semibold hover:bg-blue-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Logging in...
              </span>
            ) : (
              'Log In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
