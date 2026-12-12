import { Stack } from 'expo-router';

import { colors } from '@/theme/colors';

export default function LayoutVendedor() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.texto,
        headerStyle: { backgroundColor: colors.fondo },
        headerShadowVisible: false,
        headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold' },
        contentStyle: { backgroundColor: colors.fondo },
      }}>
      <Stack.Screen name="index" options={{ title: 'Mi tienda' }} />
      <Stack.Screen name="productos/index" options={{ title: 'Mis productos' }} />
      <Stack.Screen name="productos/[id]" options={{ title: 'Producto' }} />
      <Stack.Screen name="productos/lote" options={{ title: 'Crear varios' }} />
      <Stack.Screen name="pedidos" options={{ title: 'Pedidos recibidos' }} />
      <Stack.Screen name="registro-tienda" options={{ title: 'Registra tu tienda' }} />
      <Stack.Screen name="editar-tienda" options={{ title: 'Editar tienda' }} />
      <Stack.Screen name="promociones" options={{ title: 'Promociones' }} />
      <Stack.Screen name="estadisticas" options={{ title: 'Estadísticas' }} />
      <Stack.Screen name="verificacion" options={{ title: 'Verifica tu identidad' }} />
    </Stack>
  );
}
