import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

/** Contador coral de cosas pendientes; no se muestra si es 0. */
export function Burbuja({ cantidad }: { cantidad: number }) {
  if (cantidad <= 0) return null;
  return (
    <View style={styles.burbuja}>
      <Text style={styles.texto}>{cantidad > 99 ? '99+' : cantidad}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  burbuja: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
