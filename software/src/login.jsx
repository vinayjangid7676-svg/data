import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './App.css';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
const Auth = () => {
  const navigate = useNavigate();
  // States
  const [isLogin, setIsLogin] = useState(true);
  const [showForgot, setShowForgot] = useState(false);
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Reset Password
  const [formData, setFormData] = useState({ name: '', email: '', password: '', otp: '', newPassword: '' });
  const [message, setMessage] = useState('');
const [messageType, setMessageType] = useState("");
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) navigate("/dashboard");
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };
const handleSuccess = async (credentialResponse) => {
    const token = credentialResponse.credential;
    const res = await fetch('http://localhost:5199/api/auth/google', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token }),
    });
    
    const data = await res.json();
    console.log("Login Successful, User Data:", data);
  };
  // 1. OTP Send karne ke liye
  const handleSendOTP = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5199/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: formData.email }),
      });
      const data = await response.json();
      
      if (response.ok) {
        setMessage("OTP sent to your email!");
        setMessageType("success"); // Green color ke liye
        setStep(2); 
      } else {
        setMessage(data.message);
        setMessageType("error");   // Red color ke liye
      }
    } catch (err) {
      setMessage("Error sending OTP.");
      setMessageType("error");     // Red color ke liye
    }
};

  // 2. OTP Verify aur Password Update karne ke liye
  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch(`http://localhost:5199/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: formData.email, 
          otp: formData.otp, 
          newPassword: formData.newPassword 
        }),
      });
      const data = await response.json();
      if (response.ok) {
        alert("Password updated successfully!");
        setShowForgot(false);
        setStep(1);
        setIsLogin(true);
      } else {
        setMessage(data.message);
      }
    } catch (err) {
      setMessage("Failed to reset password.");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/login' : '/signup';
    try {
     const response = await fetch(`http://localhost:5199${endpoint}`,{
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (response.ok) {
        if (isLogin && data.token) {
          localStorage.setItem('token', data.token);
          navigate("/dashboard");
        } else {
          setIsLogin(true);
          setMessage("Account created! Please login.");
           setMessageType("success");
        }
      } else {
        setMessage(data.message);
        setMessageType("error");
      }
    } catch (err) {
      setMessage("Server error.");
      setMessageType("error");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>
            {showForgot ? 'Reset Password' : (isLogin ? 'Welcome Back' : 'Create Account')}
          </h2>
        </div>

        {/* FORGOT PASSWORD FORM */}
        
       {showForgot ? (
  <form className="auth-form" onSubmit={step === 1 ? handleSendOTP : handleResetPassword}>
            <div className="input-group">
              <input 
                type="email" name="email" placeholder="Enter Email" 
                value={formData.email} onChange={handleChange} required 
                disabled={step === 2} 
              />
            </div>

            {step === 2 && (
              <>
                <div className="input-group">
                  <input type="text" name="otp" placeholder="Enter 6-digit OTP" onChange={handleChange} required />
                </div>
                <div className="input-group">
                  <input type="password" name="newPassword" placeholder="New Password" onChange={handleChange} required />
                </div>
              </>
            )}

            <button type="submit" className="auth-btn">
              {step === 1 ? 'Send OTP' : 'Update Password'}
            </button>
            <p className="back-link" onClick={() => {setShowForgot(false); setStep(1);}}>Back to Login</p>
            {message && (
  <div style={{
    padding: '10px',
    marginBottom: '15px',
    borderRadius: '5px',
    textAlign: 'center',
    backgroundColor: messageType === 'success' ? '#d4edda' : '#f8d7da', 
    color: messageType === 'success' ? '#155724' : '#721c24',           
    border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`
  }}>
    {message}
  </div>
)}
          </form>
          
        ) : (
          /* LOGIN / SIGNUP FORM */
          <form onSubmit={handleSubmit} className="auth-form">
            {!isLogin && (
              <div className="input-group">
                <input type="text" name="name" placeholder="Full Name" onChange={handleChange} required />
              </div>
            )}
            <div className="input-group">
              <input type="email" name="email" placeholder="Email Address" onChange={handleChange} required />
            </div>
            <div className="input-group">
              <input type="password" name="password" placeholder="Password" onChange={handleChange} required />
            </div>

            {isLogin && (
              <div className="forgot-link-container" style={{ textAlign: 'right', marginBottom: '10px' }}>
                <span onClick={() => setShowForgot(true)} style={{ cursor: 'pointer', fontSize: '12px' }}>
                  Forgot Password?
                </span>
              </div>
            )}
<GoogleOAuthProvider clientId="966907046160-07v878bk42hi0b8ebis5vhi4tii3fup7.apps.googleusercontent.com">
      <div>
        <GoogleLogin
          onSuccess={handleSuccess}
          onError={() => {
            console.log('Login Failed');
          }}
        />
      </div>
    </GoogleOAuthProvider>
            <button type="submit" className="auth-btn">
              {isLogin ? 'Sign In' : 'Sign Up'}
            </button>
          </form>
        )}

        <div className="auth-footer">
          {!showForgot && (
            <p onClick={() => { setIsLogin(!isLogin); setMessage(''); }}>
              {isLogin ? "New here? Create an account" : "Already have an account? Log in"}
            </p>
          )}
        </div>
  {message && !showForgot && (
    <div style={{
      padding: '10px',
      marginBottom: '15px',
      borderRadius: '5px',
      textAlign: 'center',
      backgroundColor: messageType === 'success' ? '#d4edda' : '#f0e2e2',
      color: messageType === 'success' ? '#155724' : '#9e2531',
      border: `1px solid ${messageType === 'success' ? '#c3e6cb' : '#f5c6cb'}`,
      fontSize: '14px'
    }}>
      {message}
    </div>
  )}
      </div>
    </div>
  );                                      
};

export default Auth;