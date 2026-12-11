import type { ReactNode } from 'react';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors } from '@/theme/colors';

const HOJAS = require('../../assets/images/fondo-hojas.png');

/** Fondo oscuro con hojas de monstera en mosaico. Lo de adentro debe tener fondo transparente. */
export function Fondo({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.fondo, style]}>
      {/* Imagen detrás del contenido; la de React Native, porque expo-image no repite en mosaico. */}
      <Image source={HOJAS} resizeMode="repeat" style={styles.mosaico} aria-hidden />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: colors.fondo },
  mosaico: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
});
