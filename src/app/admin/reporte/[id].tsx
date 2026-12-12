import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, Tarjeta } from '@/components/Formulario';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import {
  ESTADO_REPORTE,
  TIPO_REPORTE,
  listarReportes,
  ocultarProducto,
  resolverReporte,
  type ReporteAdmin,
} from '@/lib/admin';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

const fecha = (iso: string) => new Date(iso).toLocaleString('es-PE', { dateStyle: 'short', timeStyle: 'short' });

export default function DetalleReporte() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const margen = useMargenInferior(24);
  const [reporte, setReporte] = useState<ReporteAdmin | null>(null);
  // Los demás reportes sobre el mismo producto, tienda o usuario.
  const [relacionados, setRelacionados] = useState<ReporteAdmin[]>([]);
  const [cargando, setCargando] = useState(true);
  const [nota, setNota] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(
    () =>
      listarReportes().then((todos) => {
        const r = todos.find((x) => x.id === id) ?? null;
        setReporte(r);
        setRelacionados(r ? todos.filter((x) => x.id !== r.id && x.tipo === r.tipo && x.objetivo === r.objetivo) : []);
      }),
    [id],
  );

  useEffect(() => {
    cargar()
      .catch((e) => alerta('Ups', e instanceof Error ? e.message : 'No se pudo cargar.'))
      .finally(() => setCargando(false));
  }, [cargar]);

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  if (!reporte) return <Text style={[styles.centro, styles.vacio]}>No encontramos este reporte.</Text>;

  const tipo = TIPO_REPORTE[reporte.tipo];
  const estado = ESTADO_REPORTE[reporte.estado];
  const abierto = reporte.estado === 'abierto';
  const otrosAbiertos = relacionados.filter((r) => r.estado === 'abierto').length;

  async function ejecutar(accion: () => Promise<void>, mensaje: string, volver = true) {
    setOcupado(true);
    try {
      await accion();
      alerta('Listo', mensaje);
      if (volver) router.back();
      else await cargar();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo completar.');
    } finally {
      setOcupado(false);
    }
  }

  function resolver(nuevo: 'revisado' | 'descartado') {
    const total = otrosAbiertos + 1;
    alerta(
      nuevo === 'revisado' ? 'Marcar con acción' : 'Descartar reporte',
      `${total > 1 ? `Se cerrarán los ${total} reportes abiertos sobre esto` : 'Se cerrará el reporte'} y avisaremos a quien reportó.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          onPress: () =>
            ejecutar(
              () => resolverReporte(reporte!.id, nuevo, nota),
              nuevo === 'revisado' ? 'Reporte cerrado con acción.' : 'Reporte descartado.',
            ),
        },
      ],
    );
  }

  function ocultar() {
    alerta('Ocultar producto', 'Saldrá del catálogo y avisaremos a la tienda. El reporte sigue abierto.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Ocultar',
        style: 'destructive',
        onPress: () => ejecutar(() => ocultarProducto(reporte!.objetivo), 'Producto oculto.', false),
      },
    ]);
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={[styles.contenido, margen]}>
      <Tarjeta titulo={`${tipo.texto} reportado`}>
        <Text style={styles.objetivo}>{reporte.objetivo_nombre?.trim() || `${tipo.texto} eliminado`}</Text>
        <Text style={[styles.estado, { backgroundColor: estado.fondo, color: estado.color }]}>{estado.texto}</Text>
        <Text style={styles.motivo}>{reporte.motivo}</Text>
        <Text style={styles.suave}>
          Por{' '}
          {reporte.reportante_nombre?.trim() || (reporte.reportante ? 'un usuario sin nombre' : 'una cuenta borrada')} ·{' '}
          {fecha(reporte.creado_en)}
        </Text>
        {reporte.nota && <Text style={styles.suave}>Nota: {reporte.nota}</Text>}
        {reporte.resuelto_en && <Text style={styles.suave}>Resuelto el {fecha(reporte.resuelto_en)}</Text>}
      </Tarjeta>

      <Tarjeta titulo="Revisar">
        <View style={styles.botones}>
          {reporte.tipo === 'producto' && reporte.objetivo_nombre && (
            <Boton
              texto="Ver producto"
              icono="ver"
              variante="secundario"
              onPress={() => router.push(`/producto/${reporte.objetivo}`)}
            />
          )}
          {reporte.objetivo_tienda && (
            <Boton
              texto="Ficha de la tienda (suspender)"
              icono="tienda"
              variante="secundario"
              onPress={() => router.push(`/admin/${reporte.objetivo_tienda}`)}
            />
          )}
          {reporte.objetivo_usuario && (
            <Boton
              texto={reporte.tipo === 'usuario' ? 'Ver usuario' : 'Ver dueño'}
              icono="perfil"
              variante="secundario"
              onPress={() => router.push(`/admin/usuario/${reporte.objetivo_usuario}`)}
            />
          )}
          {reporte.reportante && (
            <Boton
              texto="Ver quién reportó"
              icono="usuarios"
              variante="secundario"
              onPress={() => router.push(`/admin/usuario/${reporte.reportante}`)}
            />
          )}
          {reporte.tipo === 'producto' && reporte.objetivo_nombre && (
            <Boton texto="Ocultar producto" icono="archivar" variante="peligro" cargando={ocupado} onPress={ocultar} />
          )}
        </View>
      </Tarjeta>

      {relacionados.length > 0 && (
        <Tarjeta titulo={`Otros reportes sobre esto (${relacionados.length})`}>
          {relacionados.map((r) => (
            <View key={r.id} style={styles.relacionado}>
              <Text style={styles.motivoCorto}>{r.motivo}</Text>
              <Text style={styles.suave}>
                {ESTADO_REPORTE[r.estado].texto} · {fecha(r.creado_en)}
              </Text>
            </View>
          ))}
        </Tarjeta>
      )}

      {abierto && (
        <Tarjeta titulo="Cerrar el reporte">
          <Campo
            etiqueta="Nota interna (opcional)"
            value={nota}
            onChangeText={setNota}
            maxLength={500}
            multiline
            placeholder="Qué revisaste o qué hiciste"
          />
          <Boton texto="Tomé acción" icono="ok" cargando={ocupado} onPress={() => resolver('revisado')} />
          <Boton
            texto="Descartar (no hay falta)"
            icono="cerrar"
            variante="secundario"
            cargando={ocupado}
            onPress={() => resolver('descartado')}
          />
        </Tarjeta>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: colors.fondo },
  contenido: { padding: 16, gap: 16 },
  centro: { flex: 1, backgroundColor: colors.fondo },
  vacio: { textAlign: 'center', color: colors.textoSuave, paddingTop: 48 },
  objetivo: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, color: colors.texto },
  estado: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  motivo: { fontSize: 15, color: colors.texto, lineHeight: 19 },
  motivoCorto: { fontSize: 13, color: colors.texto },
  suave: { fontSize: 12, color: colors.textoSuave },
  botones: { gap: 8 },
  relacionado: { gap: 2, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.borde },
});
