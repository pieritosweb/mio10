import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { urlFoto } from '@/lib/productos';
import { colors } from '@/theme/colors';

// Muestra la primera foto o, si no hay, un fondo verde con una hoja.
export function FotoProducto({ ruta, style }: { ruta?: string; style?: StyleProp<ViewStyle> }) {
  const url = urlFoto(ruta);
  return (
    <View style={[styles.marco, style]}>
      {url ? (
        <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <Text style={styles.hoja}>🌿</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: {
    backgroundColor: colors.hojaHasta,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  hoja: { fontSize: 48 },
});
