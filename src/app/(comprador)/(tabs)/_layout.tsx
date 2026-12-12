import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BotonCarrito } from '@/components/BotonCarrito';
import { Campana } from '@/components/Campana';
import { Fondo } from '@/components/Fondo';
import { Icono } from '@/components/Icono';
import { RuletaBienvenida } from '@/components/RuletaBienvenida';
import { useEsAdmin } from '@/hooks/useEsAdmin';
import { usePorAtender } from '@/hooks/usePorAtender';
import { colors } from '@/theme/colors';

export default function TabsComprador() {
  // Un admin no compra: en lugar de Pedidos tiene el panel admin.
  const esAdmin = useEsAdmin();
  // Con tienda, la pestaña cuenta solo los recibidos por atender; las compras se ven dentro, en "Realizados".
  const porAtender = usePorAtender();
  const pendientes = porAtender.tieneTienda ? porAtender.ventas : porAtender.compras;
  return (
    <Fondo>
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: colors.verde,
          tabBarInactiveTintColor: colors.textoTenue,
          tabBarStyle: { backgroundColor: colors.fondo, borderTopColor: colors.borde },
          headerStyle: { backgroundColor: colors.fondo },
          headerShadowVisible: false,
          sceneStyle: { backgroundColor: 'transparent' },
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 8 }}>
              <BotonCarrito />
              <Campana />
            </View>
          ),
          headerTitleStyle: { fontFamily: 'PlusJakartaSans_700Bold', color: colors.texto },
        }}>
        <Tabs.Screen
          name="index"
          options={{ title: 'Inicio', tabBarIcon: ({ color }) => <Icono nombre="inicio" color={color} /> }}
        />
        <Tabs.Screen
          name="pedidos"
          options={{
            title: 'Pedidos',
            href: esAdmin ? null : undefined,
            tabBarIcon: ({ color }) => <Icono nombre="pedidos" color={color} />,
            // Amarillo como la etiqueta de los pedidos que esperan una acción tuya.
            tabBarBadge: pendientes > 0 ? (pendientes > 99 ? '99+' : pendientes) : undefined,
            tabBarBadgeStyle: {
              backgroundColor: colors.amarillo,
              color: colors.verdeProfundo,
              fontWeight: '800',
              fontSize: 11,
            },
          }}
        />
        <Tabs.Screen
          name="panel"
          options={{
            title: 'Panel admin',
            tabBarLabel: 'Panel',
            href: esAdmin ? undefined : null,
            tabBarIcon: ({ color }) => <Icono nombre="admin" color={color} />,
          }}
        />
        <Tabs.Screen
          name="perfil"
          options={{ title: 'Perfil', tabBarIcon: ({ color }) => <Icono nombre="perfil" color={color} /> }}
        />
      </Tabs>
      <RuletaBienvenida />
    </Fondo>
  );
}
