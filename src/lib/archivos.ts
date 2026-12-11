import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from './supabase';

export type ImagenLocal = { uri: string; mimeType?: string };

/** Abre la galería. Con max > 1 permite elegir varias. */
export async function elegirImagenes(max = 1): Promise<ImagenLocal[]> {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    allowsMultipleSelection: max > 1,
    selectionLimit: max,
  });
  if (r.canceled) return [];
  return r.assets.slice(0, max).map((a) => ({ uri: a.uri, mimeType: a.mimeType }));
}

/** Abre la cámara (pide permiso). Devuelve null si cancela o niega el permiso. */
export async function tomarFoto(opciones?: { frontal?: boolean }): Promise<ImagenLocal | null> {
  const permiso = await ImagePicker.requestCameraPermissionsAsync();
  if (!permiso.granted) return null;
  const r = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.7,
    cameraType: opciones?.frontal ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
  });
  if (r.canceled) return null;
  const a = r.assets[0];
  return { uri: a.uri, mimeType: a.mimeType };
}

export type Bucket = 'fotos' | 'vouchers' | 'identidad' | 'avatares';

/** Sube una imagen local a {bucket}/{carpeta}/... y devuelve la ruta. */
export async function subirImagen(bucket: Bucket, carpeta: string, imagen: ImagenLocal) {
  const mimeType = imagen.mimeType ?? 'image/jpeg';
  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
  const ruta = `${carpeta}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${extension}`;
  // fetch(uri).arrayBuffer() no lee bien archivos locales en React Native (subía 14 bytes).
  const archivo = await new File(imagen.uri).arrayBuffer();
  if (archivo.byteLength < 1024) throw new Error('No pudimos leer la imagen. Elige otra.');
  const { error } = await supabase.storage.from(bucket).upload(ruta, archivo, { contentType: mimeType });
  if (error) {
    console.warn('subirImagen', bucket, mimeType, archivo.byteLength, error);
    throw new Error('No pudimos subir la imagen. Intenta de nuevo.');
  }
  return ruta;
}
