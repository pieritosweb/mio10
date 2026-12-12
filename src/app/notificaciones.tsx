import { router, Stack, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/Icono';
import { Fondo } from '@/components/Fondo';
import { useAuth } from '@/lib/auth';
import {
  escucharNotificaciones,
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
  type Notificacion,
} from '@/lib/notificaciones';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';

const ICONO_POR_TIPO: Record<string, NombreIcono> = {
  nuevo_pedido: 'pedidos',
  voucher: 'ver',
  pago_validado: 'ok',
  en_camino: 'envio',
  entregado: 'ok',
  anulado: 'alerta',
  cancelado: 'alerta',
  vencido: 'espera',
  tienda_aprobada: 'verificado',
  tienda_suspendida: 'bloquear',
  verificacion_nueva: 'admin',
  verificacion_rechazada: 'alerta',
  favorito_precio: 'favoritoLleno',
  favorito_pocas: 'favoritoLleno',
  favorito_volvio: 'favoritoLleno',
  planta_nueva: 'planta',
  drop_pronto: 'calendario',
  drop_salio: 'planta',
  producto_oculto: 'archivar',
  producto_liberado: 'ok',
};

export default function Notificaciones() {
  const margen = useMargenInferior();
  const { session } = useAuth();
  const uid = session?.user.id;
  const [lista, setLista] = useState<Notificacion[]>([]);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    listarNotificaciones()
      .then(setLista)
      .catch(console.warn)
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  // Las nuevas aparecen solas mientras la pantalla está abierta.
  useEffect(() => {
    if (!uid) return;
    return escucharNotificaciones(uid, () => {
      listarNotificaciones().then(setLista).catch(console.warn);
    });
  }, [uid]);

  const hayNoLeidas = lista.some((n) => !n.leida);

  async function abrir(n: Notificacion) {
    if (!n.leida) {
      setLista((l) => l.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
      marcarLeida(n.id);
    }
    if (n.ruta) router.push(n.ruta as Href);
  }

  async function leerTodas() {
    setLista((l) => l.map((x) => ({ ...x, leida: true })));
    await marcarTodasLeidas();
  }

  return (
    <Fondo>
      <Stack.Screen
        options={{
          headerRight: () =>
            hayNoLeidas ? (
              <Pressable onPress={leerTodas} hitSlop={10} style={styles.leerTodas}>
                <Icono nombre="leidas" tamano={20} color={colors.verde} />
                <Text style={styles.textoLeerTodas}>Leer todas</Text>
              </Pressable>
            ) : null,
        }}
      />
      <FlatList
        style={styles.lista}
        contentContainerStyle={[styles.contenido, margen]}
        data={lista}
        keyExtractor={(n) => n.id}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}
        renderItem={({ item }) => (
          <Pressable style={[styles.fila, !item.leida && styles.filaNoLeida]} onPress={() => abrir(item)}>
            <Icono nombre={ICONO_POR_TIPO[item.tipo] ?? 'notificaciones'} tamano={24} color={colors.verde} />
            <View style={styles.flex}>
              <Text style={[styles.titulo, !item.leida && styles.tituloNoLeido]}>{item.titulo}</Text>
              <Text style={styles.cuerpo}>{item.cuerpo}</Text>
              <Text style={styles.fecha}>{haceCuanto(item.creado_en)}</Text>
            </View>
            {!item.leida && <View style={styles.punto} />}
          </Pressable>
        )}
        ListEmptyComponent={
          cargando ? undefined : (
            <View style={styles.vacio}>
              <Icono nombre="notificaciones" tamano={40} color={colors.textoTenue} />
              <Text style={styles.textoVacio}>Aquí verás tus pedidos, pagos y envíos.</Text>
            </View>
          )
        }
      />
    </Fondo>
  );
}

function haceCuanto(fecha: string) {
  const minutos = Math.floor((Date.now() - new Date(fecha).getTime()) / 60000);
  if (minutos < 1) return 'Ahora';
  if (minutos < 60) return `Hace ${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `Hace ${horas} h`;
  const dias = Math.floor(horas / 24);
  if (dias < 7) return dias === 1 ? 'Ayer' : `Hace ${dias} días`;
  return new Date(fecha).toLocaleDateString('es-PE');
}

const styles = StyleSheet.create({
  lista: { backgroundColor: 'transparent' },
  contenido: { padding: 12, gap: 8, paddingBottom: 48 },
  flex: { flex: 1, gap: 2 },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    padding: 14,
  },
  filaNoLeida: { backgroundColor: colors.tinteVerde },
  titulo: { fontSize: 15, fontWeight: '700', color: colors.texto },
  tituloNoLeido: { fontWeight: '900' },
  cuerpo: { fontSize: 14, color: colors.texto, lineHeight: 20 },
  fecha: { fontSize: 12, color: colors.textoTenue, marginTop: 2 },
  punto: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.coral, marginTop: 6 },
  leerTodas: { flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 8 },
  textoLeerTodas: { color: colors.verde, fontWeight: '800' },
  vacio: { alignItems: 'center', padding: 48, gap: 12 },
  textoVacio: { color: colors.textoSuave, textAlign: 'center' },
});
