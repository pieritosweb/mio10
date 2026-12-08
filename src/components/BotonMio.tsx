import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/theme/colors';

type Props = {
  onPress: () => void;
  deshabilitado?: boolean;
};

// Acción principal: compra (venta directa) o puja (subasta). Siempre coral.
// TODO: animación de confeti verde.
export function BotonMio({ onPress, deshabilitado }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="¡Mío!"
      disabled={deshabilitado}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        onPress();
      }}
      style={({ pressed }) => [
        styles.boton,
        pressed && styles.presionado,
        deshabilitado && styles.deshabilitado,
      ]}>
      <Text style={styles.texto}>¡Mío!</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
    backgroundColor: colors.coral,
    borderRadius: 999,
    paddingVertical: 16,
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  presionado: { transform: [{ scale: 0.96 }] },
  deshabilitado: { opacity: 0.5 },
  // Crema sobre coral: solo grande y en negrita.
  texto: { color: colors.crema, fontFamily: 'Nunito_900Black', fontSize: 24 },
});
