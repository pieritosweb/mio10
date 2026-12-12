import { Redirect, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { useAuth } from '@/lib/auth';
import { soyAdmin } from '@/lib/verificacion';
import { colors } from '@/theme/colors';

// La seguridad real está en la base (RLS y RPC con es_admin()); esto solo evita mostrar
// pantallas vacías a quien no es admin.
export default function LayoutAdmin() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [esAdmin, setEsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    if (!uid) return;
    soyAdmin(uid).then(setEsAdmin);
  }, [uid]);

  if (!uid || esAdmin === false) return <Redirect href="/" />;
  if (esAdmin === null) return <ActivityIndicator style={styles.centro} color={colors.verde} />;

  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.texto,
        headerStyle: { backgroundColor: colors.fondo },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
        contentStyle: { backgroundColor: colors.fondo },
      }}>
      <Stack.Screen name="index" options={{ title: 'Tiendas' }} />
      <Stack.Screen name="[tiendaId]" options={{ title: 'Tienda' }} />
      <Stack.Screen name="usuarios" options={{ title: 'Usuarios' }} />
      <Stack.Screen name="usuario/[id]" options={{ title: 'Usuario' }} />
      <Stack.Screen name="ventas" options={{ title: 'Ventas' }} />
      <Stack.Screen name="reportes" options={{ title: 'Reportes' }} />
      <Stack.Screen name="reporte/[id]" options={{ title: 'Reporte' }} />
    </Stack>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colors.fondo },
});
