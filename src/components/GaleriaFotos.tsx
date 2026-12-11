import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Icono } from '@/components/Icono';
import { FotoProducto } from '@/components/FotoProducto';
import { VisorFotos } from '@/components/VisorFotos';
import { urlFoto } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Fotos (cuadradas, salvo en pantallas angostas) que se deslizan de lado, con puntos que indican cuál se ve. */
export function GaleriaFotos({ fotos }: { fotos: string[] }) {
  const { width, height: alto } = useWindowDimensions();
  // Como máximo el 40 % de la pantalla, para que precio, stock y tienda se vean sin scroll.
  const height = Math.min(width, Math.round(alto * 0.4));
  const [actual, setActual] = useState(0);
  const [visor, setVisor] = useState<number | null>(null);
  // Pista de que la foto se puede ampliar; también la abre.
  const ampliar = (i: number) => (
    <Pressable style={styles.ampliar} onPress={() => setVisor(i)} hitSlop={8}>
      <Icono nombre="ampliar" tamano={16} color={colors.crema} />
      <Text style={styles.textoAmpliar}>Ampliar</Text>
    </Pressable>
  );
  const visorFotos = <VisorFotos fotos={fotos} inicio={visor} onCerrar={() => setVisor(null)} />;

  if (fotos.length <= 1) {
    if (!fotos[0]) return <FotoProducto style={{ width, height }} />;
    return (
      <Pressable onPress={() => setVisor(0)}>
        <FotoProducto ruta={fotos[0]} style={{ width, height }} />
        {ampliar(0)}
        {visorFotos}
      </Pressable>
    );
  }

  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setActual(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {fotos.map((ruta, i) => (
          <Pressable key={ruta} onPress={() => setVisor(i)}>
            <Image
              source={urlFoto(ruta)}
              style={{ width, height, backgroundColor: colors.hojaHasta }}
              contentFit="cover"
              transition={150}
            />
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.puntos}>
        {fotos.map((ruta, i) => (
          <View key={ruta} style={[styles.punto, i === actual && styles.puntoActivo]} />
        ))}
      </View>
      <View style={styles.contador} accessibilityLabel={`Foto ${actual + 1} de ${fotos.length}`}>
        <Icono nombre="galeria" tamano={14} color={colors.crema} />
        <Text style={styles.textoAmpliar}>
          {actual + 1}/{fotos.length}
        </Text>
      </View>
      {ampliar(actual)}
      {visorFotos}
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
  punto: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,248,236,0.6)',
  },
  ampliar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(15,61,46,0.75)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  textoAmpliar: { color: colors.crema, fontWeight: '800', fontSize: 13 },
  // Sobre la foto: crema, no el color de fondo del tema.
  puntoActivo: { backgroundColor: colors.crema, width: 20 },
  contador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    position: 'absolute',
    bottom: 8,
    right: 12,
    backgroundColor: 'rgba(15,61,46,0.75)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
