import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/lib/auth';
import { colors } from '@/theme/colors';
import { fuentes } from '@/theme/typography';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AuthProvider>
      <Navegacion />
    </AuthProvider>
  );
}

function Navegacion() {
  const [fuentesListas] = useFonts(fuentes);
  const { session, cargando, invitadoDev } = useAuth();
  const autenticado = !!session || invitadoDev;
  const listo = fuentesListas && !cargando;

  useEffect(() => {
    if (listo) SplashScreen.hideAsync();
  }, [listo]);

  if (!listo) return null;

  // TODO: cuando exista `perfiles.rol`, proteger /vendedor según el rol.
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.verdeProfundo,
        headerTitleStyle: { fontFamily: 'Nunito_800ExtraBold' },
        contentStyle: { backgroundColor: colors.crema },
      }}>
      <Stack.Protected guard={!autenticado}>
        <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={autenticado}>
        <Stack.Screen name="(comprador)/(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="producto/[id]" options={{ title: 'Producto' }} />
        <Stack.Screen name="tienda/[id]" options={{ title: 'Tienda' }} />
        <Stack.Screen name="checkout/[ordenId]" options={{ title: 'Checkout' }} />
        <Stack.Screen name="vendedor" options={{ headerShown: false }} />
        <Stack.Screen name="ajustes/bloqueados" options={{ title: 'Usuarios bloqueados' }} />
        <Stack.Screen name="admin" options={{ headerShown: false }} />
      </Stack.Protected>
      {/* Visible con o sin sesión: se enlaza desde el login. */}
      <Stack.Screen name="legal" options={{ title: 'Términos y privacidad' }} />
    </Stack>
  );
}
