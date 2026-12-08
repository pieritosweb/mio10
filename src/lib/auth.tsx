import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from './supabase';

type Auth = {
  session: Session | null;
  cargando: boolean;
  /** Solo en desarrollo: entrar sin Supabase para navegar las pantallas. */
  invitadoDev: boolean;
  entrarComoInvitadoDev: () => void;
  salir: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [invitadoDev, setInvitadoDev] = useState(false);

  useEffect(() => {
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setCargando(false));
    const { data } = supabase.auth.onAuthStateChange((_evento, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const valor: Auth = {
    session,
    cargando,
    invitadoDev,
    entrarComoInvitadoDev: () => {
      if (__DEV__) setInvitadoDev(true);
    },
    salir: async () => {
      setInvitadoDev(false);
      await supabase.auth.signOut();
    },
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
