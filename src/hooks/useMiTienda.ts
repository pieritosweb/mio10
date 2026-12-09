import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { obtenerMiTienda, type Tienda } from '@/lib/vendedor';

/** Tienda del usuario actual; se recarga cada vez que la pantalla gana el foco. */
export function useMiTienda() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [tienda, setTienda] = useState<Tienda | null>(null);
  const [cargando, setCargando] = useState(true);

  const recargar = useCallback(() => {
    if (!uid) {
      setCargando(false);
      return;
    }
    obtenerMiTienda(uid)
      .then(setTienda)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [uid]);

  useFocusEffect(recargar);

  return { tienda, cargando, recargar };
}
