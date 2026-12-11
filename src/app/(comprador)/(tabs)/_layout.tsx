import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { BotonCarrito } from '@/components/BotonCarrito';
import { Campana } from '@/components/Campana';
import { Fondo } from '@/components/Fondo';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';

export default function TabsComprador() {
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
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <BotonCarrito />
              <Campana />
            </View>
          ),
          headerTitleStyle: { fontFamily: 'Nunito_800ExtraBold', color: colors.texto },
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
    </Fondo>
  );
}
