import { supabase } from '@/lib/supabase';

// Seguir tiendas -------------------------------------------------------------------

/** Ids de las tiendas que sigue el usuario (vacío si no tiene sesión). */
export async function misSeguidos() {
  const { data, error } = await supabase.from('seguidos').select('tienda');
  if (error) throw error;
  return data.map((s) => s.tienda);
}

export async function seguir(tienda: string) {
  const { error } = await supabase.from('seguidos').insert({ tienda });
  // Ya la seguía (doble toque): no es un error para el usuario.
  if (error && error.code !== '23505') throw new Error('No pudimos seguir esta tienda.');
}

export async function dejarDeSeguir(tienda: string) {
  const { error } = await supabase.from('seguidos').delete().eq('tienda', tienda);
  if (error) throw new Error('No pudimos dejar de seguir esta tienda.');
}

// Reseñas --------------------------------------------------------------------------

export async function listarResenas(tienda: string, cantidad = 20) {
  const { data, error } = await supabase
    .from('resenas')
    .select('id, autor_nombre, autor_avatar, estrellas, comentario, creado_en')
    .eq('tienda', tienda)
    .order('creado_en', { ascending: false })
    .limit(cantidad);
  if (error) throw error;
  return data;
}

export type Resena = Awaited<ReturnType<typeof listarResenas>>[number];

export async function miResena(orden: string) {
  const { data, error } = await supabase
    .from('resenas')
    .select('estrellas, comentario')
    .eq('orden', orden)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function resenarOrden(orden: string, estrellas: number, comentario: string) {
  const { error } = await supabase.rpc('resenar_orden', {
    p_orden: orden,
    p_estrellas: estrellas,
    p_comentario: comentario,
  });
  if (error) throw new Error(error.message);
}

// Cerrar tienda --------------------------------------------------------------------

/**
 * Cierra la tienda del usuario: valida en la base, borra sus fotos y documentos de
 * identidad (Storage solo lo permite mientras la tienda existe) y luego la borra.
 */
export async function cerrarMiTienda(tiendaId: string) {
  const validar = await supabase.rpc('cerrar_mi_tienda', { p_solo_validar: true });
  if (validar.error) throw new Error(validar.error.message);

  for (const bucket of ['fotos', 'identidad']) {
    const rutas = await listarArchivos(bucket, tiendaId);
    if (rutas.length > 0) {
      const { error } = await supabase.storage.from(bucket).remove(rutas);
      if (error) console.warn('cerrarMiTienda', bucket, error.message);
    }
  }

  const { error } = await supabase.rpc('cerrar_mi_tienda', { p_solo_validar: false });
  if (error) throw new Error(error.message);
}

/** Todas las rutas bajo la carpeta de la tienda (Storage lista un nivel a la vez). */
async function listarArchivos(bucket: string, carpeta: string): Promise<string[]> {
  const { data, error } = await supabase.storage.from(bucket).list(carpeta, { limit: 1000 });
  if (error || !data) return [];
  const rutas: string[] = [];
  for (const item of data) {
    const ruta = `${carpeta}/${item.name}`;
    // Las carpetas vienen sin id.
    if (item.id) rutas.push(ruta);
    else rutas.push(...(await listarArchivos(bucket, ruta)));
  }
  return rutas;
}

/** Si ya usé el descuento de seguidor de esta tienda (uno por persona y tienda). */
export async function descuentoUsado(tiendaId: string) {
  const { data } = await supabase.from('descuentos_usados').select('tienda').eq('tienda', tiendaId).maybeSingle();
  return !!data;
}
