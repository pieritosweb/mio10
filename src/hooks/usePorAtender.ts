import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/lib/auth';
import { escucharNotificaciones } from '@/lib/notificaciones';
import { alCambiarPedidos, contarPorAtender } from '@/lib/porAtender';

const CERO = { compras: 0, ventas: 0, tieneTienda: false };

/** Pedidos por atender como comprador y como tienda; se recuentan con cada aviso o cambio de pedidos. */
export function usePorAtender() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [conteo, setConteo] = useState(CERO);

  useEffect(() => {
    if (!uid) return;
    const actualizar = () => {
      contarPorAtender(uid).then(setConteo).catch(console.warn);
    };
    actualizar();
    // Cada cambio de un pedido llega como notificación a alguna de las partes.
    const dejarDeEscuchar = escucharNotificaciones(uid, actualizar);
    const quitarOyente = alCambiarPedidos(actualizar);
    const app = AppState.addEventListener('change', (estado) => estado === 'active' && actualizar());
    return () => {
      dejarDeEscuchar();
      quitarOyente();
      app.remove();
    };
  }, [uid]);

  return uid ? conteo : CERO;
}
