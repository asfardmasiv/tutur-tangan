import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-light-surface gap-4">
        <div className="w-12 h-12 rounded-full border-4 border-sage-tint border-t-emerald-brand animate-spin" />
        <p className="font-title text-title-md text-light-on-surface-variant">
          Menyiapkan ruang belajar santai...
        </p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};
