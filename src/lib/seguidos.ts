import { useEffect, useSyncExternalStore } from 'react';

import { useAuth } from './auth';
import { dejarDeSeguir, descuentoUsado, misSeguidos, seguir } from './social';

// Tiendas que sigue el usuario, compartidas por todas las pantallas (tarjetas de Inicio,
// detalle del producto, perfil de la tienda). Se cargan una vez por sesión.
let ids = new Set<string>();
let deUsuario: string | null = null;
const oyentes = new Set<() => void>();
const VACIO = new Set<string>();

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

/** Vuelve a leer de la base (por ejemplo, al refrescar Inicio). */
export async function recargarSeguidos(uid: string) {
  deUsuario = uid;
  const lista = await misSeguidos();
  if (deUsuario === uid) emitir(new Set(lista));
  return lista;
}

export function useSeguidos() {
  const { session } = useAuth();
  const uid = session?.user.id ?? null;
  useEffect(() => {
    if (!uid) {
      deUsuario = null;
      if (ids.size) emitir(new Set());
    } else if (deUsuario !== uid) {
      recargarSeguidos(uid).catch(console.warn);
    }
  }, [uid]);
  const actuales = useSyncExternalStore(suscribir, () => ids);
  return uid ? actuales : VACIO;
}

// Aviso emergente del beneficio por seguir (lo muestra AvisoBeneficio en el layout raíz).
export type Beneficio = { tienda: string; nombre: string; descuento: number; mensaje: string | null };
const oyentesBeneficio = new Set<(b: Beneficio) => void>();

export function alMostrarBeneficio(oyente: (b: Beneficio) => void) {
  oyentesBeneficio.add(oyente);
  return () => {
    oyentesBeneficio.delete(oyente);
  };
}

/** Descuento de seguidor que se perdería al dejar de seguir (0 si no hay o ya lo usó). */
export async function beneficioEnJuego(tienda: { id: string; descuento?: number }) {
  if (!tienda.descuento) return 0;
  return (await descuentoUsado(tienda.id)) ? 0 : tienda.descuento;
}

/**
 * Sigue o deja de seguir. Cambia al instante y, si la base falla, vuelve atrás.
 * Al empezar a seguir, si la tienda da descuento a seguidores y aún no lo usó, avisa el beneficio
 * (y devuelve conBeneficio, para no mostrar además el aviso corto).
 */
export async function alternarSeguir(tienda: {
  id: string;
  nombre: string;
  descuento?: number;
  mensaje?: string | null;
}) {
  const antes = ids;
  const sigue = !antes.has(tienda.id);
  const nuevos = new Set(antes);
  if (sigue) nuevos.add(tienda.id);
  else nuevos.delete(tienda.id);
  emitir(nuevos);
  try {
    if (sigue) await seguir(tienda.id);
    else await dejarDeSeguir(tienda.id);
  } catch (e) {
    emitir(antes);
    throw e;
  }
  const descuento = sigue ? await beneficioEnJuego(tienda) : 0;
  if (descuento > 0) {
    const b: Beneficio = { tienda: tienda.id, nombre: tienda.nombre, descuento, mensaje: tienda.mensaje ?? null };
    oyentesBeneficio.forEach((o) => o(b));
  }
  return { sigue, conBeneficio: descuento > 0 };
}
