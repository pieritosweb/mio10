import { router } from 'expo-router';
import { useEffect } from 'react';

/**
 * Vuelta del navegador después de entrar con Google (mio10://login-callback).
 * La sesión la arma lib/acceso; aquí solo se regresa a donde estaba la persona.
 */
export default function VueltaLogin() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }, []);
  return null;
}
