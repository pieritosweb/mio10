import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { Icono } from '@/components/Icono';
import { useNoLeidas } from '@/hooks/useNoLeidas';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/colors';

/** Campanita del encabezado con las notificaciones sin leer. Oculta para invitados. */
export function Campana() {
  const { session } = useAuth();
  const noLeidas = useNoLeidas();
  if (!session) return null;
  return (
    <Pressable
      onPress={() => router.push('/notificaciones')}
      hitSlop={10}
      style={styles.boton}
      accessibilityLabel={noLeidas ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'}>
      <Icono nombre="notificaciones" tamano={26} color={colors.texto} />
      <View style={styles.burbuja}>
        <Burbuja cantidad={noLeidas} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // La burbuja queda dentro del área del botón: el encabezado recorta lo que sobresale.
  boton: { padding: 6 },
  burbuja: { position: 'absolute', top: 0, right: 0 },
});
