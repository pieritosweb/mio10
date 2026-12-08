import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// Contenedor provisional para las pantallas del esqueleto.
export function Pantalla({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <View style={styles.contenedor}>
      <Text style={styles.titulo}>{titulo}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flex: 1,
    backgroundColor: colors.crema,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
  },
  titulo: { ...tipografia.titulo, color: colors.verdeProfundo, textAlign: 'center' },
});
