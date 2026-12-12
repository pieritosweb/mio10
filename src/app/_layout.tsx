import { useFonts } from 'expo-font';
import { router, SplashScreen, Stack, useNavigationContainerRef, type Href } from 'expo-router';
import type { NotificationResponse } from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { CarritoProvider } from '@/lib/carrito';
import { cargarNotificaciones, marcarLeida, pushDisponible, registrarPush } from '@/lib/notificaciones';
import { AvisoBeneficio } from '@/components/AvisoBeneficio';
import { CapaAviso } from '@/components/CapaAviso';
import { CapaDialogo } from '@/components/Dialogo';
import { CapaSalida } from '@/components/CapaSalida';
import { CapaConfeti } from '@/components/CapaConfeti';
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

// Notificación push ya abierta (evita repetirla si el efecto vuelve a correr).
let ultimaAbierta: string | null = null;

function Navegacion() {
  const navegacion = useNavigationContainerRef();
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

  // Tocar una notificación push abre su pantalla (o la lista de notificaciones si no tiene una),
  // también si la app estaba cerrada. Se espera a tener fuentes, sesión y navegación listas:
  // antes de eso el router no existe y la navegación se perdería.
  useEffect(() => {
    if (!listo || !pushDisponible()) return;
    let vigente = true;
    let quitar: (() => void) | undefined;
    let espera: ReturnType<typeof setTimeout> | undefined;

    const ir = (ruta: string) => {
      if (!vigente) return;
      if (navegacion.isReady()) router.push(ruta as Href);
      else espera = setTimeout(() => ir(ruta), 50);
    };

    cargarNotificaciones().then((N) => {
      if (!vigente) return;
      const abrir = (r: NotificationResponse | null) => {
        if (!r || r.notification.request.identifier === ultimaAbierta) return;
        ultimaAbierta = r.notification.request.identifier;
        const datos = r.notification.request.content.data;
        if (typeof datos?.notificacion === 'string') marcarLeida(datos.notificacion).catch(console.warn);
        ir(typeof datos?.ruta === 'string' && datos.ruta ? datos.ruta : '/notificaciones');
      };
      N.getLastNotificationResponseAsync().then(abrir);
      const sub = N.addNotificationResponseReceivedListener(abrir);
      quitar = () => sub.remove();
    });
    return () => {
      vigente = false;
      clearTimeout(espera);
      quitar?.();
    };
  }, [listo, navegacion]);

  if (!listo) return null;

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerTintColor: colors.texto,
          headerStyle: { backgroundColor: colors.fondo },
          headerShadowVisible: false,
          headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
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
          <Stack.Screen name="favoritos" options={{ title: 'Mis favoritos' }} />
          <Stack.Screen name="admin" options={{ headerShown: false }} />
        </Stack.Protected>
        {/* Visible con o sin sesión: se enlaza desde el login. */}
        <Stack.Screen name="login-callback" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="legal" options={{ title: 'Términos y privacidad' }} />
      </Stack>
      <CapaConfeti />
      <AvisoBeneficio />
      <CapaAviso />
      <CapaDialogo />
      <CapaSalida />
    </>
  );
}
