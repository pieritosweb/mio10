import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { colors } from '@/theme/colors';

const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
const DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

const soloDia = (f: Date) => new Date(f.getFullYear(), f.getMonth(), f.getDate());
const mismoDia = (a: Date | null, b: Date) => !!a && a.getTime() === b.getTime();

/** Días del mes en semanas que empiezan el lunes; null en los huecos. */
function semanas(anio: number, mes: number) {
  const hueco = (new Date(anio, mes, 1).getDay() + 6) % 7;
  const total = new Date(anio, mes + 1, 0).getDate();
  const celdas: (Date | null)[] = [
    ...Array<null>(hueco).fill(null),
    ...Array.from({ length: total }, (_, i) => new Date(anio, mes, i + 1)),
  ];
  while (celdas.length % 7) celdas.push(null);
  return Array.from({ length: celdas.length / 7 }, (_, i) => celdas.slice(i * 7, i * 7 + 7));
}

/**
 * Calendario en un modal para elegir un rango: primer toque, día inicial; segundo, día final.
 * Devuelve ambos días (el final incluido). No deja elegir días futuros.
 */
export function CalendarioRango({
  visible,
  inicial,
  onCerrar,
  onElegir,
}: {
  visible: boolean;
  inicial: [Date | null, Date | null];
  onCerrar: () => void;
  onElegir: (desde: Date, hasta: Date) => void;
}) {
  const hoy = soloDia(new Date());
  const [desde, setDesde] = useState<Date | null>(inicial[0]);
  const [hasta, setHasta] = useState<Date | null>(inicial[1]);
  const [mes, setMes] = useState(() => {
    const base = inicial[1] ?? inicial[0] ?? hoy;
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const esMesActual = mes.getFullYear() === hoy.getFullYear() && mes.getMonth() === hoy.getMonth();

  function tocar(dia: Date) {
    // Sin inicio, o con un rango ya completo: empieza uno nuevo.
    if (!desde || hasta) {
      setDesde(dia);
      setHasta(null);
    } else if (dia < desde) {
      setDesde(dia);
    } else {
      setHasta(dia);
    }
  }

  function mover(delta: number) {
    setMes(new Date(mes.getFullYear(), mes.getMonth() + delta, 1));
  }

  const indicacion = !desde
    ? 'Toca el día inicial'
    : !hasta
      ? 'Ahora toca el día final (o el mismo día)'
      : `${desde.toLocaleDateString('es-PE')} – ${hasta.toLocaleDateString('es-PE')}`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <Pressable style={styles.velo} onPress={onCerrar}>
        {/* Detiene el toque para que no cierre al tocar dentro. */}
        <Pressable style={styles.hoja} onPress={() => {}}>
          <View style={styles.cabecera}>
            <Pressable onPress={() => mover(-1)} hitSlop={12} accessibilityLabel="Mes anterior">
              <Icono nombre="siguiente" color={colors.verde} style={styles.atras} />
            </Pressable>
            <Text style={styles.mes}>
              {MESES[mes.getMonth()]} {mes.getFullYear()}
            </Text>
            <Pressable onPress={() => mover(1)} disabled={esMesActual} hitSlop={12} accessibilityLabel="Mes siguiente">
              <Icono nombre="siguiente" color={esMesActual ? colors.borde : colors.verde} />
            </Pressable>
          </View>

          <View style={styles.semana}>
            {DIAS.map((d, i) => (
              <Text key={i} style={[styles.celda, styles.diaSemana]}>
                {d}
              </Text>
            ))}
          </View>

          {semanas(mes.getFullYear(), mes.getMonth()).map((semana, i) => (
            <View key={i} style={styles.semana}>
              {semana.map((dia, j) => {
                if (!dia) return <View key={j} style={styles.celda} />;
                const futuro = dia > hoy;
                const extremo = mismoDia(desde, dia) || mismoDia(hasta, dia);
                const dentro = !!desde && !!hasta && dia > desde && dia < hasta;
                return (
                  <Pressable
                    key={j}
                    style={[styles.celda, dentro && styles.dentro]}
                    disabled={futuro}
                    onPress={() => tocar(dia)}
                    accessibilityLabel={dia.toLocaleDateString('es-PE')}>
                    <View
                      style={[styles.circulo, extremo && styles.extremo, mismoDia(hoy, dia) && !extremo && styles.hoy]}>
                      <Text style={[styles.numero, futuro && styles.futuro, extremo && styles.numeroExtremo]}>
                        {dia.getDate()}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}

          <Text style={styles.indicacion}>{indicacion}</Text>
          <View style={styles.botones}>
            <View style={styles.flex}>
              <Boton texto="Cancelar" variante="secundario" onPress={onCerrar} />
            </View>
            <View style={styles.flex}>
              <Boton
                texto="Ver ventas"
                icono="calendario"
                deshabilitado={!desde}
                onPress={() => desde && onElegir(desde, hasta ?? desde)}
              />
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  velo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 16 },
  hoja: {
    backgroundColor: colors.superficie,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 16,
    gap: 4,
  },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  atras: { transform: [{ scaleX: -1 }] },
  mes: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.texto },
  semana: { flexDirection: 'row' },
  celda: { flex: 1, height: 42, alignItems: 'center', justifyContent: 'center' },
  diaSemana: {
    height: 28,
    textAlign: 'center',
    textAlignVertical: 'center',
    fontSize: 11,
    fontWeight: '800',
    color: colors.textoTenue,
  },
  dentro: { backgroundColor: colors.tinteVerde },
  circulo: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  extremo: { backgroundColor: colors.verde },
  hoy: { borderWidth: 1.5, borderColor: colors.verde },
  numero: { fontSize: 14, fontWeight: '600', color: colors.texto },
  numeroExtremo: { color: colors.crema, fontWeight: '900' },
  futuro: { color: colors.borde },
  indicacion: { textAlign: 'center', fontSize: 13, color: colors.textoSuave, marginVertical: 8 },
  botones: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
