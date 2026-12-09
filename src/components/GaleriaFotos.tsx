import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { urlFoto } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Fotos cuadradas que se deslizan de lado, con puntos que indican cuál se ve. */
export function GaleriaFotos({ fotos }: { fotos: string[] }) {
  const { width } = useWindowDimensions();
  const [actual, setActual] = useState(0);

  if (fotos.length <= 1) {
    return <FotoProducto ruta={fotos[0]} style={{ width, height: width }} />;
  }

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setActual(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {fotos.map((ruta) => (
          <Image
            key={ruta}
            source={urlFoto(ruta)}
            style={{ width, height: width, backgroundColor: colors.hojaHasta }}
            contentFit="cover"
            transition={150}
          />
        ))}
      </ScrollView>
      <View style={styles.puntos}>
        {fotos.map((ruta, i) => (
          <View key={ruta} style={[styles.punto, i === actual && styles.puntoActivo]} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  puntos: {
    position: 'absolute',
    bottom: 12,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  punto: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,248,236,0.6)' },
  puntoActivo: { backgroundColor: colors.crema, width: 20 },
});
