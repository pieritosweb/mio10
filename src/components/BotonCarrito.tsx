import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { Icono } from '@/components/Icono';
import { useCarrito } from '@/lib/carrito';
import { colors } from '@/theme/colors';

/** Carrito del encabezado con las unidades agregadas. Visible también sin cuenta. */
export function BotonCarrito() {
  const { unidades } = useCarrito();
  return (
    <Pressable
      onPress={() => router.push('/carrito')}
      hitSlop={10}
      style={styles.boton}
      accessibilityLabel={unidades ? `Carrito, ${unidades} productos` : 'Carrito'}>
      <Icono nombre="carrito" tamano={26} color={colors.texto} />
      <View style={styles.burbuja}>
        <Burbuja cantidad={unidades} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // La burbuja queda dentro del área del botón: el encabezado recorta lo que sobresale.
  boton: { padding: 6 },
  burbuja: { position: 'absolute', top: 0, right: 0 },
});
