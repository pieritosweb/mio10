import { supabase } from './supabase';

const CAMPOS_FEED = 'id, titulo, precio, stock, fotos, categoria, tiendas!inner(id, nombre, dueno, estado)';

/**
 * Feed de venta directa. La RLS ya limita a productos publicados o agotados de tiendas
 * aprobadas y oculta los de tiendas con bloqueo en cualquier dirección.
 */
export async function listarFeed() {
  const { data, error } = await supabase
    .from('productos')
    .select(CAMPOS_FEED)
    .eq('tipo', 'fijo')
    .eq('estado', 'publicado')
    // La RLS deja al dueño ver sus productos aunque su tienda no esté aprobada; el feed no.
    .eq('tiendas.estado', 'aprobada')
    .order('creado_en', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data;
}

export type ProductoFeed = Awaited<ReturnType<typeof listarFeed>>[number];

/** Perfil público de una tienda (la RLS solo deja ver las aprobadas, la propia o, a un admin, todas). */
export async function obtenerTienda(id: string) {
  const { data, error } = await supabase
    .from('tiendas')
    .select('id, nombre, logo_path, descripcion, ciudad, whatsapp, dueno, estado, ruc_verificado')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type TiendaPublica = NonNullable<Awaited<ReturnType<typeof obtenerTienda>>>;

/** Catálogo de una tienda: mismos campos que el feed para reutilizar la tarjeta. */
export async function listarProductosTienda(tiendaId: string) {
  const { data, error } = await supabase
    .from('productos')
    .select(CAMPOS_FEED)
    .eq('tienda', tiendaId)
    .eq('tipo', 'fijo')
    .eq('estado', 'publicado')
    .order('creado_en', { ascending: false });
  if (error) throw error;
  return data;
}

/** true si hay un bloqueo entre el usuario y el otro, en cualquier dirección. */
export async function hayBloqueo(otro: string) {
  const { data, error } = await supabase.rpc('hay_bloqueo', { p_otro: otro });
  if (error) throw error;
  return !!data;
}

export async function obtenerProducto(id: string) {
  const { data, error } = await supabase
    .from('productos')
    .select('id, titulo, descripcion, precio, stock, fotos, categoria, tipo, estado, tiendas(id, nombre, ciudad, dueno, ruc_verificado)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type ProductoDetalle = NonNullable<Awaited<ReturnType<typeof obtenerProducto>>>;

/** ¡Mío! en venta directa: resta stock y crea la orden. Devuelve el id de la orden. */
export async function comprar(productoId: string, cantidad = 1) {
  const { data, error } = await supabase.rpc('comprar', { p_producto: productoId, p_cantidad: cantidad });
  if (error) throw new Error(error.message);
  return data;
}

/** Las fotos se guardan como rutas del bucket "fotos"; también acepta URLs completas. */
export function urlFoto(ruta: string | undefined) {
  if (!ruta) return null;
  if (ruta.startsWith('http')) return ruta;
  return supabase.storage.from('fotos').getPublicUrl(ruta).data.publicUrl;
}

export function formatoPrecio(soles: number) {
  return `S/ ${Number(soles).toFixed(2)}`;
}
