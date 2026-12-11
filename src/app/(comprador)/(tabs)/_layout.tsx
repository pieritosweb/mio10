import { Tabs } from 'expo-router';

import { Campana } from '@/components/Campana';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';

export default function TabsComprador() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.verde,
        headerRight: () => <Campana />,
        headerTitleStyle: { fontFamily: 'Nunito_800ExtraBold', color: colors.verdeProfundo },
      }}>
      <Tabs.Screen
        name="index"
        options={{ title: 'Inicio', tabBarIcon: ({ color }) => <Icono nombre="inicio" color={color} /> }}
      />
      <Tabs.Screen
        name="pedidos"
        options={{ title: 'Pedidos', tabBarIcon: ({ color }) => <Icono nombre="pedidos" color={color} /> }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: 'Perfil', tabBarIcon: ({ color }) => <Icono nombre="perfil" color={color} /> }}
      />
    </Tabs>
  );
}
