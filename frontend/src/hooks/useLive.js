import { useRef, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import usePolling from './usePolling';
import api from '../api/client';
import { useAuth } from '../context/useAuth';

export default function useLive(paths) {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const version = useRef(0);
  const loading = useRef(false);
  async function refresh(force = false) {
    if (!force && loading.current) return;
    const id = ++version.current;
    loading.current = true;
    try {
      const responses = await Promise.all(
        paths.map((path) => api.get(path, { timeout: 10000 })),
      );
      if (version.current === id) {
        setData(responses.map((r) => r.data));
        setError('');
      }
    } catch {
      if (version.current === id)
        setError('Connection interrupted. Retrying automatically…');
    } finally {
      if (version.current === id) loading.current = false;
    }
  }
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    const origin = new URL(api.defaults.baseURL, location.href).origin;
    const socket = io(origin, { auth: { token } });
    socket.on('connect', () => {
      setConnected(true);
      latest.current(true);
    });
    socket.on('disconnect', () => setConnected(false));
    socket.on('changed', () => latest.current());
    return () => {
      socket.disconnect();
    };
  }, [token]);
  usePolling(refresh, connected && !error ? 10000 : 2000);
  return { data, error, refresh, connected };
}
