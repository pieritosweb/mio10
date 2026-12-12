import type { GoogleSignin as TipoGoogleSignin } from '@react-native-google-signin/google-signin';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { TurboModuleRegistry } from 'react-native';

import { supabase } from './supabase';

// Cierra la pestaña del navegador si la app se abre desde el enlace de vuelta.
WebBrowser.maybeCompleteAuthSession();

/** Lee los parámetros de "a=1&b=2" (después de # o ?), sin depender de URLSearchParams. */
function parametros(url: string) {
  const texto = url.includes('#') ? url.split('#')[1] : (url.split('?')[1] ?? '');
  const salida: Record<string, string> = {};
  for (const par of texto.split('&')) {
    const [clave, valor = ''] = par.split('=');
    if (clave) salida[decodeURIComponent(clave)] = decodeURIComponent(valor.replace(/\+/g, ' '));
  }
  return salida;
}

// Cliente OAuth "Aplicación web" de Google Cloud (proyecto mio10-pieritos): el mismo que usa Supabase.
// Es público (va en cada solicitud a Google); el secreto vive solo en Supabase.
const GOOGLE_WEB_CLIENT_ID = '553889290432-21m52hpm3hljajsnjdfboj5b4p5amkrv.apps.googleusercontent.com';

/**
 * Google Sign-In nativo (hoja de cuentas de Android, dice "Mio 10").
 * null si el build instalado aún no trae el módulo nativo: se usa el navegador.
 */
function googleNativo(): typeof TipoGoogleSignin | null {
  if (!TurboModuleRegistry.get('RNGoogleSignin')) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports -- solo si el módulo nativo existe
  const { GoogleSignin } = require('@react-native-google-signin/google-signin');
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
  return GoogleSignin;
}

/**
 * Entra con Google. Devuelve false si la persona canceló.
 */
export async function entrarConGoogle() {
  const nativo = googleNativo();
  if (!nativo) return entrarConGoogleWeb();
  try {
    await nativo.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const r = await nativo.signIn();
    if (r.type !== 'success') return false;
    if (!r.data.idToken) throw new Error('sin idToken');
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: r.data.idToken });
    if (error) throw error;
    return true;
  } catch (e) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- solo si el módulo nativo existe
    const { statusCodes } = require('@react-native-google-signin/google-signin');
    const codigo = (e as { code?: string }).code;
    if (codigo === statusCodes.SIGN_IN_CANCELLED || codigo === statusCodes.IN_PROGRESS) return false;
    console.warn(e);
    throw new Error(
      codigo === statusCodes.PLAY_SERVICES_NOT_AVAILABLE
        ? 'Tu teléfono necesita Google Play Services para entrar con Google.'
        : 'No pudimos entrar con Google. Intenta de nuevo.',
    );
  }
}

/** Al cerrar sesión, olvida la cuenta de Google para que la próxima vez se pueda elegir otra. */
export async function olvidarGoogle() {
  await googleNativo()?.signOut();
}

/** Respaldo por el navegador (OAuth de Supabase), para builds sin el módulo nativo. */
async function entrarConGoogleWeb() {
  const redirectTo = Linking.createURL('login-callback');
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error || !data.url) throw new Error('No pudimos abrir Google. Intenta de nuevo.');

  const resultado = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (resultado.type !== 'success') return false;

  const p = parametros(resultado.url);
  if (p.error) throw new Error('Google no autorizó el ingreso.');
  if (!p.access_token || !p.refresh_token) throw new Error('No pudimos terminar el ingreso con Google.');
  const { error: e } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
  if (e) throw new Error('No pudimos terminar el ingreso con Google.');
  return true;
}
