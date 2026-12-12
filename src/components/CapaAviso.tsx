import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/theme/colors';

const DURACION = 2200;
const oyentes = new Set<(texto: string) => void>();

/** Aviso corto abajo de la pantalla ("Ahora sigues a…"), por encima de todo. */
export function mostrarAviso(texto: string) {
  oyentes.forEach((o) => o(texto));
}

/** Va una vez en el layout raíz, después del Stack. */
export function CapaAviso() {
  const { bottom } = useSafeAreaInsets();
  const [aviso, setAviso] = useState<{ texto: string; id: number } | null>(null);
  const [opacidad] = useState(() => new Animated.Value(0));
  const temporizador = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const oyente = (texto: string) => {
      clearTimeout(temporizador.current);
      setAviso({ texto, id: Date.now() });
      opacidad.setValue(0);
      Animated.timing(opacidad, { toValue: 1, duration: 160, useNativeDriver: true }).start();
      temporizador.current = setTimeout(() => {
        Animated.timing(opacidad, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setAviso(null));
      }, DURACION);
    };
    oyentes.add(oyente);
    return () => {
      oyentes.delete(oyente);
      clearTimeout(temporizador.current);
    };
  }, [opacidad]);

  if (!aviso) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.aviso, { bottom: bottom + 80, opacity: opacidad }]}
      accessibilityLiveRegion="polite">
      <Text style={styles.texto}>{aviso.texto}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    position: 'absolute',
    left: 24,
    right: 24,
    alignItems: 'center',
  },
  texto: {
    backgroundColor: colors.crema,
    color: colors.verdeProfundo,
    fontSize: 14,
    fontWeight: '800',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    overflow: 'hidden',
    textAlign: 'center',
  },
});
