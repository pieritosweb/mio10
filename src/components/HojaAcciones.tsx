import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icono, type NombreIcono } from '@/components/Icono';
import { colors } from '@/theme/colors';

export type Accion = {
  icono: NombreIcono;
  texto: string;
  peligro?: boolean;
  onPress: () => void;
};

/** Hoja que sube desde abajo con acciones en círculos (menú de los tres puntos). */
export function HojaAcciones({
  visible,
  acciones,
  onCerrar,
}: {
  visible: boolean;
  acciones: Accion[];
  onCerrar: () => void;
}) {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar}>
      <Pressable style={styles.velo} onPress={onCerrar} accessibilityLabel="Cerrar">
        <Pressable style={[styles.hoja, { paddingBottom: 28 + bottom }]} onPress={() => {}}>
          <View style={styles.asa} />
          <View style={styles.fila}>
            {acciones.map((a) => (
              <Pressable
                key={a.texto}
                style={styles.accion}
                accessibilityRole="button"
                onPress={() => {
                  onCerrar();
                  a.onPress();
                }}>
                <View style={styles.circulo}>
                  <Icono nombre={a.icono} tamano={28} color={a.peligro ? colors.error : colors.verde} />
                </View>
                <Text style={[styles.texto, a.peligro && styles.textoPeligro]}>{a.texto}</Text>
              </Pressable>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.55)' },
  hoja: {
    backgroundColor: colors.superficie,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 20,
  },
  asa: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: colors.borde },
  fila: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-evenly', rowGap: 20 },
  accion: { width: 104, alignItems: 'center', gap: 8 },
  circulo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.superficieAlta,
    borderWidth: 1,
    borderColor: colors.borde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texto: { fontSize: 13, fontWeight: '700', color: colors.texto, textAlign: 'center' },
  textoPeligro: { color: colors.error },
});
