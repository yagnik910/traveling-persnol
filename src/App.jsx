import { Component } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import { isSupabaseConfigured } from './lib/supabase';
import Toast from './components/Toast';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DayCounting from './pages/DayCounting';

function FullScreenMessage({ icon: Icon, title, children }) {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-lg p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 dark:bg-red-500/15 text-danger">
          <Icon className="h-6 w-6" />
        </div>
        <h1 className="font-display text-xl font-bold">{title}</h1>
        <div className="mt-2 text-sm text-ink-soft">{children}</div>
      </div>
    </div>
  );
}

function SetupRequired() {
  return (
    <FullScreenMessage icon={AlertTriangle} title="Setup required">
      <p>
        Supabase is not configured. Add <code>VITE_SUPABASE_URL</code> and{' '}
        <code>VITE_SUPABASE_ANON_KEY</code> to your environment
        (<code>.env.local</code> locally, or Project Settings → Environment Variables on Vercel),
        then restart or redeploy.
      </p>
    </FullScreenMessage>
  );
}

class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <FullScreenMessage icon={AlertTriangle} title="Something went wrong">
          <p>An unexpected error occurred.</p>
          <button className="btn-primary mt-4" onClick={() => window.location.reload()}>
            Reload the app
          </button>
        </FullScreenMessage>
      );
    }
    return this.props.children;
  }
}

function ProtectedRoute({ children }) {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-primary-fg" role="status">
        <Loader2 className="h-8 w-8 animate-spin" aria-label="Loading" />
      </div>
    );
  }
  return session ? children : <Navigate to="/login" replace />;
}

function PublicOnlyRoute({ children }) {
  const { session, loading } = useAuth();
  if (loading) return null;
  return session ? <Navigate to="/" replace /> : children;
}

export default function App() {
  if (!isSupabaseConfigured) return <SetupRequired />;

  return (
    <ErrorBoundary>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/day-counting"
              element={
                <ProtectedRoute>
                  <DayCounting />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <Toast />
        </AuthProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
