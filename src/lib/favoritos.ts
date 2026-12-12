import { useEffect, useSyncExternalStore } from 'react';

import { useAuth } from './auth';
import { supabase } from './supabase';

// Ids de las plantas que el usuario guardó, compartidos por todas las pantallas (corazones del feed,
// tienda, detalle y Mis favoritos). Se cargan una vez por sesión y se actualizan al tocar ❤️.
let ids = new Set<string>();
let deUsuario: string | null = null;
const oyentes = new Set<() => void>();

function emitir(nuevos: Set<string>) {
  ids = nuevos;
  oyentes.forEach((o) => o());
}

function suscribir(oyente: () => void) {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

async function cargar(uid: string) {
  deUsuario = uid;
  const { data, error } = await supabase.from('favoritos').select('producto');
  if (error) throw error;
  if (deUsuario === uid) emitir(new Set(data.map((f) => f.producto)));
}

/** Ids guardados del usuario actual (vacío sin sesión). */
export function useFavoritos() {
  const { session } = useAuth();
  const uid = session?.user.id ?? null;
  useEffect(() => {
    if (!uid) {
      deUsuario = null;
      if (ids.size) emitir(new Set());
    } else if (deUsuario !== uid) {
      cargar(uid).catch(console.warn);
    }
  }, [uid]);
  const actuales = useSyncExternalStore(suscribir, () => ids);
  return uid ? actuales : new Set<string>();
}

/** Guarda o quita la planta. Cambia al instante y, si la base falla, vuelve atrás. */
export async function alternarFavorito(producto: string) {
  const antes = ids;
  const guardar = !antes.has(producto);
  const nuevos = new Set(antes);
  if (guardar) nuevos.add(producto);
  else nuevos.delete(producto);
  emitir(nuevos);

  const { error } = guardar
    ? await supabase.from('favoritos').insert({ producto })
    : await supabase.from('favoritos').delete().eq('producto', producto);
  if (error) {
    emitir(antes);
    throw error;
  }
  return guardar;
}

/** Plantas guardadas, de la más reciente a la más antigua (las ocultas o bloqueadas no vienen). */
export async function listarFavoritos() {
  const { data, error } = await supabase
    .from('favoritos')
    .select('creado_en, productos(id, titulo, precio, stock, fotos, categoria, estado, tiendas!inner(id, nombre, dueno, estado))')
    .order('creado_en', { ascending: false });
  if (error) throw error;
  return data.flatMap((f) => (f.productos ? [f.productos] : []));
}

export type ProductoFavorito = Awaited<ReturnType<typeof listarFavoritos>>[number];
