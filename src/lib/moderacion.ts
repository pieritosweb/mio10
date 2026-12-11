import type { Enums } from '@/types/database';

import { supabase } from './supabase';

export type TipoReporte = Enums<'tipo_reporte'>;

export const MOTIVOS_REPORTE = [
  'Estafa o fraude',
  'Planta prohibida o especie protegida',
  'No es lo que se describe',
  'Contenido ofensivo o inapropiado',
  'Spam',
  'Otro',
];

/** Los admins revisan los reportes desde el panel admin de la app (Panel > Reportes). */
export async function reportar(tipo: TipoReporte, objetivo: string, motivo: string) {
  const { error } = await supabase.from('reportes').insert({ tipo, objetivo, motivo });
  // 23505: ya tenía un reporte abierto sobre esto; para la app cuenta como reportado.
  if (error && error.code !== '23505') throw new Error('No pudimos enviar el reporte. Intenta de nuevo.');
}

export const claveReporte = (tipo: TipoReporte, objetivo: string) => `${tipo}:${objetivo}`;

/** Reportes míos que siguen abiertos, como claves `tipo:objetivo`. */
export async function misReportesAbiertos() {
  const { data } = await supabase.from('reportes').select('tipo, objetivo').eq('estado', 'abierto');
  return new Set((data ?? []).map((r) => claveReporte(r.tipo, r.objetivo)));
}

/** Ids de los usuarios que bloqueé. */
export async function idsQueBloquee() {
  const { data } = await supabase.from('bloqueos').select('bloqueado');
  return new Set((data ?? []).map((b) => b.bloqueado));
}

export async function bloquear(usuarioId: string) {
  const { error } = await supabase.from('bloqueos').insert({ bloqueado: usuarioId });
  if (!error || error.code === '23505') return; // 23505: ya estaba bloqueado.
  // P0001: regla de negocio de la base (p. ej. comprador con pedidos pagados).
  throw new Error(error.code === 'P0001' ? error.message : 'No pudimos bloquear. Intenta de nuevo.');
}

export async function desbloquear(usuarioId: string) {
  const { error } = await supabase.from('bloqueos').delete().eq('bloqueado', usuarioId);
  if (error) throw new Error('No pudimos desbloquear. Intenta de nuevo.');
}

/**
 * Usuarios que bloqueé. La RLS no deja ver perfiles ajenos, así que el nombre
 * se toma de su tienda si tiene una visible.
 */
export async function listarBloqueados() {
  const { data, error } = await supabase.from('bloqueos').select('bloqueado, creado_en');
  if (error) throw error;
  const ids = data.map((b) => b.bloqueado);
  const { data: tiendas } = ids.length
    ? await supabase.from('tiendas').select('dueno, nombre').in('dueno', ids)
    : { data: [] };
  const nombres = new Map((tiendas ?? []).map((t) => [t.dueno, t.nombre]));
  return data.map((b) => ({ id: b.bloqueado, nombre: nombres.get(b.bloqueado) ?? 'Usuario bloqueado' }));
}

export type Bloqueado = Awaited<ReturnType<typeof listarBloqueados>>[number];

/**
 * Borra la cuenta: primero las fotos de la tienda (Storage no se puede limpiar desde SQL),
 * luego la RPC que borra el usuario y cierra la sesión.
 */
export async function borrarMiCuenta(uid: string) {
  const { data: tienda } = await supabase.from('tiendas').select('id').eq('dueno', uid).maybeSingle();
  if (tienda) {
    // Misma regla que la RPC, pero antes de borrar fotos para no dejar la tienda a medias.
    const { count } = await supabase
      .from('ordenes')
      .select('id', { count: 'exact', head: true })
      .eq('tienda', tienda.id)
      .in('estado', ['en_validacion', 'pagado']);
    if (count) {
      throw new Error('Tienes pedidos en validación o pagados sin enviar. Resuélvelos antes de borrar tu cuenta.');
    }
    // Fotos públicas de la tienda y documentos de identidad (DNI, selfie).
    for (const bucket of ['fotos', 'identidad'] as const) {
      const { data: archivos } = await supabase.storage.from(bucket).list(tienda.id, { limit: 1000 });
      if (archivos?.length) {
        await supabase.storage.from(bucket).remove(archivos.map((a) => `${tienda.id}/${a.name}`));
      }
    }
  }
  // Foto de avatar propia (los avatares de la app no se suben).
  const { data: avatares } = await supabase.storage.from('avatares').list(uid, { limit: 100 });
  if (avatares?.length) await supabase.storage.from('avatares').remove(avatares.map((a) => `${uid}/${a.name}`));
  const { error } = await supabase.rpc('borrar_mi_cuenta');
  if (error) throw new Error(error.message);
  await supabase.auth.signOut();
}
