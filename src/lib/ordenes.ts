import { subirImagen, type ImagenLocal } from './archivos';

import { supabase } from './supabase';

export async function obtenerOrden(id: string) {
  const { data, error } = await supabase
    .from('ordenes')
    .select(
      'id, total, estado, direccion, voucher_path, pagar_antes, tracking, tiendas(id, nombre, whatsapp), orden_items(id, cantidad, precio_unitario, productos(id, titulo, fotos))',
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type Orden = NonNullable<Awaited<ReturnType<typeof obtenerOrden>>>;

/** Sube la captura del voucher a vouchers/{orden}/... y devuelve la ruta. */
export function subirVoucher(ordenId: string, imagen: ImagenLocal) {
  return subirImagen('vouchers', ordenId, imagen);
}

export async function registrarPago(ordenId: string, direccion: string, voucherPath: string) {
  const { error } = await supabase.rpc('registrar_pago', {
    p_orden: ordenId,
    p_direccion: direccion,
    p_voucher_path: voucherPath,
  });
  if (error) throw new Error(error.message);
}

/** Comprador: confirma que recibió su planta (en camino → entregado). */
export async function confirmarEntrega(ordenId: string) {
  const { error } = await supabase.rpc('confirmar_entrega', { p_orden: ordenId });
  if (error) throw new Error(error.message);
}

export async function cancelarOrden(ordenId: string) {
  const { error } = await supabase.rpc('cancelar_orden', { p_orden: ordenId });
  if (error) throw new Error(error.message);
}

/** Enlace de WhatsApp a partir del número de la tienda (+51...). */
export function enlaceWhatsApp(numero: string, mensaje: string) {
  return `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;
}

/** Mis compras, de la más reciente a la más antigua. */
export async function listarMisOrdenes(compradorId: string) {
  const { data, error } = await supabase
    .from('ordenes')
    .select('id, total, estado, creado_en, tiendas(nombre), orden_items(productos(titulo, fotos))')
    .eq('comprador', compradorId)
    .order('creado_en', { ascending: false });
  if (error) throw error;
  return data;
}

export type OrdenResumen = Awaited<ReturnType<typeof listarMisOrdenes>>[number];

export const ETIQUETA_ESTADO = {
  pendiente_pago: 'Espera pago',
  en_validacion: 'En validación',
  pagado: 'Pagado',
  enviado: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
  anulado: 'Anulado',
} as const;
