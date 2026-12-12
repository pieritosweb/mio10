import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

/**
 * Contador de cosas pendientes; no se muestra si es 0.
 * Coral para avisos; amarillo para pedidos que esperan una acción tuya (como su etiqueta).
 */
export function Burbuja({ cantidad, tono = 'coral' }: { cantidad: number; tono?: 'coral' | 'amarillo' }) {
  if (cantidad <= 0) return null;
  const amarillo = tono === 'amarillo';
  return (
    <View style={[styles.burbuja, amarillo && styles.amarillo]}>
      {/* Tope al escalado de fuente del sistema: si no, el número no cabe en la burbuja. */}
      <Text style={[styles.texto, amarillo && styles.textoAmarillo]} maxFontSizeMultiplier={1.2}>
        {cantidad > 99 ? '99+' : cantidad}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  burbuja: {
    minWidth: 18,
    minHeight: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.coral,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amarillo: { backgroundColor: colors.amarillo },
  textoAmarillo: { color: colors.verdeProfundo },
  texto: { color: '#FFFFFF', fontSize: 11, lineHeight: 13, fontWeight: '800', textAlign: 'center' },
});
