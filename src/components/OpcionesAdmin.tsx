import { router } from 'expo-router';
import { Alert } from 'react-native';

import type { Accion } from '@/components/HojaAcciones';
import { ocultarProducto } from '@/lib/admin';

/**
 * Acciones de admin para el menú ⋯ de la tienda o de un producto (en lugar de reportar o bloquear).
 * Aprobar o suspender la tienda se hace desde su ficha admin.
 */
export function accionesAdmin({
  tiendaId,
  dueno,
  producto,
  onOculto,
}: {
  tiendaId: string;
  dueno: string;
  producto?: { id: string; publicado: boolean };
  onOculto?: () => void;
}): Accion[] {
  const acciones: Accion[] = [
    { icono: 'admin', texto: 'Ficha de la tienda', onPress: () => router.push(`/admin/${tiendaId}`) },
    { icono: 'perfil', texto: 'Ver dueño', onPress: () => router.push(`/admin/usuario/${dueno}`) },
  ];
  if (producto?.publicado) {
    acciones.push({
      icono: 'archivar',
      texto: 'Ocultar producto',
      peligro: true,
      onPress: () =>
        Alert.alert('Ocultar producto', 'Saldrá del catálogo y avisaremos a la tienda.', [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Ocultar',
            style: 'destructive',
            onPress: async () => {
              try {
                await ocultarProducto(producto.id);
                Alert.alert('Listo', 'Producto oculto.');
                onOculto?.();
              } catch (e) {
                Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo ocultar.');
              }
            },
          },
        ]),
    });
  }
  return acciones;
}
