import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';

export type BotonDialogo = {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
};

type Dialogo = { titulo: string; mensaje?: string; botones: BotonDialogo[] };

const oyentes = new Set<(d: Dialogo) => void>();

/**
 * Diálogo con el estilo de Mío 10, en lugar del nativo de Android.
 * Misma forma que Alert.alert(titulo, mensaje, botones); sin botones muestra "Entendido".
 */
export function alerta(titulo: string, mensaje?: string, botones?: BotonDialogo[]) {
  const d: Dialogo = { titulo, mensaje, botones: botones?.length ? botones : [{ text: 'Entendido' }] };
  if (oyentes.size === 0) return; // sin capa montada (no debería pasar)
  oyentes.forEach((o) => o(d));
}

/** Va una vez en el layout raíz, después del Stack. Si llegan varios, se muestran en orden. */
export function CapaDialogo() {
  const [cola, setCola] = useState<Dialogo[]>([]);

  useEffect(() => {
    const oyente = (d: Dialogo) => setCola((c) => [...c, d]);
    oyentes.add(oyente);
    return () => {
      oyentes.delete(oyente);
    };
  }, []);

  const actual = cola[0];
  if (!actual) return null;

  const cerrar = () => setCola((c) => c.slice(1));
  const cancelar = actual.botones.find((b) => b.style === 'cancel');
  // La acción principal va a la derecha (o abajo) y la de cancelar primero, como en Android.
  const ordenados = [...actual.botones].sort((a, b) => (a.style === 'cancel' ? -1 : b.style === 'cancel' ? 1 : 0));
  const enFila = ordenados.length <= 2;

  function tocar(b: BotonDialogo) {
    cerrar();
    b.onPress?.();
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => (cancelar ? tocar(cancelar) : cerrar())}>
      <View style={styles.velo}>
        <View style={styles.tarjeta} accessibilityRole="alert">
          <Text style={styles.titulo}>{actual.titulo}</Text>
          {!!actual.mensaje && <Text style={styles.mensaje}>{actual.mensaje}</Text>}
          <View style={[styles.botones, enFila && styles.enFila]}>
            {ordenados.map((b, i) => {
              const principal = b.style !== 'cancel' && i === ordenados.length - 1;
              const peligro = b.style === 'destructive';
              return (
                <Pressable
                  key={`${b.text}-${i}`}
                  onPress={() => tocar(b)}
                  accessibilityRole="button"
                  style={({ pressed }) => [
                    styles.boton,
                    enFila && styles.flex,
                    principal && (peligro ? styles.botonPeligro : styles.botonPrincipal),
                    !principal && peligro && styles.botonPeligroSuave,
                    pressed && styles.presionado,
                  ]}>
                  <Text
                    style={[
                      styles.textoBoton,
                      principal && (peligro ? styles.textoPeligro : styles.textoPrincipal),
                      !principal && peligro && styles.textoPeligro,
                    ]}
                    numberOfLines={2}>
                    {b.text ?? 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 28 },
  tarjeta: {
    backgroundColor: colors.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 20,
    gap: 10,
  },
  titulo: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: colors.texto },
  mensaje: { fontSize: 13, lineHeight: 18, color: colors.textoSuave },
  botones: { gap: 8, marginTop: 8 },
  enFila: { flexDirection: 'row' },
  flex: { flex: 1 },
  boton: {
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: colors.borde,
  },
  botonPrincipal: { backgroundColor: colors.verde, borderColor: colors.verde },
  botonPeligro: { backgroundColor: colors.tinteRojo, borderColor: colors.error },
  botonPeligroSuave: { borderColor: colors.error },
  presionado: { opacity: 0.75 },
  textoBoton: { fontSize: 13, fontWeight: '800', color: colors.texto, textAlign: 'center' },
  textoPrincipal: { color: '#FFFFFF' },
  textoPeligro: { color: colors.textoTinteRojo },
});
