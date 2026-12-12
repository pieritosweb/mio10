import { router } from 'expo-router';

import type { Accion } from '@/components/HojaAcciones';
import { liberarProducto, ocultarProducto } from '@/lib/admin';
import { alerta } from '@/components/Dialogo';

/**
 * Acciones de admin para el menú ⋯ de la tienda o de un producto (en lugar de reportar o bloquear).
 * Aprobar o suspender la tienda se hace desde su ficha admin.
 */
export function accionesAdmin({
  tiendaId,
  dueno,
  producto,
  onOculto,
  onLiberado,
}: {
  tiendaId: string;
  dueno: string;
  /** visible: publicado o drop programado; oculto: lo ocultó un admin. */
  producto?: { id: string; visible: boolean; oculto: boolean };
  onOculto?: () => void;
  onLiberado?: () => void;
}): Accion[] {
  const acciones: Accion[] = [
    { icono: 'admin', texto: 'Ficha de la tienda', onPress: () => router.push(`/admin/${tiendaId}`) },
    { icono: 'perfil', texto: 'Ver dueño', onPress: () => router.push(`/admin/usuario/${dueno}`) },
  ];
  if (producto?.oculto) {
    acciones.push({
      icono: 'ok',
      texto: 'Liberar producto',
      onPress: () =>
        alerta('Liberar producto', 'La tienda podrá volver a publicarlo y le avisaremos.', [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Liberar',
            onPress: async () => {
              try {
                await liberarProducto(producto.id);
                alerta('Listo', 'Producto liberado. Queda como borrador hasta que la tienda lo publique.');
                onLiberado?.();
              } catch (e) {
                alerta('Ups', e instanceof Error ? e.message : 'No se pudo liberar.');
              }
            },
          },
        ]),
    });
  } else if (producto?.visible) {
    acciones.push({
      icono: 'archivar',
      texto: 'Ocultar producto',
      peligro: true,
      onPress: () =>
        alerta('Ocultar producto', 'Saldrá del catálogo y avisaremos a la tienda.', [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Ocultar',
            style: 'destructive',
            onPress: async () => {
              try {
                await ocultarProducto(producto.id);
                alerta('Listo', 'Producto oculto.');
                onOculto?.();
              } catch (e) {
                alerta('Ups', e instanceof Error ? e.message : 'No se pudo ocultar.');
              }
            },
          },
        ]),
    });
  }
  return acciones;
}
