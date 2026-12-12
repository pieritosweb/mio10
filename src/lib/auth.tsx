import type { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { olvidarGoogle } from './acceso';
import { olvidarPush } from './notificaciones';
import { supabase } from './supabase';

type Auth = {
  session: Session | null;
  cargando: boolean;
  /** Mientras se cierra la sesión (para la animación de despedida). */
  saliendo: boolean;
  salir: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  const [saliendo, setSaliendo] = useState(false);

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
    saliendo,
    salir: async () => {
      setSaliendo(true);
      // La despedida dura al menos un momento, aunque cerrar sea instantáneo.
      const pausa = new Promise((r) => setTimeout(r, 1200));
      try {
        // Borrar el token push es secundario: si falla o tarda, igual se cierra la sesión.
        await olvidarPush().catch(console.warn);
        await olvidarGoogle().catch(console.warn);
        const { error } = await supabase.auth.signOut();
        // Sin conexión, cerrar en el servidor falla; se cierra al menos en este teléfono.
        if (error) await supabase.auth.signOut({ scope: 'local' });
        await pausa;
      } finally {
        setSaliendo(false);
      }
    },
  };

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
