 import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AuthSystem() {
  const navigate = useNavigate();
  const [page, setPage] = useState('login');
  const [loggedIn, setLoggedIn] = useState(false);
  const [userName, setUserName] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateEmail = (email) => {
    if (!email) return 'Email is required';
    if (!email.includes('@')) return 'Email must contain @';
    return null;
  };

  const validatePassword = (pass) => {
    if (!pass) return 'Password is required';
    if (pass.length < 6) return 'Password must be at least 6 characters';
    return null;
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    setError('');
    const { email, password } = formData;
    if (page === 'login') {
      const emailError = validateEmail(email);
      if (emailError) return setError(emailError);
      
      if (!password) return setError('Password is required');
      
      setUserName(email.split('@')[0]);
      setLoggedIn(true);
      navigate('/dashboard');
    } 
    else if (page === 'forgot') {
      const emailError = validateEmail(email);
      if (emailError) return setError(emailError);
      
      setSuccess('Reset link sent to your email!');
      
      setTimeout(() => {
        switchPage('login');
      }, 2000);
    }
  };

  const resetForm = () => {
    setFormData({ email: '', password: '' });
    setError('');
    setSuccess('');
  };

  const switchPage = (newPage) => {
    setPage(newPage);
    resetForm();
  };

  const handleLogout = () => {
    setLoggedIn(false);
    resetForm();
    setUserName('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  if (loggedIn) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            {page === 'login' && 'Sign In'}
            {page === 'forgot' && 'Reset Password'}
          </h1>
          <p className="text-gray-600 mt-2">
            {page === 'login' && 'Welcome back! Please login to your account.'}
            {page === 'forgot' && 'Enter your email to reset your password.'}
          </p>
        </div>

        {success && (
          <div className="mb-6 p-4 bg-green-50 border-l-4 border-green-500 rounded-r">
            <p className="text-green-800 text-sm font-medium">{success}</p>
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r">
            <p className="text-red-800 text-sm font-medium">{error}</p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="you@example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            />
          </div>

          {page !== 'forgot' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              />
            </div>
          )}
          

          {page === 'login' && (
            <div className="flex justify-end">
              <button 
                onClick={() => switchPage('forgot')}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
              >
                Forgot Password?
              </button>
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit}
          className="w-full mt-6 bg-gradient-to-r from-blue-500 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-600 hover:to-purple-700 transition-all shadow-lg"
        >
          {page === 'login' && 'Sign In'}
          {page === 'forgot' && 'Send Reset Link'}
        </button>

        <div className="mt-6 text-center text-sm">
          {page === 'forgot' && (
            <p className="text-gray-600">
              Remembered your password?{' '}
              <button 
                onClick={() => switchPage('login')}
                className="text-blue-600 hover:text-blue-800 font-semibold"
              >
                Sign In
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}