import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { alLeer, contarNoLeidas, escucharNotificaciones } from '@/lib/notificaciones';

/** Notificaciones sin leer del usuario, actualizadas en tiempo real. */
export function useNoLeidas() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [cantidad, setCantidad] = useState(0);

  useEffect(() => {
    if (!uid) return;
    const actualizar = () => {
      contarNoLeidas().then(setCantidad).catch(console.warn);
    };
    actualizar();
    const dejarDeEscuchar = escucharNotificaciones(uid, actualizar);
    const quitarOyente = alLeer(actualizar);
    return () => {
      dejarDeEscuchar();
      quitarOyente();
    };
  }, [uid]);

  return uid ? cantidad : 0;
}
