import type { TablesInsert, TablesUpdate } from '@/types/database';

import { supabase } from './supabase';

// Tienda ----------------------------------------------------------------------

export async function obtenerMiTienda(uid: string) {
  const { data, error } = await supabase.from('tiendas').select('*').eq('dueno', uid).maybeSingle();
  if (error) throw error;
  return data;
}

export type Tienda = NonNullable<Awaited<ReturnType<typeof obtenerMiTienda>>>;
export type DatosTienda = Pick<
  TablesInsert<'tiendas'>,
  'nombre' | 'descripcion' | 'ciudad' | 'whatsapp' | 'logo_path'
>;

export async function crearTienda(datos: DatosTienda) {
  const { data, error } = await supabase.from('tiendas').insert(datos).select().single();
  if (error) throw new Error(mensajeTienda(error.message));
  return data;
}

export async function actualizarTienda(id: string, datos: Partial<DatosTienda>) {
  const { error } = await supabase.from('tiendas').update(datos).eq('id', id);
  if (error) throw new Error(mensajeTienda(error.message));
}

function mensajeTienda(m: string) {
  if (m.includes('tiendas_dueno_key')) return 'Ya tienes una tienda registrada.';
  if (m.includes('whatsapp')) return 'El WhatsApp no es válido.';
  return 'No pudimos guardar la tienda. Revisa los datos.';
}

/** 9 dígitos que empiezan con 9 → +51XXXXXXXXX. */
export function normalizarWhatsApp(texto: string) {
  const d = texto.replace(/\D/g, '').replace(/^51(?=9\d{8}$)/, '');
  return /^9\d{8}$/.test(d) ? `+51${d}` : null;
}

// Productos -------------------------------------------------------------------

export const CATEGORIAS = ['Aráceas', 'Suculentas', 'Cactus', 'Calatheas', 'Helechos', 'Hoyas', 'Otras'];

export async function listarMisProductos(tiendaId: string) {
  const { data, error } = await supabase
    .from('productos')
    .select('id, titulo, precio, stock, estado, fotos, categoria')
    .eq('tienda', tiendaId)
    .neq('estado', 'archivado')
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
  'titulo' | 'descripcion' | 'categoria' | 'fotos' | 'precio' | 'stock' | 'estado'
>;

export async function guardarProducto(tiendaId: string, id: string | null, datos: DatosProducto) {
  const { error } = id
    ? await supabase.from('productos').update(datos).eq('id', id)
    : await supabase
        .from('productos')
        .insert({ ...datos, tienda: tiendaId, tipo: 'fijo', titulo: datos.titulo!, precio: datos.precio! });
  if (error) throw new Error('No pudimos guardar el producto. Revisa los datos.');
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
      'id, comprador, total, estado, direccion, voucher_path, tracking, pagar_antes, creado_en, perfiles(nombre, telefono), orden_items(id, cantidad, productos(titulo, fotos))',
    )
    .eq('tienda', tiendaId)
    .order('creado_en', { ascending: false });
  if (error) throw error;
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
