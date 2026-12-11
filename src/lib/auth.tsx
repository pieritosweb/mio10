import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { olvidarPush } from './notificaciones';
import { supabase } from './supabase';

type Auth = {
  session: Session | null;
  cargando: boolean;
  salir: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);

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
    salir: async () => {
      // Borrar el token push es secundario: si falla o tarda, igual se cierra la sesión.
      await olvidarPush().catch(console.warn);
      const { error } = await supabase.auth.signOut();
      // Sin conexión, cerrar en el servidor falla; se cierra al menos en este teléfono.
      if (error) await supabase.auth.signOut({ scope: 'local' });
    },
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
