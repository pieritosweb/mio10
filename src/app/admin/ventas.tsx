import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CalendarioRango } from '@/components/CalendarioRango';
import { Chip } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { RANGOS, fechaCorta, limitesRango, ventasPorTienda, type Rango, type VentaTienda } from '@/lib/admin';
import { formatoPrecio } from '@/lib/productos';
import { colors } from '@/theme/colors';

type Limites = [Date | null, Date | null];

/** Texto del rango para el resumen ("hasta" es exclusivo: se muestra el día anterior). */
function describir([desde, hasta]: Limites) {
  if (!desde && !hasta) return 'Desde el inicio';
  const fin = hasta ? new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate() - 1) : new Date();
  return `${desde ? fechaCorta(desde) : 'Inicio'} – ${fechaCorta(fin)}`;
}

export default function VentasAdmin() {
  const margen = useMargenInferior();
  const [rango, setRango] = useState<Rango>('mes');
  const [limites, setLimites] = useState<Limites>(() => limitesRango('mes'));
  const [calendario, setCalendario] = useState(false);
  // Se guarda junto con el rango que respondió: si no coincide con el actual, está cargando.
  const [resultado, setResultado] = useState<{ limites: Limites; ventas: VentaTienda[] } | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(
    () =>
      ventasPorTienda(limites[0], limites[1])
        .then((v) => {
          setResultado({ limites, ventas: v });
          setError(null);
        })
        .catch((e) => setError(e instanceof Error ? e.message : 'No se pudo cargar.')),
    [limites],
  );

  useEffect(() => {
    pedir();
  }, [pedir]);

  function refrescar() {
    setRefrescando(true);
    pedir().finally(() => setRefrescando(false));
  }

  const ventas = resultado?.ventas ?? [];
  const cargando = refrescando || (resultado?.limites !== limites && !error);

  function elegir(r: Rango) {
    // "Fechas…" abre el calendario; el rango cambia recién al elegir.
    if (r === 'fechas') return setCalendario(true);
    setRango(r);
    setLimites(limitesRango(r));
  }

  function aplicarFechas(desde: Date, hasta: Date) {
    setCalendario(false);
    setRango('fechas');
    // Se incluye el día final completo.
    setLimites([desde, new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate() + 1)]);
  }

  // Días elegidos antes (el final, inclusivo) para abrir el calendario donde quedó.
  const fechasElegidas: Limites =
    rango === 'fechas' && limites[0] && limites[1]
      ? [limites[0], new Date(limites[1].getFullYear(), limites[1].getMonth(), limites[1].getDate() - 1)]
      : [null, null];

  const total = ventas.reduce((s, v) => s + Number(v.total), 0);
  const pedidos = ventas.reduce((s, v) => s + Number(v.pedidos), 0);
  const unidades = ventas.reduce((s, v) => s + Number(v.unidades), 0);
  const conVentas = ventas.filter((v) => Number(v.pedidos) > 0);
  const sinVentas = ventas.length - conVentas.length;

  return (
    <FlatList
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      data={conVentas}
      keyExtractor={(v) => v.tienda}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={refrescar} colors={[colors.verde]} />}
      ListHeaderComponent={
        <View style={styles.cabecera}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rangos}>
            {RANGOS.map((r) => (
              <Chip key={r.clave} texto={r.texto} activo={rango === r.clave} onPress={() => elegir(r.clave)} />
            ))}
          </ScrollView>

          {rango === 'fechas' && (
            <Pressable style={styles.fecha} onPress={() => setCalendario(true)} accessibilityRole="button">
              <Icono nombre="calendario" color={colors.verde} tamano={20} />
              <Text style={styles.textoFecha}>{describir(limites)}</Text>
              <Text style={styles.cambiar}>Cambiar</Text>
            </Pressable>
          )}
          {calendario && (
            <CalendarioRango
              visible
              inicial={fechasElegidas}
              onCerrar={() => setCalendario(false)}
              onElegir={aplicarFechas}
            />
          )}

          <View style={styles.resumen}>
            <Text style={styles.periodo}>{describir(limites)}</Text>
            <Text style={styles.total}>{formatoPrecio(total)}</Text>
            <View style={styles.numeros}>
              <Numero valor={pedidos} texto={pedidos === 1 ? 'pedido' : 'pedidos'} />
              <Numero valor={unidades} texto={unidades === 1 ? 'planta' : 'plantas'} />
              <Numero valor={conVentas.length} texto={conVentas.length === 1 ? 'tienda' : 'tiendas'} />
            </View>
            <Text style={styles.nota}>Pedidos pagados, enviados o entregados, por fecha del pedido.</Text>
          </View>
          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      }
      renderItem={({ item, index }) => {
        const parte = total > 0 ? Number(item.total) / total : 0;
        return (
          <Pressable style={styles.fila} onPress={() => router.push(`/admin/${item.tienda}`)}>
            <View style={styles.filaArriba}>
              <Text style={styles.puesto}>{index + 1}</Text>
              <View style={styles.flex}>
                <Text style={styles.tienda} numberOfLines={1}>
                  {item.nombre}
                </Text>
                <Text style={styles.detalle}>
                  {item.pedidos} {Number(item.pedidos) === 1 ? 'pedido' : 'pedidos'} · {item.unidades}{' '}
                  {Number(item.unidades) === 1 ? 'planta' : 'plantas'} · {item.entregados} entregados
                </Text>
              </View>
              <Text style={styles.monto}>{formatoPrecio(Number(item.total))}</Text>
            </View>
            <View style={styles.barra}>
              <View style={[styles.relleno, { width: `${Math.max(parte * 100, 2)}%` }]} />
            </View>
          </Pressable>
        );
      }}
      ListEmptyComponent={cargando ? undefined : <Text style={styles.vacio}>Sin ventas en este periodo.</Text>}
      ListFooterComponent={
        sinVentas > 0 && !cargando ? (
          <Text style={styles.nota}>
            {sinVentas} {sinVentas === 1 ? 'tienda sin ventas' : 'tiendas sin ventas'} en este periodo.
          </Text>
        ) : undefined
      }
    />
  );
}

