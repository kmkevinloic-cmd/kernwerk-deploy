import { ApolloProvider } from '@apollo/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { apolloClient } from './lib/apollo';
import { AppShell } from './components/layout/AppShell';
import { Dashboard } from './pages/Dashboard';
import { Login } from './pages/Login';

// Lazy-importable pages (add as you build them)
import { lazy, Suspense } from 'react';
const Devices = lazy(() => import('./pages/Devices').then(m => ({ default: m.Devices })));
const DeviceDetail = lazy(() => import('./pages/DeviceDetail').then(m => ({ default: m.DeviceDetail })));
const Groups = lazy(() => import('./pages/Groups').then(m => ({ default: m.Groups })));
const Artifacts = lazy(() => import('./pages/Artifacts').then(m => ({ default: m.Artifacts })));
const Deployments = lazy(() => import('./pages/Deployments').then(m => ({ default: m.Deployments })));
const DeploymentDetail = lazy(() => import('./pages/DeploymentDetail').then(m => ({ default: m.DeploymentDetail })));
const Team = lazy(() => import('./pages/Team').then(m => ({ default: m.Team })));

function RequireAuth({ children }: { children: React.ReactNode }) {
  const token = localStorage.getItem('kw_token');
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

const Spinner = () => (
  <div className="flex h-full items-center justify-center p-16">
    <div className="w-5 h-5 border-2 border-stone-700 border-t-copper-500 rounded-full animate-spin"
      style={{ borderTopColor: '#C4711A' }} />
  </div>
);

export function App() {
  return (
    <ApolloProvider client={apolloClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            element={
              <RequireAuth>
                <AppShell />
              </RequireAuth>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="devices" element={
              <Suspense fallback={<Spinner />}><Devices /></Suspense>
            } />
            <Route path="devices/:id" element={
              <Suspense fallback={<Spinner />}><DeviceDetail /></Suspense>
            } />
            <Route path="groups" element={
              <Suspense fallback={<Spinner />}><Groups /></Suspense>
            } />
            <Route path="artifacts" element={
              <Suspense fallback={<Spinner />}><Artifacts /></Suspense>
            } />
            <Route path="deployments" element={
              <Suspense fallback={<Spinner />}><Deployments /></Suspense>
            } />
            <Route path="deployments/:id" element={
              <Suspense fallback={<Spinner />}><DeploymentDetail /></Suspense>
            } />
            <Route path="team" element={
              <Suspense fallback={<Spinner />}><Team /></Suspense>
            } />
          </Route>
        </Routes>
      </BrowserRouter>
    </ApolloProvider>
  );
}
