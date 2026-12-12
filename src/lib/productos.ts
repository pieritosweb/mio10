import { supabase } from './supabase';

const CAMPOS_FEED = 'id, titulo, precio, stock, fotos, categoria, tiendas!inner(id, nombre, dueno, estado)';

export const ORDENES_FEED = {
  recientes: 'Recientes',
  menor_precio: 'Menor precio',
  mayor_precio: 'Mayor precio',
} as const;

export type OrdenFeed = keyof typeof ORDENES_FEED;

/**
 * Feed de venta directa. La RLS ya limita a productos publicados o agotados de tiendas
 * aprobadas y oculta los de tiendas con bloqueo en cualquier dirección.
 */
export async function listarFeed({
  texto = '',
  orden = 'recientes',
  tiendas,
  categoria,
  excluirDueno,
}: { texto?: string; orden?: OrdenFeed; tiendas?: string[]; categoria?: string | null; excluirDueno?: string } = {}) {
  let consulta = supabase
    .from('productos')
    .select(CAMPOS_FEED)
    .eq('tipo', 'fijo')
    .eq('estado', 'publicado')
    // La RLS deja al dueño ver sus productos aunque su tienda no esté aprobada; el feed no.
    .eq('tiendas.estado', 'aprobada');

  // Solo de estas tiendas (las que sigue el usuario).
  if (tiendas) consulta = consulta.in('tienda', tiendas);
  if (categoria) consulta = consulta.eq('categoria', categoria);
  // El vendedor no ve sus propias plantas en el feed.
  if (excluirDueno) consulta = consulta.neq('tiendas.dueno', excluirDueno);

  // Cada palabra, en cualquier orden y sin tildes, debe estar en el título o la descripción
  // (columna "busqueda", normalizada en la base).
  for (const palabra of palabrasBusqueda(texto)) consulta = consulta.ilike('busqueda', `%${palabra}%`);

  if (orden === 'recientes') consulta = consulta.order('creado_en', { ascending: false });
  else
    consulta = consulta
      .order('precio', { ascending: orden === 'menor_precio' })
      .order('creado_en', { ascending: false });

  const { data, error } = await consulta.limit(50);
  if (error) throw error;
  return data;
}

/** Minúsculas, sin tildes ni comodines de SQL, separado en palabras. */
export function palabrasBusqueda(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[%_\\]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6);
}

export type ProductoFeed = Awaited<ReturnType<typeof listarFeed>>[number];

/** Tiendas aprobadas para Inicio, con fotos de sus últimas plantas como portada. */
export async function listarTiendasDestacadas() {
  const { data, error } = await supabase
    .from('tiendas')
    .select(
      'id, dueno, nombre, logo_path, ciudad, ruc_verificado, calificacion, num_resenas, num_ventas, num_seguidores, creado_en, promo_texto, descuento_seguidores, productos(fotos)',
    )
    .eq('estado', 'aprobada')
    .eq('productos.estado', 'publicado')
    .order('creado_en', { referencedTable: 'productos', ascending: false })
    .limit(2, { referencedTable: 'productos' })
    .order('creado_en', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export type TiendaDestacada = Awaited<ReturnType<typeof listarTiendasDestacadas>>[number];

/** Buscador general: tiendas y plantas cuyo texto contiene todas las palabras, sin tildes. */
export async function buscarTodo(texto: string) {
  const palabras = palabrasBusqueda(texto);
  if (palabras.length === 0) return { tiendas: [], plantas: [] };
  let tiendas = supabase.from('tiendas').select('id, nombre, logo_path, ciudad').eq('estado', 'aprobada');
  for (const p of palabras) tiendas = tiendas.ilike('busqueda', `%${p}%`);
  const [t, plantas] = await Promise.all([
    tiendas.order('nombre').limit(12),
    listarFeed({ texto }).then((l) => l.slice(0, 20)),
  ]);
  if (t.error) throw t.error;
  return { tiendas: t.data, plantas };
}

/** Perfil público de una tienda (la RLS solo deja ver las aprobadas, la propia o, a un admin, todas). */
export async function obtenerTienda(id: string) {
  const { data, error } = await supabase
    .from('tiendas')
    .select(
      'id, nombre, logo_path, descripcion, ciudad, dueno, estado, ruc_verificado, num_seguidores, num_resenas, calificacion, num_ventas, promo_texto, descuento_seguidores',
    )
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
    .select(
      'id, titulo, descripcion, politicas_envio, envios, precio, stock, fotos, categoria, tipo, estado, publica_en, oculto_por_admin, tiendas(id, nombre, ciudad, dueno, ruc_verificado, logo_path, num_seguidores, num_resenas, calificacion, num_ventas, promo_texto, descuento_seguidores)',
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Drops programados que aún no salen, del más próximo al más lejano. */
export async function listarProximosDrops() {
  const { data, error } = await supabase
    .from('productos')
    .select(`${CAMPOS_FEED}, publica_en`)
    .eq('estado', 'borrador')
    .not('publica_en', 'is', null)
    .gt('publica_en', new Date().toISOString())
    .eq('tiendas.estado', 'aprobada')
    .order('publica_en')
    .limit(20);
  if (error) throw error;
  return data;
}

export type ProximoDrop = Awaited<ReturnType<typeof listarProximosDrops>>[number];

export type ProductoDetalle = NonNullable<Awaited<ReturnType<typeof obtenerProducto>>>;

/** ¡Mío! en venta directa: resta stock y crea la orden. Devuelve el id de la orden. */
export async function comprar(productoId: string, cantidad = 1) {
  const { data, error } = await supabase.rpc('comprar', { p_producto: productoId, p_cantidad: cantidad });
  if (error) throw new Error(error.message);
  return data;
}

/** Una orden con varios productos de una tienda; todo o nada en la base. */
export async function comprarCarrito(items: { producto: string; cantidad: number }[]) {
  const { data, error } = await supabase.rpc('comprar_carrito', { p_items: items });
  if (error) throw new Error(error.message);
  return data;
}

/** Precio, stock y estado actuales de los productos del carrito (la RLS oculta los que ya no se ven). */
export async function productosCarrito(ids: string[]) {
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from('productos')
    .select('id, titulo, precio, stock, estado, fotos, tiendas!inner(id, nombre, estado)')
    .in('id', ids);
  if (error) throw error;
  return data;
}

/** Las fotos se guardan como rutas del bucket "fotos"; también acepta URLs completas. */
/** Suma una vista al detalle (no cuenta si es la tienda mirando lo suyo). Sin red, se pierde y ya. */
export function registrarVista(producto: string) {
  supabase.rpc('registrar_vista', { p_producto: producto }).then(({ error }) => error && console.warn(error));
}

export function urlFoto(ruta: string | undefined) {
  if (!ruta) return null;
  if (ruta.startsWith('http')) return ruta;
  return supabase.storage.from('fotos').getPublicUrl(ruta).data.publicUrl;
}

export function formatoPrecio(soles: number) {
  return `S/ ${Number(soles).toFixed(2)}`;
}
