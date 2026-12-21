import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import bgVideo from '../assets/bg.webm';
import { FaEye, FaEyeSlash } from 'react-icons/fa';

const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  
  const navigate = useNavigate();

  const validateForm = () => {
    let errors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) {
      errors.name = "Full Name is required";
    } else if (name.trim().length < 2) {
      errors.name = "Name must be at least 2 characters";
    }

    if (!email) {
      errors.email = "Email is required";
    } else if (!emailRegex.test(email)) {
      errors.email = "Please enter a valid email address";
    }

    if (!password) {
      errors.password = "Password is required";
    } else if (password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await api.post('/auth/register', { name, email, password });
      
      // Stop loading spinner and show green success checkmark
      setIsSubmitting(false);
      setIsSuccess(true);
      
      // Wait for animation before taking them to the login page
      setTimeout(() => {
        navigate('/login');
      }, 1200);

    } catch (err) {
      setIsSubmitting(false);
      setError(err.response?.data?.message || 'Registration failed.');
    }
  };

  return (
    <>
      <video autoPlay loop muted playsInline className="home-bg-video">
          <source src={bgVideo} type="video/webm" />
      </video>
    <div className="flex-center login-container">
      <div className="glass-card auth-card">
        <h2 className="text-orange text-center mb-2">Create Account</h2>
        <form onSubmit={handleSubmit} className="flex-col">
          <div className="form-group">
            <label>Full Name</label>
            <input 
              type="text" 
              className={`form-input ${fieldErrors.name ? 'input-error' : ''}`} 
              value={name} 
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors(prev => ({ ...prev, name: "" }));
              }} 
              required 
            />
            {fieldErrors.name && <span className="field-error-msg">{fieldErrors.name}</span>}
          </div>
          <div className="form-group">
            <label>Email Address</label>
            <input 
              type="email" 
              className={`form-input ${fieldErrors.email ? 'input-error' : ''}`} 
              value={email} 
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: "" }));
              }} 
              required 
            />
            {fieldErrors.email && <span className="field-error-msg">{fieldErrors.email}</span>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <div style={{ position: 'relative' }}>
              <input 
                type={showPassword ? 'text' : 'password'} 
                className={`form-input ${fieldErrors.password ? 'input-error' : ''}`} 
                value={password} 
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: "" }));
                }} 
                required 
                minLength="6"
                style={{ paddingRight: '2.5rem' }}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'rgba(255,255,255,0.5)', cursor: 'pointer' }}>
                {showPassword ? <FaEyeSlash size={16} /> : <FaEye size={16} />}
              </button>
            </div>
            {fieldErrors.password && <span className="field-error-msg">{fieldErrors.password}</span>}
          </div>
          {error && <p className="error-text mb-1">{error}</p>}
          <button 
            type="submit" 
            className={`btn-orange mt-1 ${isSubmitting ? 'btn-loading' : ''} ${isSuccess ? 'btn-success' : ''}`}
            disabled={isSubmitting || isSuccess}
            style={{ transition: 'all 0.3s ease' }}
          >
            <span className={isSubmitting ? 'btn-loading-text' : ''}>
              {isSuccess ? '✅ Created!' : 'Sign Up'}
            </span>
          </button>
        </form>
      </div>
    </div>
    <style>{`
        .login-container { min-height: 80vh; padding: 20px; margin-top: 1rem; }
        .auth-card { width: 100%; max-width: 400px; padding: 2rem; }
        
        @media (max-width: 480px) {
          .login-container { margin-top: 0.5rem; padding: 10px; }
          .auth-card { padding: 1.5rem 1rem; }
          h2 { font-size: 1.8rem; }
        }
      `}</style>
    </>
  );
};


export default Register;