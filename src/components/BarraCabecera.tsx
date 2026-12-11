import { Pressable, StyleSheet, View } from 'react-native';

import { BotonCarrito } from '@/components/BotonCarrito';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';

/** Botones del encabezado en tienda y producto: compartir, carrito y más opciones (⋯). */
export function BarraCabecera({ onCompartir, onMas }: { onCompartir: () => void; onMas?: () => void }) {
  return (
    <View style={styles.fila}>
      <Pressable onPress={onCompartir} hitSlop={8} style={styles.boton} accessibilityLabel="Compartir">
        <Icono nombre="compartir" tamano={24} color={colors.texto} />
      </Pressable>
      <BotonCarrito />
      {onMas && (
        <Pressable onPress={onMas} hitSlop={8} style={styles.boton} accessibilityLabel="Más opciones">
          <Icono nombre="mas" tamano={26} color={colors.texto} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center' },
  boton: { padding: 6 },
});
