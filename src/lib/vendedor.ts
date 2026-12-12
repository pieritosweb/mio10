import type { TablesInsert, TablesUpdate } from '@/types/database';
import { CATEGORIAS_PLANTAS } from '@/lib/categorias';
import { avisarCambioPedidos } from '@/lib/porAtender';

import { supabase } from './supabase';

// Tienda ----------------------------------------------------------------------

// WhatsApp y titular del Yape no se leen directo de la tabla (ver contactoTienda).
const COLUMNAS_TIENDA =
  'id, dueno, nombre, logo_path, descripcion, ciudad, estado, ruc_verificado, motivo_suspension, creado_en, actualizado_en, envios_defecto, politicas_defecto';

/**
 * WhatsApp (también Yape/Plin) y titular de una tienda. La base solo los entrega al dueño,
 * a un admin o a un comprador con un pedido en esa tienda; a los demás, vacíos.
 */
export async function contactoTienda(tiendaId: string) {
  const { data, error } = await supabase.rpc('contacto_tienda', { p_tienda: tiendaId });
  if (error) throw error;
  const fila = data?.[0];
  return { whatsapp: fila?.whatsapp ?? null, yape_titular: fila?.yape_titular ?? null };
}

export async function obtenerMiTienda(uid: string) {
  const { data, error } = await supabase.from('tiendas').select(COLUMNAS_TIENDA).eq('dueno', uid).maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { ...data, ...(await contactoTienda(data.id)) };
}

export type Tienda = NonNullable<Awaited<ReturnType<typeof obtenerMiTienda>>>;
export type DatosTienda = Pick<
  TablesInsert<'tiendas'>,
  | 'nombre'
  | 'descripcion'
  | 'ciudad'
  | 'whatsapp'
  | 'yape_titular'
  | 'logo_path'
  | 'envios_defecto'
  | 'politicas_defecto'
>;

export async function crearTienda(datos: DatosTienda) {
  const { data, error } = await supabase.from('tiendas').insert(datos).select(COLUMNAS_TIENDA).single();
  if (error) throw new Error(mensajeTienda(error.message));
  return { ...data, whatsapp: datos.whatsapp ?? null, yape_titular: datos.yape_titular ?? null };
}

export async function actualizarTienda(id: string, datos: Partial<DatosTienda>) {
  const { error } = await supabase.from('tiendas').update(datos).eq('id', id);
  if (error) throw new Error(mensajeTienda(error.message));
}

function mensajeTienda(m: string) {
  if (m.includes('tiendas_dueno_key')) return 'Ya tienes una tienda registrada.';
  if (m.includes('tiendas_whatsapp_unico')) return 'Ese WhatsApp ya lo usa otra tienda.';
  if (m.includes('whatsapp')) return 'El WhatsApp no es válido.';
  return 'No pudimos guardar la tienda. Revisa los datos.';
}

/** 9 dígitos que empiezan con 9 → +51XXXXXXXXX. */
export function normalizarWhatsApp(texto: string) {
  const d = texto.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '');
  return /^9\d{8}$/.test(d) ? `+51${d}` : null;
}

// Productos -------------------------------------------------------------------

export const CATEGORIAS = CATEGORIAS_PLANTAS.map((c) => c.nombre);

export async function listarMisProductos(tiendaId: string) {
  const { data, error } = await supabase
    .from('productos')
    .select('id, titulo, precio, stock, estado, fotos, categoria, publica_en, oculto_por_admin')
    .eq('tienda', tiendaId)
    // Los archivados no se listan, salvo los que ocultó un admin (para que la tienda sepa cuáles son).
    .or('estado.neq.archivado,oculto_por_admin.eq.true')
    .order('creado_en', { ascending: false });
  if (error) throw error;
  return data;
}

export type MiProducto = Awaited<ReturnType<typeof listarMisProductos>>[number];

