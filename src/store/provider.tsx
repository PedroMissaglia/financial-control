'use client';

import { useEffect } from 'react';
import { Provider } from 'react-redux';

import type { UsuarioPublico } from '@/data/usuarios';
import { store } from '@/store';
import { useAppDispatch } from '@/store/hooks';
import { sessionReady } from '@/store/slices/auth-slice';
import { loadDashboardProfile } from '@/store/slices/dashboard-slice';

function StoreHydration({ children }: Readonly<{ children: React.ReactNode }>) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    let cancelled = false;
    localStorage.removeItem('fincontrol:auth');

    async function load() {
      try {
        const response = await fetch('/api/auth/session', { credentials: 'include', cache: 'no-store' });
        if (!response.ok) {
          if (!cancelled) dispatch(sessionReady(null));
          return;
        }
        const data = (await response.json()) as { usuario: UsuarioPublico };
        if (cancelled) return;
        dispatch(sessionReady(data.usuario));
        void dispatch(loadDashboardProfile(data.usuario.id));
      } catch {
        if (!cancelled) dispatch(sessionReady(null));
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [dispatch]);

  return <>{children}</>;
}

export function StoreProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <Provider store={store}>
      <StoreHydration>{children}</StoreHydration>
    </Provider>
  );
}
