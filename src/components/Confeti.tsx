import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { colors } from '@/theme/colors';

const COLORES = [colors.verde, '#2FA85A', colors.amarillo, colors.crema, colors.coral];

type Pieza = {
  x: number;
  deriva: number;
  giro: number;
  ancho: number;
  alto: number;
  color: string;
  retraso: number;
  duracion: number;
};

function crearPiezas(cantidad: number, ancho: number, colores: string[]): Pieza[] {
  return Array.from({ length: cantidad }, () => ({
    x: Math.random() * ancho,
    deriva: (Math.random() - 0.5) * 160,
    giro: (Math.random() - 0.5) * 1080,
    ancho: 6 + Math.random() * 6,
    alto: 10 + Math.random() * 10,
    color: colores[Math.floor(Math.random() * colores.length)],
    retraso: Math.random() * 400,
    duracion: 1800 + Math.random() * 1400,
  }));
}

/**
 * Lluvia de confeti a pantalla completa (por encima de todo, sin bloquear toques).
 * Se dispara al montarse; para repetirla, cambia su `key`.
 */
export function Confeti({ cantidad = 70, colores = COLORES }: { cantidad?: number; colores?: string[] }) {
  const { width, height } = useWindowDimensions();
  const [piezas] = useState(() => crearPiezas(cantidad, width, colores));
  return (
    <View pointerEvents="none" style={styles.capa}>
      {piezas.map((p, i) => (
        <PiezaConfeti key={i} pieza={p} alto={height} />
      ))}
    </View>
  );
}

function PiezaConfeti({ pieza, alto }: { pieza: Pieza; alto: number }) {
  const avance = useSharedValue(0);

  useEffect(() => {
    avance.value = withDelay(
      pieza.retraso,
      withTiming(1, { duration: pieza.duracion, easing: Easing.in(Easing.quad) }),
    );
  }, [avance, pieza]);

  const estilo = useAnimatedStyle(() => ({
    opacity: avance.value < 0.85 ? 1 : (1 - avance.value) / 0.15,
    transform: [
      { translateX: pieza.x + Math.sin(avance.value * Math.PI * 2) * 12 + pieza.deriva * avance.value },
      { translateY: -40 + avance.value * (alto + 80) },
      { rotate: `${pieza.giro * avance.value}deg` },
      { rotateX: `${avance.value * 720}deg` },
    ],
  }));

  return (
    <Animated.View
      style={[styles.pieza, { width: pieza.ancho, height: pieza.alto, backgroundColor: pieza.color }, estilo]}
    />
  );
}

const styles = StyleSheet.create({
  capa: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 10 },
  pieza: { position: 'absolute', top: 0, left: 0, borderRadius: 2 },
});
