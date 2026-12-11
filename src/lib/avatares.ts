import { subirImagen, type ImagenLocal } from '@/lib/archivos';
import { supabase } from '@/lib/supabase';

/** Avatares de plantas incluidos en la app (assets/avatares). */
export const AVATARES = {
  monstera: require('../../assets/avatares/monstera.png'),
  cactus: require('../../assets/avatares/cactus.png'),
  suculenta: require('../../assets/avatares/suculenta.png'),
  helecho: require('../../assets/avatares/helecho.png'),
  sansevieria: require('../../assets/avatares/sansevieria.png'),
  pothos: require('../../assets/avatares/pothos.png'),
  girasol: require('../../assets/avatares/girasol.png'),
  bonsai: require('../../assets/avatares/bonsai.png'),
  orquidea: require('../../assets/avatares/orquidea.png'),
  aloe: require('../../assets/avatares/aloe.png'),
  carnivora: require('../../assets/avatares/carnivora.png'),
  brote: require('../../assets/avatares/brote.png'),
} satisfies Record<string, number>;

export type NombreAvatar = keyof typeof AVATARES;

/**
 * Qué mostrar para un valor de perfiles.avatar: "preset:<nombre>" es un avatar de la app;
 * cualquier otra cosa es una foto en el bucket "avatares".
 */
export function fuenteAvatar(valor: string | null | undefined): number | { uri: string } | null {
  if (!valor) return null;
  if (valor.startsWith('preset:')) return AVATARES[valor.slice(7) as NombreAvatar] ?? null;
  return { uri: supabase.storage.from('avatares').getPublicUrl(valor).data.publicUrl };
}

export async function miPerfil(uid: string) {
  const { data, error } = await supabase.from('perfiles').select('nombre, rol, avatar').eq('id', uid).maybeSingle();
  if (error) throw error;
  return data;
}

/** Guarda el avatar y borra la foto anterior si era propia (los presets no ocupan espacio). */
export async function guardarAvatar(uid: string, nuevo: string | null, anterior: string | null) {
  const { error } = await supabase.from('perfiles').update({ avatar: nuevo }).eq('id', uid);
  if (error) throw new Error('No pudimos guardar tu avatar.');
  if (anterior && !anterior.startsWith('preset:') && anterior !== nuevo) {
    await supabase.storage.from('avatares').remove([anterior]);
  }
}

export function subirFotoAvatar(uid: string, imagen: ImagenLocal) {
  return subirImagen('avatares', uid, imagen);
}