export async function obtenerMiProducto(id: string) {
  const { data, error } = await supabase.from('productos').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export type DatosProducto = Pick<
  TablesUpdate<'productos'>,
  | 'titulo'
  | 'descripcion'
  | 'politicas_envio'
  | 'envios'
  | 'categoria'
  | 'fotos'
  | 'precio'
  | 'stock'
  | 'estado'
  | 'publica_en'
>;

export async function guardarProducto(tiendaId: string, id: string | null, datos: DatosProducto) {
  const { error } = id
    ? await supabase.from('productos').update(datos).eq('id', id)
    : await supabase
        .from('productos')
        .insert({ ...datos, tienda: tiendaId, tipo: 'fijo', titulo: datos.titulo!, precio: datos.precio! });
  if (error) throw new Error(mensajeProducto(error));
}

/** Los avisos de la base (drop sin foto, producto oculto…) se muestran tal cual. */
function mensajeProducto(error: { code?: string; message: string }) {
  return error.code === 'P0001' ? error.message : 'No pudimos guardar el producto. Revisa los datos.';
}

/** Fila de la carga en lote: lo mínimo para crear un borrador. */
export type FilaLote = { titulo: string; precio: number; stock: number; foto?: string; categoria: string | null };

/**
 * Crea varios borradores de una vez, con los envíos y políticas por defecto de la tienda.
 * Se completan y publican después, uno por uno.
 */
export async function crearBorradores(tienda: Tienda, filas: FilaLote[]) {
  const { error } = await supabase.from('productos').insert(
    filas.map((f) => ({
      tienda: tienda.id,
      tipo: 'fijo' as const,
      estado: 'borrador' as const,
      titulo: f.titulo,
      precio: f.precio,
      stock: f.stock,
      categoria: f.categoria,
      fotos: f.foto ? [f.foto] : [],
      envios: tienda.envios_defecto,
      politicas_envio: tienda.politicas_defecto,
    })),
  );
  if (error) throw new Error(mensajeProducto(error));
}

/** Se archiva en vez de borrar, para no romper el historial de órdenes. */
export async function archivarProducto(id: string) {
  const { error } = await supabase.from('productos').update({ estado: 'archivado' }).eq('id', id);
  if (error) throw new Error('No pudimos archivar el producto.');
}

// Pedidos recibidos -------------------------------------------------------------

export async function listarPedidosRecibidos(tiendaId: string) {
  const { data, error } = await supabase
    .from('ordenes')
    .select(
      'id, comprador, total, descuento, estado, direccion, voucher_path, tracking, pagar_antes, creado_en, perfiles!ordenes_comprador_fkey(nombre, telefono, avatar), orden_items(id, cantidad, precio_unitario, titulo, productos(titulo, fotos))',
    )
    .eq('tienda', tiendaId)
    .order('creado_en', { ascending: false });
  if (error) throw error;
  avisarCambioPedidos();
  return data;
}

export type PedidoRecibido = Awaited<ReturnType<typeof listarPedidosRecibidos>>[number];

/** URL temporal (10 min) para ver un voucher del bucket privado. */
export async function urlVoucher(ruta: string) {
  const { data, error } = await supabase.storage.from('vouchers').createSignedUrl(ruta, 600);
  if (error) throw new Error('No pudimos abrir el voucher.');
  return data.signedUrl;
}

export async function confirmarPago(ordenId: string) {
  const { error } = await supabase.rpc('confirmar_pago', { p_orden: ordenId });
  if (error) throw new Error(error.message);
}

export async function marcarEnviado(ordenId: string, tracking: string) {
  const { error } = await supabase.rpc('marcar_enviado', { p_orden: ordenId, p_tracking: tracking });
  if (error) throw new Error(error.message);
}

// Promociones -------------------------------------------------------------------

export async function obtenerPromo(tiendaId: string) {
  const { data, error } = await supabase
    .from('tiendas')
    .select('promo_texto, descuento_seguidores')
    .eq('id', tiendaId)
    .single();
  if (error) throw error;
  return data;
}

export async function guardarPromo(tiendaId: string, promo_texto: string, descuento_seguidores: number) {
  const { error } = await supabase
    .from('tiendas')
    .update({ promo_texto: promo_texto.trim() || null, descuento_seguidores })
    .eq('id', tiendaId);
  if (error) throw new Error('No pudimos guardar la promoción.');
}

// Estadísticas -----------------------------------------------------------------

export type Estadisticas = {
  pedidos: number;
  entregados: number;
  total: number;
  unidades: number;
  seguidores: number;
  seguidores_nuevos: number;
  vistas: number;
  favoritos: number;
  mas_vendidos: { producto: string | null; titulo: string; unidades: number; monto: number }[];
  mas_vistos: { producto: string; titulo: string; vistas: number }[];
};

/** Resumen de mi tienda entre dos fechas (null = sin límite; "hasta" es exclusivo). */
export async function misEstadisticas(desde: Date | null, hasta: Date | null) {
  const { data, error } = await supabase.rpc('mis_estadisticas', {
    p_desde: desde?.toISOString() ?? (null as unknown as string),
    p_hasta: hasta?.toISOString() ?? (null as unknown as string),
  });
  if (error) throw error;
  return data as unknown as Estadisticas;
}
