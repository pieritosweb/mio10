import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CalendarioRango } from '@/components/CalendarioRango';
import { Chip } from '@/components/Formulario';
import { Icono, type NombreIcono } from '@/components/Icono';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { RANGOS, fechaCorta, limitesRango, type Rango } from '@/lib/admin';
import { formatoPrecio } from '@/lib/productos';
import { misEstadisticas, type Estadisticas } from '@/lib/vendedor';
import { colors } from '@/theme/colors';

type Limites = [Date | null, Date | null];

/** Texto del rango ("hasta" es exclusivo: se muestra el día anterior). */
function describir([desde, hasta]: Limites) {
  if (!desde && !hasta) return 'Desde que abriste tu tienda';
  const fin = hasta ? new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate() - 1) : new Date();
  return `${desde ? fechaCorta(desde) : 'Inicio'} – ${fechaCorta(fin)}`;
}

/** Ventas, seguidores, vistas y plantas destacadas de la tienda en un rango de fechas. */
export default function EstadisticasTienda() {
  const margen = useMargenInferior();
  const [rango, setRango] = useState<Rango>('30d');
  const [limites, setLimites] = useState<Limites>(() => limitesRango('30d'));
  const [calendario, setCalendario] = useState(false);
  // Se guarda con el rango que respondió: si no coincide con el actual, está cargando.
  const [resultado, setResultado] = useState<{ limites: Limites; datos: Estadisticas } | null>(null);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pedir = useCallback(
    () =>
      misEstadisticas(limites[0], limites[1])
        .then((datos) => {
          setResultado({ limites, datos });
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

  function elegir(r: Rango) {
    if (r === 'fechas') return setCalendario(true);
    setRango(r);
    setLimites(limitesRango(r));
  }

  function aplicarFechas(desde: Date, hasta: Date) {
    setCalendario(false);
    setRango('fechas');
    setLimites([desde, new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate() + 1)]);
  }

  const fechasElegidas: Limites =
    rango === 'fechas' && limites[0] && limites[1]
      ? [limites[0], new Date(limites[1].getFullYear(), limites[1].getMonth(), limites[1].getDate() - 1)]
      : [null, null];

  const d = resultado?.datos;
  const cargando = refrescando || (resultado?.limites !== limites && !error);

  return (
    <ScrollView
      style={styles.lista}
      contentContainerStyle={[styles.contenido, margen]}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={refrescar} colors={[colors.verde]} />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rangos}>
        {RANGOS.map((r) => (
          <Chip key={r.clave} texto={r.texto} activo={rango === r.clave} onPress={() => elegir(r.clave)} />
        ))}
      </ScrollView>
      {rango === 'fechas' && (
        <Pressable style={styles.fecha} onPress={() => setCalendario(true)} accessibilityRole="button">
          <Icono nombre="calendario" color={colors.verde} tamano={18} />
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
      {error && <Text style={styles.error}>{error}</Text>}

      {d && (
        <>
          <View style={styles.resumen}>
            <Text style={styles.periodo}>{describir(limites)}</Text>
            <Text style={styles.total}>{formatoPrecio(Number(d.total))}</Text>
            <Text style={styles.nota}>Ventas de pedidos pagados, enviados o entregados.</Text>
          </View>

          <View style={styles.cuadricula}>
            <Dato icono="pedidos" valor={d.pedidos} texto={d.pedidos === 1 ? 'pedido' : 'pedidos'} />
            <Dato icono="planta" valor={d.unidades} texto={d.unidades === 1 ? 'planta vendida' : 'plantas vendidas'} />
            <Dato icono="ok" valor={d.entregados} texto={d.entregados === 1 ? 'entregado' : 'entregados'} />
            <Dato icono="usuarios" valor={d.seguidores_nuevos} texto={`seguidores nuevos · ${d.seguidores} en total`} />
            <Dato
              icono="ver"
              valor={d.vistas}
              texto={d.vistas === 1 ? 'vista a tus plantas' : 'vistas a tus plantas'}
            />
            <Dato
              icono="favoritoLleno"
              valor={d.favoritos}
              texto={d.favoritos === 1 ? 'guardada en favoritos hoy' : 'guardadas en favoritos hoy'}
            />
          </View>

          <Ranking
            titulo="Más vendidas"
            vacio="Aún no hay ventas en este rango."
            filas={d.mas_vendidos.map((p) => ({
              id: p.producto,
              titulo: p.titulo,
              detalle: `${p.unidades} ${p.unidades === 1 ? 'unidad' : 'unidades'} · ${formatoPrecio(Number(p.monto))}`,
            }))}
          />
          <Ranking
            titulo="Más vistas"
            vacio="Aún nadie ha visto tus plantas en este rango."
            filas={d.mas_vistos.map((p) => ({
              id: p.producto,
              titulo: p.titulo,
              detalle: `${p.vistas} ${p.vistas === 1 ? 'vista' : 'vistas'}`,
            }))}
          />
        </>
      )}
    </ScrollView>
  );
}

function Dato({ icono, valor, texto }: { icono: NombreIcono; valor: number; texto: string }) {
  return (
    <View style={styles.dato}>
      <Icono nombre={icono} tamano={18} color={colors.verde} />
      <Text style={styles.valorDato}>{valor}</Text>
      <Text style={styles.textoDato}>{texto}</Text>
    </View>
  );
}

function Ranking({
  titulo,
  vacio,
  filas,
}: {
  titulo: string;
  vacio: string;
  filas: { id: string | null; titulo: string; detalle: string }[];
}) {
  return (
    <View style={styles.tarjeta}>
      <Text style={styles.tituloTarjeta}>{titulo}</Text>
      {filas.length === 0 ? (
        <Text style={styles.nota}>{vacio}</Text>
      ) : (
        filas.map((f, i) => (
          <Pressable
            key={f.id ?? f.titulo}
            style={styles.filaRanking}
            disabled={!f.id}
            onPress={() => f.id && router.push(`/producto/${f.id}`)}>
            <Text style={styles.puesto}>{i + 1}</Text>
            <View style={styles.flex}>
              <Text style={styles.nombre} numberOfLines={1}>
                {f.titulo}
              </Text>
              <Text style={styles.nota}>{f.detalle}</Text>
            </View>
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  lista: { backgroundColor: colors.fondo },
  contenido: { padding: 12, gap: 10 },
  rangos: { gap: 6 },
  fecha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficie,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 10,
  },
  textoFecha: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.texto },
  cambiar: { fontSize: 12, fontWeight: '800', color: colors.verde },
  error: { color: colors.error, fontSize: 13 },
  resumen: {
    backgroundColor: colors.superficie,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: colors.verde,
    padding: 14,
    gap: 2,
  },
  periodo: { fontSize: 11, fontWeight: '700', color: colors.textoSuave },
  total: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.coral },
  nota: { fontSize: 11, color: colors.textoSuave },
  cuadricula: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dato: {
    width: '48.8%',
    backgroundColor: colors.superficie,
    borderRadius: 12,
    padding: 10,
    gap: 2,
  },
  valorDato: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 17, color: colors.texto },
  textoDato: { fontSize: 11, color: colors.textoSuave },
  tarjeta: { backgroundColor: colors.superficie, borderRadius: 14, padding: 12, gap: 8 },
  tituloTarjeta: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.texto },
  filaRanking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  puesto: {
    width: 22,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    color: colors.verde,
    textAlign: 'center',
  },
  flex: { flex: 1 },
  nombre: { fontSize: 13, fontWeight: '700', color: colors.texto },
});
