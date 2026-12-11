import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import { Platform } from 'react-native';

import { supabase } from './supabase';

// Lista y estado ---------------------------------------------------------------

export async function listarNotificaciones() {
  const { data, error } = await supabase
    .from('notificaciones')
    .select('id, tipo, titulo, cuerpo, ruta, leida, creado_en')
    .order('creado_en', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data;
}

export type Notificacion = Awaited<ReturnType<typeof listarNotificaciones>>[number];

export async function contarNoLeidas() {
  const { count, error } = await supabase
    .from('notificaciones')
    .select('id', { count: 'exact', head: true })
    .eq('leida', false);
  if (error) throw error;
  return count ?? 0;
}

// Avisos locales: la campanita se actualiza al instante al leer, sin esperar a Realtime.
const oyentes = new Set<() => void>();

export function alLeer(fn: () => void) {
  oyentes.add(fn);
  return () => {
    oyentes.delete(fn);
  };
}

function avisarLectura() {
  oyentes.forEach((fn) => fn());
}

export async function marcarLeida(id: string) {
  await supabase.from('notificaciones').update({ leida: true }).eq('id', id);
  avisarLectura();
}

export async function marcarTodasLeidas() {
  await supabase.from('notificaciones').update({ leida: true }).eq('leida', false);
  avisarLectura();
}

/** Avisa cada vez que llega o cambia una notificación del usuario (Supabase Realtime). */
export function escucharNotificaciones(uid: string, alCambiar: () => void) {
  const canal = supabase
    // Nombre único: la campanita y la pantalla escuchan a la vez con canales propios.
    .channel(`notificaciones-${uid}-${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'notificaciones', filter: `usuario=eq.${uid}` },
      alCambiar,
    )
    .subscribe();
  return () => {
    supabase.removeChannel(canal);
  };
}

// Push --------------------------------------------------------------------------

/** Push solo funciona en una versión propia de la app (no Expo Go) con proyecto EAS. */
export function pushDisponible() {
  const proyecto = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  const enExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
  return !enExpoGo && Device.isDevice && proyecto ? proyecto : null;
}

/**
 * expo-notifications se carga solo si hay push: en Expo Go para Android ya no está soportado
 * y avisa con errores apenas se usa.
 */
export async function cargarNotificaciones() {
  const Notifications = await import('expo-notifications');
  // Con la app abierta, la notificación también se muestra arriba.
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
  return Notifications;
}

/**
 * Pide permiso y registra el token push del dispositivo en Supabase.
 * No hace nada en Expo Go (Android ya no recibe push ahí), en emuladores sin Google Play
 * ni sin un proyecto EAS configurado: en esos casos las notificaciones quedan solo en la app.
 */
export async function registrarPush() {
  const proyecto = pushDisponible();
  if (!proyecto) return;
  const Notifications = await cargarNotificaciones();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Mío 10',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#1FA34A',
    });
  }

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    status = (await Notifications.requestPermissionsAsync()).status;
  }
  if (status !== 'granted') return;

  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: proyecto });
  const { error } = await supabase.rpc('registrar_push_token', { p_token: token, p_plataforma: Platform.OS });
  if (!error) tokenRegistrado = token;
  if (error) console.warn('registrarPush', error.message);
}

/** Al cerrar sesión, el teléfono deja de recibir push de esa cuenta. */
// Token de este teléfono, guardado al registrarlo: al salir se borra sin volver a pedirlo a Expo.
let tokenRegistrado: string | null = null;

/** Deja de enviar push a este teléfono. Nunca tarda más de 3 s ni lanza errores. */
export async function olvidarPush() {
  const token = tokenRegistrado;
  if (!token) return;
  tokenRegistrado = null;
  const borrar = supabase
    .from('push_tokens')
    .delete()
    .eq('token', token)
    .then(({ error }) => {
      if (error) console.warn('olvidarPush', error.message);
    });
  await Promise.race([borrar, new Promise((listo) => setTimeout(listo, 3000))]);
}
