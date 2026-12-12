import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Formulario';
import { colors } from '@/theme/colors';

const DIAS = 8;
const MINUTOS = [0, 15, 30, 45];
const HORAS = Array.from({ length: 24 }, (_, h) => h);

function mismoDia(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function nombreDia(d: Date, i: number) {
  if (i === 0) return 'Hoy';
  if (i === 1) return 'Mañana';
  return d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' });
}

function textoHora(h: number) {
  return `${String(h).padStart(2, '0')}:00`;
}

/** "vie 15 dic, 20:30" */
export function textoFechaDrop(d: Date) {
  const dia = d.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric', month: 'short' });
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dia}, ${String(d.getHours()).padStart(2, '0')}:${min}`;
}

/** Mañana a las 20:00: hora por defecto de un drop nuevo. */
export function fechaDropInicial() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(20, 0, 0, 0);
  return d;
}

/** Selector de día, hora y minuto con chips (sin datetimepicker nativo). */
export function SelectorFecha({ valor, onCambio }: { valor: Date; onCambio: (d: Date) => void }) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const dias = Array.from({ length: DIAS }, (_, i) => {
    const d = new Date(hoy);
    d.setDate(hoy.getDate() + i);
    return d;
  });

  function cambiar(cambios: { dia?: Date; hora?: number; minuto?: number }) {
    const d = new Date(cambios.dia ?? valor);
    d.setHours(cambios.hora ?? valor.getHours(), cambios.minuto ?? valor.getMinutes(), 0, 0);
    onCambio(d);
  }

  return (
    <View style={styles.contenedor}>
      <Text style={styles.etiqueta}>Día</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fila}>
        {dias.map((d, i) => (
          <Chip key={i} texto={nombreDia(d, i)} activo={mismoDia(d, valor)} onPress={() => cambiar({ dia: d })} />
        ))}
      </ScrollView>
      <Text style={styles.etiqueta}>Hora</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fila}>
        {HORAS.map((h) => (
          <Chip key={h} texto={textoHora(h)} activo={valor.getHours() === h} onPress={() => cambiar({ hora: h })} />
        ))}
      </ScrollView>
      <Text style={styles.etiqueta}>Minuto</Text>
      <View style={styles.fila}>
        {MINUTOS.map((m) => (
          <Chip
            key={m}
            texto={`:${String(m).padStart(2, '0')}`}
            activo={valor.getMinutes() === m}
            onPress={() => cambiar({ minuto: m })}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 8 },
  etiqueta: { fontSize: 13, fontWeight: '700', color: colors.texto },
  fila: { flexDirection: 'row', gap: 8 },
});
