import { subirImagen, type ImagenLocal } from './archivos';

import { avisarCambioPedidos } from './porAtender';
import { formatoPrecio } from './productos';
import { supabase } from './supabase';
import { contactoTienda } from './vendedor';

export async function obtenerOrden(id: string) {
  const { data, error } = await supabase
    .from('ordenes')
    .select(
      'id, total, descuento, estado, direccion, voucher_path, pagar_antes, tracking, tienda_nombre, tiendas(id, nombre), orden_items(id, cantidad, precio_unitario, titulo, productos(id, titulo, fotos))',
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  avisarCambioPedidos();
  const contacto = data.tiendas ? await contactoTienda(data.tiendas.id) : null;
  return { ...data, tiendas: data.tiendas && { ...data.tiendas, ...contacto! } };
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
type ItemMensaje = {
  cantidad: number;
  precio_unitario: number;
  titulo?: string | null;
  productos: { titulo: string } | null;
};

/** Código corto del pedido para hablar de él (primeros 8 caracteres del id). */
export function codigoPedido(ordenId: string) {
  return `#${ordenId.slice(0, 8).toUpperCase()}`;
}

/**
 * Mensaje de WhatsApp sobre un pedido, con el detalle de productos, total y estado,
 * para que comprador y tienda sepan de qué pedido hablan.
 */
export function mensajePedido({
  saludo,
  ordenId,
  items,
  total,
  estado,
  direccion,
}: {
  saludo: string;
  ordenId: string;
  items: ItemMensaje[];
  total: number;
  estado: keyof typeof ETIQUETA_ESTADO;
  direccion?: string | null;
}) {
  const lineas = items.map(
    (i) =>
      `• ${i.cantidad} × ${i.productos?.titulo ?? i.titulo ?? 'Producto'} — ${formatoPrecio(i.precio_unitario * i.cantidad)}`,
  );
  return [
    saludo,
    '',
    `Pedido ${codigoPedido(ordenId)} en Mío 10 🌿`,
    ...lineas,
    `Total: ${formatoPrecio(total)}`,
    `Estado: ${ETIQUETA_ESTADO[estado]}`,
    ...(direccion ? [`Envío a: ${direccion}`] : []),
  ].join('\n');
}

/** Pedido cerrado sin venta: ya no se habilita el WhatsApp entre comprador y tienda. */
export function pedidoCerrado(estado: string) {
  return estado === 'vencido' || estado === 'cancelado' || estado === 'anulado';
}

export function enlaceWhatsApp(numero: string, mensaje: string) {
  return `https://wa.me/${numero.replace(/\D/g, '')}?text=${encodeURIComponent(mensaje)}`;
}

/** Mis compras, de la más reciente a la más antigua. */
export async function listarMisOrdenes(compradorId: string) {
  const { data, error } = await supabase
    .from('ordenes')
    .select(
      'id, total, estado, creado_en, tienda_nombre, tiendas(nombre), orden_items(id, cantidad, titulo, productos(titulo, fotos))',
    )
    .eq('comprador', compradorId)
    .order('creado_en', { ascending: false });
  if (error) throw error;
  avisarCambioPedidos();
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
  vencido: 'Vencido',
} as const;
