import { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import TradingJournal from './journal';
import Auth from './login';

// --- PROTECTED ROUTE MIDDLEWARE ---
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    // Agar token nahi hai to Login (/) par bhej do
    return <Navigate to="/" replace />;
  }
  return children;
};

function App() {

  return (
    <>
    <Router>
      <Routes>
        {/* Public Route */}
        <Route path="/" element={<Auth/>} />

        {/* Private Routes (Wrapped with ProtectedRoute) */}
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <TradingJournal />
          </ProtectedRoute>
        } />    
      </Routes>
    </Router>
  

    </>
  )
}

export default App
