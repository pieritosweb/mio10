import { supabase } from './supabase';

/**
 * Pedidos que esperan una acción del usuario (los de etiqueta amarilla):
 * - compras: el comprador debe pagar y subir el voucher (pendiente_pago);
 * - ventas: la tienda debe validar el voucher (en_validacion) o enviar (pagado).
 */
export async function contarPorAtender(uid: string) {
  const [compras, ventas, tiendas] = await Promise.all([
    supabase
      .from('ordenes')
      .select('id', { count: 'exact', head: true })
      .eq('comprador', uid)
      .eq('estado', 'pendiente_pago'),
    supabase
      .from('ordenes')
      .select('id, tiendas!inner(dueno)', { count: 'exact', head: true })
      .eq('tiendas.dueno', uid)
      .in('estado', ['en_validacion', 'pagado']),
    supabase.from('tiendas').select('id', { count: 'exact', head: true }).eq('dueno', uid),
  ]);
  if (compras.error) throw compras.error;
  if (ventas.error) throw ventas.error;
  return { compras: compras.count ?? 0, ventas: ventas.count ?? 0, tieneTienda: (tiendas.count ?? 0) > 0 };
}

// Las pantallas de pedidos avisan al recargar, para que los contadores no queden atrasados.
const oyentes = new Set<() => void>();

export function avisarCambioPedidos() {
  oyentes.forEach((o) => o());
}

export function alCambiarPedidos(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}
