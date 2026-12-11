import { useFonts } from 'expo-font';
import { router, SplashScreen, Stack, type Href } from 'expo-router';
import type { NotificationResponse } from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { CarritoProvider } from '@/lib/carrito';
import { cargarNotificaciones, marcarLeida, pushDisponible, registrarPush } from '@/lib/notificaciones';
import { colors } from '@/theme/colors';
import { fuentes } from '@/theme/typography';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      <CarritoProvider>
        <Navegacion />
      </CarritoProvider>
    </AuthProvider>
  );
}

function Navegacion() {
  const [fuentesListas] = useFonts(fuentes);
  const { session, cargando } = useAuth();
  const autenticado = !!session;
  const listo = fuentesListas && !cargando;

  useEffect(() => {
    if (listo) SplashScreen.hideAsync();
  }, [listo]);

  // Con sesión, este teléfono se registra para recibir push (si la app lo soporta).
  const uid = session?.user.id;
  useEffect(() => {
    if (uid) registrarPush().catch((e) => console.warn('registrarPush', e));
  }, [uid]);

  // Tocar una notificación push abre su pantalla, también si la app estaba cerrada.
  useEffect(() => {
    if (!pushDisponible()) return;
    let quitar: (() => void) | undefined;
    cargarNotificaciones().then((N) => {
      const abrir = (r: NotificationResponse | null) => {
        const datos = r?.notification.request.content.data;
        if (typeof datos?.notificacion === 'string') marcarLeida(datos.notificacion).catch(console.warn);
        if (typeof datos?.ruta === 'string') router.push(datos.ruta as Href);
      };
      N.getLastNotificationResponseAsync().then(abrir);
      const sub = N.addNotificationResponseReceivedListener(abrir);
      quitar = () => sub.remove();
    });
    return () => quitar?.();
  }, []);

  if (!listo) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerTintColor: colors.texto,
          headerStyle: { backgroundColor: colors.fondo },
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: 'Nunito_800ExtraBold' },
          contentStyle: { backgroundColor: colors.fondo },
        }}>
        {/* Catálogo abierto: se navega sin cuenta y se pide sesión para comprar. */}
        <Stack.Screen name="(comprador)/(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="producto/[id]" options={{ title: 'Producto' }} />
        <Stack.Screen name="tienda/[id]" options={{ title: 'Tienda' }} />
        <Stack.Screen name="carrito" options={{ title: 'Carrito' }} />
        <Stack.Screen name="buscar" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Protected guard={!autenticado}>
          {/* Se abre encima; al entrar desaparece y se vuelve a donde estaba. */}
          <Stack.Screen name="(auth)/login" options={{ headerShown: false, presentation: 'modal' }} />
        </Stack.Protected>
        <Stack.Protected guard={autenticado}>
          <Stack.Screen name="checkout/[ordenId]" options={{ title: 'Checkout' }} />
          <Stack.Screen name="vendedor" options={{ headerShown: false }} />
          <Stack.Screen name="ajustes/bloqueados" options={{ title: 'Usuarios bloqueados' }} />
          <Stack.Screen name="notificaciones" options={{ title: 'Notificaciones' }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Visible con o sin sesión: se enlaza desde el login. */}
        <Stack.Screen name="legal" options={{ title: 'Términos y privacidad' }} />
      </Stack>
    </>
  );
}
