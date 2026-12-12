import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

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

/**
 * Entra con Google por el navegador (OAuth de Supabase).
 * Devuelve false si la persona cerró el navegador sin terminar.
 */
export async function entrarConGoogle() {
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
