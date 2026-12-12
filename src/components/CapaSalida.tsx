import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text } from 'react-native';

import { useAuth } from '@/lib/auth';
import { colors } from '@/theme/colors';

const LOGO = require('../../assets/images/splash-icon.png');

/** Despedida al cerrar sesión: fundido al color del splash con el logo latiendo. */
export function CapaSalida() {
  const { saliendo } = useAuth();
  const [opacidad] = useState(() => new Animated.Value(0));
  const [escala] = useState(() => new Animated.Value(0.8));

  useEffect(() => {
    Animated.timing(opacidad, {
      toValue: saliendo ? 1 : 0,
      duration: saliendo ? 220 : 380,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
    if (!saliendo) return;
    escala.setValue(0.8);
    const latido = Animated.sequence([
      Animated.spring(escala, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 12 }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(escala, { toValue: 1.06, duration: 450, useNativeDriver: true }),
          Animated.timing(escala, { toValue: 1, duration: 450, useNativeDriver: true }),
        ]),
      ),
    ]);
    latido.start();
    return () => latido.stop();
  }, [saliendo, opacidad, escala]);

  return (
    <Animated.View pointerEvents={saliendo ? 'auto' : 'none'} style={[styles.capa, { opacity: opacidad }]}>
      <Animated.View style={{ transform: [{ scale: escala }] }}>
        <Image source={LOGO} style={styles.logo} contentFit="contain" />
      </Animated.View>
      <Text style={styles.texto}>¡Hasta pronto! 🌿</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  capa: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0B1A14',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    zIndex: 1000,
    elevation: 1000,
  },
  logo: { width: 200, height: 172 },
  texto: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, color: colors.crema },
});
