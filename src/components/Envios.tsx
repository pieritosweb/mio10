import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icono } from '@/components/Icono';
import { alternarEnvio, ENVIOS, type OpcionEnvio } from '@/lib/envios';
import { colors } from '@/theme/colors';

/** Etiquetas de envío de un producto publicado. */
export function EtiquetasEnvio({ opciones }: { opciones: OpcionEnvio[] }) {
  if (opciones.length === 0) return null;
  return (
    <View style={styles.lista}>
      {opciones.map((o) => (
        <View key={o} style={styles.etiqueta}>
          <Icono nombre={ENVIOS[o].icono} tamano={16} color={colors.textoTinteVerde} />
          <Text style={styles.texto}>{ENVIOS[o].texto}</Text>
        </View>
      ))}
    </View>
  );
}

/** Para el formulario del producto: se marcan varias tocándolas. */
export function SelectorEnvios({
  valor,
  onCambiar,
}: {
  valor: OpcionEnvio[];
  onCambiar: (opciones: OpcionEnvio[]) => void;
}) {
  return (
    <View style={styles.lista}>
      {(Object.keys(ENVIOS) as OpcionEnvio[]).map((o) => {
        const activa = valor.includes(o);
        return (
          <Pressable
            key={o}
            onPress={() => onCambiar(alternarEnvio(valor, o))}
            style={[styles.opcion, activa && styles.opcionActiva]}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: activa }}>
            <Icono nombre={activa ? 'ok' : ENVIOS[o].icono} tamano={16} color={activa ? colors.crema : colors.verde} />
            <Text style={[styles.textoOpcion, activa && styles.textoActivo]}>{ENVIOS[o].texto}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.tinteVerde,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  texto: { fontSize: 13, fontWeight: '700', color: colors.textoTinteVerde },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  opcionActiva: { backgroundColor: colors.verde },
  textoOpcion: { fontSize: 14, fontWeight: '700', color: colors.verde },
  textoActivo: { color: colors.crema },
});
