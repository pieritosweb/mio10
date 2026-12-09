import { Image } from 'expo-image';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { urlFoto } from '@/lib/productos';
import { colors } from '@/theme/colors';

const ZOOM_MAX = 5;
const ZOOM_DOBLE_TOQUE = 2.5;

type Props = {
  fotos: string[];
  /** Índice de la foto abierta; null cierra el visor. */
  inicio: number | null;
  onCerrar: () => void;
};

/** Visor a pantalla completa: deslizar entre fotos, pellizcar o doble toque para zoom. */
export function VisorFotos({ fotos, inicio, onCerrar }: Props) {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [actual, setActual] = useState(0);
  const [conZoom, setConZoom] = useState(false);

  return (
    <Modal
      visible={inicio !== null}
      animationType="fade"
      onRequestClose={onCerrar}
      onShow={() => setActual(inicio ?? 0)}
      statusBarTranslucent
      navigationBarTranslucent>
      <GestureHandlerRootView style={styles.fondo}>
        <ScrollView
          horizontal
          pagingEnabled
          // Con zoom, el dedo mueve la foto en lugar de pasar a la siguiente.
          scrollEnabled={!conZoom}
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: (inicio ?? 0) * width, y: 0 }}
          onMomentumScrollEnd={(e) => setActual(Math.round(e.nativeEvent.contentOffset.x / width))}>
          {fotos.map((ruta) => (
            <FotoZoom key={ruta} uri={urlFoto(ruta)} ancho={width} alto={height} onZoom={setConZoom} />
          ))}
        </ScrollView>
        <View style={[styles.barra, { top: top + 8 }]}>
          <Text style={styles.contador}>{fotos.length > 1 ? `${actual + 1} / ${fotos.length}` : ''}</Text>
          <Pressable onPress={onCerrar} hitSlop={12} style={styles.cerrar}>
            <Text style={styles.textoCerrar}>✕</Text>
          </Pressable>
        </View>
      </GestureHandlerRootView>
    </Modal>
  );
}

function FotoZoom({
  uri,
  ancho,
  alto,
  onZoom,
}: {
  uri: string | null;
  ancho: number;
  alto: number;
  onZoom: (conZoom: boolean) => void;
}) {
  const [conZoom, setConZoom] = useState(false);
  const escala = useSharedValue(1);
  const escalaInicial = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const xInicial = useSharedValue(0);
  const yInicial = useSharedValue(0);

  function avisarZoom(valor: boolean) {
    setConZoom(valor);
    onZoom(valor);
  }

  // Lo que se puede mover la foto sin dejar bordes vacíos (aproximado a la pantalla).
  function limitar(valor: number, lado: number, s: number) {
    'worklet';
    const max = ((s - 1) * lado) / 2;
    return Math.min(max, Math.max(-max, valor));
  }

  function aplicar(s: number, animar: boolean) {
    'worklet';
    const nx = limitar(x.value, ancho, s);
    const ny = limitar(y.value, alto, s);
    escala.value = animar ? withTiming(s) : s;
    x.value = animar ? withTiming(s === 1 ? 0 : nx) : nx;
    y.value = animar ? withTiming(s === 1 ? 0 : ny) : ny;
    escalaInicial.value = s;
    xInicial.value = s === 1 ? 0 : nx;
    yInicial.value = s === 1 ? 0 : ny;
    scheduleOnRN(avisarZoom, s > 1);
  }

  const pellizco = usePinchGesture({
    onUpdate: (e) => {
      escala.value = Math.min(ZOOM_MAX, Math.max(1, escalaInicial.value * e.scale));
    },
    onDeactivate: () => {
      aplicar(escala.value < 1.05 ? 1 : escala.value, true);
    },
  });

  const arrastre = usePanGesture({
    enabled: conZoom,
    onUpdate: (e) => {
      x.value = limitar(xInicial.value + e.translationX, ancho, escala.value);
      y.value = limitar(yInicial.value + e.translationY, alto, escala.value);
    },
    onDeactivate: () => {
      xInicial.value = x.value;
      yInicial.value = y.value;
    },
  });

  const dobleToque = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      aplicar(escala.value > 1 ? 1 : ZOOM_DOBLE_TOQUE, true);
    },
  });

  const gestos = useSimultaneousGestures(pellizco, arrastre, dobleToque);

  const estilo = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { scale: escala.value }],
  }));

  return (
    <GestureDetector gesture={gestos}>
      <Animated.View style={[{ width: ancho, height: alto }, estilo]}>
        {uri && <Image source={uri} style={StyleSheet.absoluteFill} contentFit="contain" />}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: '#000' },
  barra: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  contador: { color: colors.crema, fontWeight: '700', fontSize: 15 },
  cerrar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoCerrar: { color: colors.crema, fontSize: 20, fontWeight: '800' },
});
