import { Tabs } from 'expo-router';

import { colors } from '@/theme/colors';

export default function TabsComprador() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.verde,
        headerTitleStyle: { fontFamily: 'Nunito_800ExtraBold', color: colors.verdeProfundo },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
      <Tabs.Screen name="pedidos" options={{ title: 'Pedidos' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil' }} />
    </Tabs>
  );
}
