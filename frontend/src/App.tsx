import { Routes, Route, Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import './App.css';
import Login from './Login';
import Entry from './Entry';
import SignUp from './SignUp';
import Home from './Home';

function DentistRoute({ children }: { children: ReactNode }) {
  return sessionStorage.getItem('accessToken')
    ? children
    : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/welcome" replace />} />
      <Route path="/welcome" element={<Entry />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/chat" element={<Navigate to="/home" replace />} />
      <Route
        path="/home"
        element={
          <DentistRoute>
            <Home />
          </DentistRoute>
        }
      />
      <Route path="*" element={<Navigate to="/welcome" replace />} />
    </Routes>
  );
}


