import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import api from './api/axiosConfig';
import { SignIn, Welcome } from './Welcome';
import Workspace from './Workspace';

function Session() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [state, setState] = useState(localStorage.getItem('token') ? 'loading' : 'ready');
  useEffect(() => {
    if (state !== 'loading') return;
    const controller = new AbortController();
    api
      .get('/auth/me', { signal: controller.signal })
      .then(({ data }) => {
        setUser(data);
        setState('ready');
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          localStorage.removeItem('token');
          setState('ready');
        } else setState('failed');
      });
    return () => controller.abort();
  }, [state]);

  useEffect(() => {
    const change = (e) => {
      if (e.key === 'token' || e.key === null) location.reload();
    };
    window.addEventListener('storage', change);
    return () => window.removeEventListener('storage', change);
  }, []);
  function start({ token, user }) {
    localStorage.setItem('token', token);
    setUser(user);
    navigate('/dashboard', { replace: true });
  }
  function end() {
    localStorage.removeItem('token');
    setUser(null);
    setState('ready');
    window.google?.accounts?.id.disableAutoSelect();
    navigate('/', { replace: true });
  }
  if (state !== 'ready')
    return (
      <div className="center">
        <img src="/mark.svg" alt="XpenseMate" width="46" />
        {state === 'loading' ? (
          <p role="status">Opening your account…</p>
        ) : (
          <>
            <p role="alert">We couldn’t load your account.</p>
            <button className="button dark" onClick={() => setState('loading')}>
              Try again
            </button>
            <button className="link" onClick={end}>
              Sign out
            </button>
          </>
        )}
      </div>
    );
  const dashboard = <Navigate to="/dashboard" replace />;
  return (
    <Routes>
      <Route path="/" element={user ? dashboard : <Welcome />} />
      <Route path="/login" element={user ? dashboard : <SignIn key="login" onSession={start} />} />
      <Route
        path="/register"
        element={user ? dashboard : <SignIn key="register" register onSession={start} />}
      />
      <Route
        path="/:section"
        element={
          user ? (
            <Workspace key={user.id} user={user} updateUser={setUser} exit={end} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
      <Route
        path="/demo/*"
        element={<Workspace key="sample" demo exit={() => navigate('/', { replace: true })} />}
      />
      <Route
        path="*"
        element={
          <div className="center">
            Page not found<Link to="/">Back home</Link>
          </div>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Session />
      <Toaster position="bottom-center" toastOptions={{ duration: 3000 }} />
    </BrowserRouter>
  );
}
