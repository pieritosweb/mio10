import { supabase } from './supabase';

const CAMPOS_FEED = 'id, titulo, precio, stock, fotos, categoria, tiendas(id, nombre, dueno)';

/** Feed de venta directa. La RLS ya limita a productos publicados o agotados de tiendas aprobadas. */
export async function listarFeed() {
  const [productos, bloqueados] = await Promise.all([
    supabase
      .from('productos')
      .select(CAMPOS_FEED)
      .eq('tipo', 'fijo')
      .eq('estado', 'publicado')
      .order('creado_en', { ascending: false })
      .limit(50),
    idsBloqueados(),
  ]);
  if (productos.error) throw productos.error;
  // Oculta tiendas de usuarios que bloqueé.
  return productos.data.filter((p) => !p.tiendas || !bloqueados.has(p.tiendas.dueno));
}

export type ProductoFeed = Awaited<ReturnType<typeof listarFeed>>[number];

export async function obtenerProducto(id: string) {
  const { data, error } = await supabase
    .from('productos')
    .select('id, titulo, descripcion, precio, stock, fotos, categoria, tipo, estado, tiendas(id, nombre, ciudad, dueno)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type ProductoDetalle = NonNullable<Awaited<ReturnType<typeof obtenerProducto>>>;

/** ¡Mío! en venta directa: resta stock y crea la orden. Devuelve el id de la orden. */
export async function comprar(productoId: string) {
  const { data, error } = await supabase.rpc('comprar', { p_producto: productoId });
  if (error) throw new Error(error.message);
  return data;
}

async function idsBloqueados() {
  const { data } = await supabase.from('bloqueos').select('bloqueado');
  return new Set((data ?? []).map((b) => b.bloqueado));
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
