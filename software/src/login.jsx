import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import './App.css'; 

const Auth = () => {
  const navigate = useNavigate();
  
  // --- States ---
  const [isLogin, setIsLogin] = useState(true);
  const [showForgot, setShowForgot] = useState(false);
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Reset Password
  const [formData, setFormData] = useState({ name: '', email: '', password: '', otp: '', newPassword: '' });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState("");

  // --- Trading Quotes ---
  const tradingQuotes = [
    { quote: "Amateurs track their profits. Professionals track their process.", author: "Market Wizards" },
    { quote: "Your journal is your mirror. It shows you the trader you really are.", author: "Phoenix Ledger" },
    { quote: "The goal of a successful trader is to make the best trades. Money is secondary.", author: "Alexander Elder" },
    { quote: "In trading, the mistakes you don't record are the ones you're destined to repeat.", author: "Professional Edge" }
  ];

  const [currentQuote] = useState(() => tradingQuotes[Math.floor(Math.random() * tradingQuotes.length)]);

  // --- Effects ---
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) navigate("/dashboard");
  }, [navigate]);

  // --- Handlers ---
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSuccess = async (credentialResponse) => {
    const token = credentialResponse.credential;
    try {
      const res = await fetch('http://localhost:5199/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('token', data.token);
        navigate("/dashboard");
      }
    } catch (err) {
      setMessage("Google Auth failed.");
      setMessageType("error");
    }
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/login' : '/signup';
    try {
      const response = await fetch(`http://localhost:5199${endpoint}`, {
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
      setMessage("Server connection error.");
      setMessageType("error");
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const url = step === 1 ? '/forgot-password' : '/reset-password';
    const payload = step === 1 ? { email: formData.email } : { email: formData.email, otp: formData.otp, newPassword: formData.newPassword };
    
    try {
      const response = await fetch(`http://localhost:5199${url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (response.ok) {
        if (step === 1) {
          setMessage("OTP sent to your email!");
          setMessageType("success");
          setStep(2);
        } else {
          alert("Password updated! Redirecting to login...");
          setShowForgot(false);
          setStep(1);
          setIsLogin(true);
        }
      } else {
        setMessage(data.message);
        setMessageType("error");
      }
    } catch (err) {
      setMessage("Request failed.");
      setMessageType("error");
    }
  };

  return (
    <div className="auth-page-root">
      <div className="auth-master-container">
        
        {/* LEFT: Fixed Branding & Quotes */}
        <div className="auth-left-panel">
          <div className="panel-overlay"></div>
          <div className="panel-content">
            <div className="brand-header">
              <span className="logo-icon">▲</span>
              <h1 className="brand-logo">PHOENIX <span>LEDGER</span></h1>
            </div>
            
            <div className="quote-container">
              <p className="quote-text">“{currentQuote.quote}”</p>
              <p className="quote-author">— {currentQuote.author}</p>
            </div>

            <div className="panel-footer">
              <p>© 2026 Phoenix Ledger | Professional Terminal</p>
            </div>
          </div>
        </div>

        {/* RIGHT: Scrollable Form Area */}
        <div className="auth-right-panel">
          <div className="form-scroll-viewport">
            <div className="form-content-box">
              
              <div className="form-header">
                <h2>
                  {showForgot ? 'Terminal Recovery' : (isLogin ? 'Trader Login' : 'Initialize Account')}
                </h2>
                <p className="subtitle">Enter your credentials to access the floor</p>
              </div>

              {message && (
                <div className={`status-pill ${messageType}`}>
                  {messageType === 'success' ? '✓' : '⚠'} {message}
                </div>
              )}

              <form onSubmit={showForgot ? handleForgotPassword : handleAuthSubmit} className="auth-form-compact">
                
                {!isLogin && !showForgot && (
                  <div className="input-group">
                    <label>Full Name</label>
                    <input type="text" name="name" placeholder="John Doe" onChange={handleChange} required />
                  </div>
                )}

                <div className="input-group">
                  <label>Institutional Email</label>
                  <input type="email" name="email" placeholder="trader@phoenix.com" value={formData.email} onChange={handleChange} required disabled={showForgot && step === 2} />
                </div>

                {!showForgot && (
                  <div className="input-group">
                    <label>Master Password</label>
                    <input type="password" name="password" placeholder="••••••••" onChange={handleChange} required />
                  </div>
                )}

                {showForgot && step === 2 && (
                  <>
                    <div className="input-group">
                      <label>Verification OTP</label>
                      <input type="text" name="otp" placeholder="6-digit code" onChange={handleChange} required />
                    </div>
                    <div className="input-group">
                      <label>New Master Password</label>
                      <input type="password" name="newPassword" placeholder="••••••••" onChange={handleChange} required />
                    </div>
                  </>
                )}

                {isLogin && !showForgot && (
                  <div className="link-action-row">
                    <span onClick={() => {setShowForgot(true); setMessage('');}} className="link-btn-text">Forgot Credentials?</span>
                  </div>
                )}

                <button type="submit" className="prime-action-btn">
                  {showForgot ? (step === 1 ? 'Request OTP' : 'Update Credentials') : (isLogin ? 'Initialize Session' : 'Create Account')}
                </button>

                {!showForgot && (
                  <>
                    <div className="ui-divider"><span>OR CONTINUE WITH</span></div>
                    <div className="google-btn-wrapper">
                      <GoogleOAuthProvider clientId="YOUR_CLIENT_ID_HERE">
                        <GoogleLogin 
                          onSuccess={handleSuccess} 
                          onError={() => console.log('Auth Failed')}
                          theme="filled_black" shape="pill" width="100%"
                        />
                      </GoogleOAuthProvider>
                    </div>
                  </>
                )}

                <div className="auth-footer-toggle">
                  {showForgot ? (
                    <p onClick={() => {setShowForgot(false); setStep(1); setMessage('');}} className="link-btn-text accent">Back to Login</p>
                  ) : (
                    <p onClick={() => {setIsLogin(!isLogin); setMessage('');}}>
                      {isLogin ? "New to the floor?" : "Already a member?"} 
                      <span className="accent"> {isLogin ? "Join Phoenix" : "Sign In"}</span>
                    </p>
                  )}
                </div>
              </form>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Auth;