function Numero({ valor, texto }: { valor: number; texto: string }) {
  return (
    <View style={styles.numero}>
      <Text style={styles.valorNumero}>{valor}</Text>
      <Text style={styles.textoNumero}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  cabecera: { gap: 12 },
  rangos: { gap: 8 },
  fecha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  textoFecha: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.texto },
  cambiar: { fontSize: 13, fontWeight: '800', color: colors.verde },
  resumen: {
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.verde,
    padding: 16,
    gap: 6,
  },
  periodo: { fontSize: 12, fontWeight: '700', color: colors.textoSuave },
  total: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 26, color: colors.coral },
  numeros: { flexDirection: 'row', gap: 20 },
  numero: { gap: 0 },
  valorNumero: { fontSize: 16, fontWeight: '800', color: colors.texto },
  textoNumero: { fontSize: 11, color: colors.textoSuave },
  nota: { fontSize: 11, color: colors.textoTenue },
  error: { color: colors.error, fontSize: 13 },
  flex: { flex: 1, gap: 2 },
  fila: {
    backgroundColor: colors.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 12,
    gap: 10,
  },
  filaArriba: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  puesto: { width: 22, textAlign: 'center', fontSize: 15, fontWeight: '900', color: colors.textoTenue },
  tienda: { fontSize: 15, fontWeight: '800', color: colors.texto },
  detalle: { fontSize: 12, color: colors.textoSuave },
  monto: { fontSize: 15, fontWeight: '800', color: colors.coral },
  barra: { height: 6, borderRadius: 3, backgroundColor: colors.superficieAlta, overflow: 'hidden' },
  relleno: { height: 6, borderRadius: 3, backgroundColor: colors.verde },
  vacio: { textAlign: 'center', color: colors.textoSuave, marginTop: 24 },
});
