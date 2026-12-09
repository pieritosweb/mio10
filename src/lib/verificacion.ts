import type { Enums } from '@/types/database';

import { subirImagen, type ImagenLocal } from './archivos';
import { supabase } from './supabase';

export type EstadoVerificacion = Enums<'estado_verificacion'>;

// Vendedor --------------------------------------------------------------------

export async function obtenerMiVerificacion(tiendaId: string) {
  const { data, error } = await supabase
    .from('verificaciones')
    .select('estado, motivo_rechazo, nombre_completo, dni, ruc, creado_en')
    .eq('tienda', tiendaId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type MiVerificacion = NonNullable<Awaited<ReturnType<typeof obtenerMiVerificacion>>>;

export type DatosVerificacion = {
  nombreCompleto: string;
  dni: string;
  ruc: string;
  frente: ImagenLocal;
  reverso: ImagenLocal;
  selfie: ImagenLocal;
};

/** Sube las 3 fotos al bucket privado "identidad" y envía la solicitud. */
export async function enviarVerificacion(tiendaId: string, d: DatosVerificacion) {
  const [frente, reverso, selfie] = await Promise.all([
    subirImagen('identidad', tiendaId, d.frente),
    subirImagen('identidad', tiendaId, d.reverso),
    subirImagen('identidad', tiendaId, d.selfie),
  ]);
  const { error } = await supabase.rpc('enviar_verificacion', {
    p_nombre_completo: d.nombreCompleto,
    p_dni: d.dni,
    p_ruc: d.ruc,
    p_dni_frente_path: frente,
    p_dni_reverso_path: reverso,
    p_selfie_path: selfie,
  });
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'No pudimos enviar tu verificación.');
}

export const dniValido = (dni: string) => /^\d{8}$/.test(dni);
export const rucValido = (ruc: string) => /^(10|20)\d{9}$/.test(ruc);

// Admin -----------------------------------------------------------------------

export async function soyAdmin(uid: string) {
  const { data } = await supabase.from('perfiles').select('rol').eq('id', uid).maybeSingle();
  return data?.rol === 'admin';
}

export async function listarSolicitudes(estado: EstadoVerificacion) {
  const { data, error } = await supabase
    .from('verificaciones')
    .select('tienda, nombre_completo, estado, creado_en, tiendas(nombre, ciudad, estado)')
    .eq('estado', estado)
    .order('creado_en', { ascending: estado === 'pendiente' });
  if (error) throw error;
  return data;
}

export type Solicitud = Awaited<ReturnType<typeof listarSolicitudes>>[number];

export async function obtenerSolicitud(tiendaId: string) {
  const { data, error } = await supabase
    .from('verificaciones')
    .select(
      '*, tiendas(id, nombre, ciudad, whatsapp, descripcion, estado, motivo_suspension, dueno, perfiles(nombre, telefono))',
    )
    .eq('tienda', tiendaId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export type SolicitudDetalle = NonNullable<Awaited<ReturnType<typeof obtenerSolicitud>>>;

/** URLs temporales (10 min) de las 3 fotos del bucket privado. */
export async function urlsDocumentos(rutas: string[]) {
  const { data, error } = await supabase.storage.from('identidad').createSignedUrls(rutas, 600);
  if (error) throw new Error('No pudimos abrir los documentos.');
  // Una URL nula significa que el archivo no existe; se descarta.
  return data.map((d) => d.signedUrl).filter((u): u is string => !!u);
}

async function rpcAdmin(promesa: PromiseLike<{ error: { code: string; message: string } | null }>) {
  const { error } = await promesa;
  if (error) throw new Error(error.code === 'P0001' ? error.message : 'No se pudo completar la acción.');
}

export const aprobarTienda = (tiendaId: string) => rpcAdmin(supabase.rpc('aprobar_tienda', { p_tienda: tiendaId }));

export const rechazarVerificacion = (tiendaId: string, motivo: string) =>
  rpcAdmin(supabase.rpc('rechazar_verificacion', { p_tienda: tiendaId, p_motivo: motivo }));

export const suspenderTienda = (tiendaId: string, motivo: string) =>
  rpcAdmin(supabase.rpc('suspender_tienda', { p_tienda: tiendaId, p_motivo: motivo }));
