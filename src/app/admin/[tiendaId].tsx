import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, PantallaFormulario, Tarjeta } from '@/components/Formulario';
import { FotoProducto } from '@/components/FotoProducto';
import { liberarProducto, productosOcultos } from '@/lib/admin';
import { enlaceWhatsApp } from '@/lib/ordenes';
import {
  aprobarTienda,
  obtenerSolicitud,
  rechazarVerificacion,
  suspenderTienda,
  urlsDocumentos,
  type SolicitudDetalle,
} from '@/lib/verificacion';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

const ETIQUETAS_FOTO = ['DNI anverso', 'DNI reverso', 'Selfie con DNI'];

type Oculto = Awaited<ReturnType<typeof productosOcultos>>[number];

/** Productos que un admin ocultó; liberarlos permite que la tienda los vuelva a publicar. */
function ProductosOcultos({ tiendaId }: { tiendaId: string }) {
  const [ocultos, setOcultos] = useState<Oculto[]>([]);

  useEffect(() => {
    productosOcultos(tiendaId).then(setOcultos).catch(console.warn);
  }, [tiendaId]);

  function liberar(p: Oculto) {
    alerta('Liberar producto', `"${p.titulo}" quedará como borrador y la tienda podrá volver a publicarlo.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Liberar',
        onPress: async () => {
          try {
            await liberarProducto(p.id);
            setOcultos((os) => os.filter((o) => o.id !== p.id));
          } catch (e) {
            alerta('Ups', e instanceof Error ? e.message : 'No se pudo liberar.');
          }
        },
      },
    ]);
  }

  if (ocultos.length === 0) return null;
  return (
    <Tarjeta titulo={`Productos ocultos (${ocultos.length})`}>
      {ocultos.map((p) => (
        <View key={p.id} style={styles.oculto}>
          <FotoProducto ruta={p.fotos[0]} style={styles.miniatura} />
          <Text style={[styles.texto, styles.flex]} numberOfLines={2}>
            {p.titulo}
          </Text>
          <Pressable style={styles.liberar} onPress={() => liberar(p)} accessibilityRole="button">
            <Text style={styles.textoLiberar}>Liberar</Text>
          </Pressable>
        </View>
      ))}
    </Tarjeta>
  );
}

export default function DetalleSolicitud() {
  const { tiendaId } = useLocalSearchParams<{ tiendaId: string }>();
  const [solicitud, setSolicitud] = useState<SolicitudDetalle | null>(null);
  const [fotos, setFotos] = useState<string[]>([]);
  const [ampliada, setAmpliada] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [motivo, setMotivo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const aplicar = useCallback(async (s: SolicitudDetalle | null) => {
    setSolicitud(s);
    if (s) setFotos(await urlsDocumentos([s.dni_frente_path, s.dni_reverso_path, s.selfie_path]));
  }, []);

  useEffect(() => {
    obtenerSolicitud(tiendaId)
      .then(aplicar)
      .catch((e) => alerta('Ups', e instanceof Error ? e.message : 'No se pudo cargar.'))
      .finally(() => setCargando(false));
  }, [tiendaId, aplicar]);

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  if (!solicitud) return <Text style={[styles.centro, styles.texto]}>Esta tienda aún no envía su verificación.</Text>;

  const tienda = solicitud.tiendas;
  const duenio = tienda?.perfiles;

  async function ejecutar(accion: () => Promise<void>, mensaje: string) {
    setOcupado(true);
    try {
      await accion();
      alerta('Listo', mensaje);
      router.back();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo completar.');
    } finally {
      setOcupado(false);
    }
  }

  function confirmar(titulo: string, detalle: string, accion: () => Promise<void>, mensaje: string) {
    alerta(titulo, detalle, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Confirmar', onPress: () => ejecutar(accion, mensaje) },
    ]);
  }

  const pendiente = solicitud.estado === 'pendiente';
  const suspendida = tienda?.estado === 'suspendida';
  const activa = tienda?.estado === 'aprobada';

  return (
    <PantallaFormulario>
      <Tarjeta titulo={tienda?.nombre ?? 'Tienda'}>
        <Dato etiqueta="Estado de la tienda" valor={tienda?.estado} />
        <Dato etiqueta="Verificación" valor={solicitud.estado} />
        <Dato etiqueta="Ciudad" valor={tienda?.ciudad} />
        <Dato etiqueta="Descripción" valor={tienda?.descripcion} />
        {suspendida && <Dato etiqueta="Motivo de suspensión" valor={tienda?.motivo_suspension} />}
        {solicitud.estado === 'rechazada' && <Dato etiqueta="Motivo de rechazo" valor={solicitud.motivo_rechazo} />}
      </Tarjeta>

      <Tarjeta titulo="Identidad">
        <Dato etiqueta="Nombre en el DNI" valor={solicitud.nombre_completo} />
        <Dato etiqueta="DNI" valor={solicitud.dni} />
        <Dato etiqueta="RUC" valor={solicitud.ruc ?? 'No registró'} />
        <Dato etiqueta="Nombre en la app" valor={duenio?.nombre ?? 'Sin nombre'} />
        <Dato etiqueta="Celular" valor={duenio?.telefono ? `+${duenio.telefono}` : null} />
        {tienda?.whatsapp && (
          <Pressable
            onPress={() =>
              Linking.openURL(
                enlaceWhatsApp(tienda.whatsapp!, 'Hola, te escribimos de Mío 10 por la verificación de tu tienda.'),
              )
            }>
            <Text style={styles.enlace}>Escribir por WhatsApp</Text>
          </Pressable>
        )}
      </Tarjeta>

      <Tarjeta titulo="Documentos">
        <Text style={styles.ayuda}>Compara el nombre, la foto del DNI y la selfie. Toca una foto para ampliarla.</Text>
        <View style={styles.galeria}>
          {fotos.map((url, i) => (
            <Pressable key={url} style={styles.foto} onPress={() => setAmpliada(url)}>
              <Image source={url} style={StyleSheet.absoluteFill} contentFit="cover" />
              <Text style={styles.etiquetaFoto}>{ETIQUETAS_FOTO[i]}</Text>
            </Pressable>
          ))}
        </View>
      </Tarjeta>

      <ProductosOcultos tiendaId={tiendaId} />

      {(pendiente || activa) && (
        <Campo
          etiqueta={pendiente ? 'Motivo (solo si rechazas)' : 'Motivo (solo si suspendes)'}
          value={motivo}
          onChangeText={setMotivo}
          multiline
          maxLength={500}
          autoCapitalize="sentences"
          placeholder={
            pendiente ? 'Ej.: la selfie no muestra el DNI completo.' : 'Ej.: reportes de estafa confirmados.'
          }
        />
      )}

      {pendiente && (
        <>
          <Boton
            texto="Aprobar tienda"
            icono="ok"
            cargando={ocupado}
            onPress={() =>
              confirmar(
                '¿Aprobar esta tienda?',
                'Sus productos publicados aparecerán en el feed.',
                () => aprobarTienda(tiendaId),
                'Tienda aprobada.',
              )
            }
          />
          <Boton
            texto="Rechazar verificación"
            icono="cerrar"
            variante="peligro"
            deshabilitado={!motivo.trim() || ocupado}
            onPress={() =>
              confirmar(
                '¿Rechazar la verificación?',
                'El vendedor verá el motivo y podrá reenviar.',
                () => rechazarVerificacion(tiendaId, motivo),
                'Verificación rechazada.',
              )
            }
          />
        </>
      )}

      {activa && !pendiente && (
        <Boton
          texto="Suspender tienda"
          icono="bloquear"
          variante="peligro"
          deshabilitado={!motivo.trim() || ocupado}
          onPress={() =>
            confirmar(
              '¿Suspender esta tienda?',
              'Sus productos dejarán de verse en el feed.',
              () => suspenderTienda(tiendaId, motivo),
              'Tienda suspendida.',
            )
          }
        />
      )}

      {suspendida && solicitud.estado === 'aprobada' && (
        <Boton
          texto="Reactivar tienda"
          icono="ok"
          cargando={ocupado}
          onPress={() =>
            confirmar(
              '¿Reactivar esta tienda?',
              'Volverá a aparecer en el feed.',
              () => aprobarTienda(tiendaId),
              'Tienda reactivada.',
            )
          }
        />
      )}

      <Modal visible={!!ampliada} transparent animationType="fade" onRequestClose={() => setAmpliada(null)}>
        <Pressable style={styles.fondoModal} onPress={() => setAmpliada(null)}>
          {ampliada && <Image source={ampliada} style={styles.imagenAmpliada} contentFit="contain" />}
          <Text style={styles.cerrar}>Toca para cerrar</Text>
        </Pressable>
      </Modal>
    </PantallaFormulario>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null | undefined }) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.texto}>{valor || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  oculto: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniatura: { width: 48, height: 48, borderRadius: 10 },
  liberar: {
    borderWidth: 1.5,
    borderColor: colors.verde,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  textoLiberar: { fontSize: 13, fontWeight: '800', color: colors.verde },
  centro: { flex: 1, backgroundColor: colors.fondo, textAlign: 'center', textAlignVertical: 'center' },
  etiqueta: { fontSize: 12, fontWeight: '700', color: colors.textoSuave },
  texto: { fontSize: 15, color: colors.texto },
  ayuda: { fontSize: 13, color: colors.textoSuave },
  enlace: { color: colors.verde, fontWeight: '700' },
  galeria: { flexDirection: 'row', gap: 8 },
  foto: { flex: 1, aspectRatio: 0.75, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.superficieAlta },
  etiquetaFoto: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15,61,46,0.8)',
    color: colors.crema,
    fontSize: 10,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 2,
  },
  fondoModal: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  imagenAmpliada: { width: '100%', height: '85%' },
  cerrar: { color: '#FFFFFF', marginTop: 12 },
});
