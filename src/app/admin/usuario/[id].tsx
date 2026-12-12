import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Boton, Tarjeta } from '@/components/Formulario';
import { useAuth } from '@/lib/auth';
import { cambiarAdmin, detalleUsuario, type DetalleUsuario } from '@/lib/admin';
import { enlaceWhatsApp } from '@/lib/ordenes';
import { formatoPrecio } from '@/lib/productos';
import { colors } from '@/theme/colors';
import { useMargenInferior } from '@/hooks/useMargenInferior';
import { alerta } from '@/components/Dialogo';

const ROLES = { comprador: 'Comprador', vendedor: 'Vendedor', admin: 'Admin' } as const;
const ESTADO_TIENDA = { pendiente: 'En revisión', aprobada: 'Aprobada', suspendida: 'Suspendida' } as const;
const VERIFICACION = { pendiente: 'Por revisar', aprobada: 'Aprobada', rechazada: 'Rechazada' } as const;

const fecha = (iso: string | null | undefined) => (iso ? new Date(iso).toLocaleDateString('es-PE') : '—');

export default function DetalleUsuarioAdmin() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const margen = useMargenInferior(24);
  const [detalle, setDetalle] = useState<DetalleUsuario | null>(null);
  const [cargando, setCargando] = useState(true);
  const [ocupado, setOcupado] = useState(false);

  const cargar = useCallback(
    () =>
      detalleUsuario(id)
        .then(setDetalle)
        .catch((e) => alerta('Ups', e instanceof Error ? e.message : 'No se pudo cargar.')),
    [id],
  );

  useEffect(() => {
    cargar().finally(() => setCargando(false));
  }, [cargar]);

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  if (!detalle) return <Text style={[styles.centro, styles.vacio]}>No encontramos esta cuenta.</Text>;

  const { perfil, tienda, compras } = detalle;
  const esAdmin = perfil.rol === 'admin';
  const soyYo = perfil.id === session?.user.id;

  function confirmarRol() {
    const nombre = perfil.nombre?.trim() || 'esta cuenta';
    alerta(
      esAdmin ? 'Quitar admin' : 'Hacer admin',
      esAdmin
        ? `${nombre} dejará de ver el panel admin.`
        : `${nombre} podrá aprobar o suspender tiendas, ver usuarios y ventas, y nombrar a otros admins.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar',
          style: esAdmin ? 'destructive' : 'default',
          onPress: async () => {
            setOcupado(true);
            try {
              await cambiarAdmin(perfil.id, !esAdmin);
              await cargar();
            } catch (e) {
              alerta('Ups', e instanceof Error ? e.message : 'No se pudo completar.');
            } finally {
              setOcupado(false);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={[styles.contenido, margen]}>
      <View style={styles.cabecera}>
        <Avatar valor={perfil.avatar} nombre={perfil.nombre} tamano={72} />
        <View style={styles.flex}>
          <Text style={styles.nombre}>{perfil.nombre?.trim() || 'Sin nombre'}</Text>
          <Text style={styles.rol}>{ROLES[perfil.rol]}</Text>
          <Text style={styles.suave}>Desde el {fecha(perfil.creado_en)}</Text>
        </View>
      </View>

      {perfil.telefono && (
        <Pressable
          style={styles.telefono}
          onPress={() => Linking.openURL(enlaceWhatsApp(perfil.telefono!, 'Hola, te escribimos de Mío 10.'))}>
          <Text style={styles.textoTelefono}>+{perfil.telefono}</Text>
          <Text style={styles.enlace}>WhatsApp</Text>
        </Pressable>
      )}

      <Tarjeta titulo="Tienda">
        {tienda ? (
          <>
            <Dato etiqueta="Nombre" valor={tienda.nombre} />
            <Dato etiqueta="Estado" valor={ESTADO_TIENDA[tienda.estado]} />
            <Dato
              etiqueta="Verificación"
              valor={tienda.verificacion ? VERIFICACION[tienda.verificacion] : 'Sin documentos'}
            />
            <Dato etiqueta="Ciudad" valor={tienda.ciudad ?? '—'} />
            <Dato etiqueta="Abierta el" valor={fecha(tienda.creado_en)} />
            <Dato etiqueta="Plantas publicadas" valor={String(tienda.productos)} />
            <Dato etiqueta="Ventas entregadas" valor={String(tienda.num_ventas)} />
            <Dato etiqueta="Vendido (pagado)" valor={formatoPrecio(tienda.vendido)} />
            <Dato
              etiqueta="Calificación"
              valor={tienda.num_resenas > 0 ? `★ ${tienda.calificacion} (${tienda.num_resenas})` : 'Sin reseñas'}
            />
            <Dato etiqueta="Seguidores" valor={String(tienda.num_seguidores)} />
            <View style={styles.botones}>
              <Boton
                texto="Ver solicitud"
                icono="verificado"
                variante="secundario"
                onPress={() => router.push(`/admin/${tienda.id}`)}
              />
              {tienda.estado === 'aprobada' && (
                <Boton
                  texto="Ver tienda"
                  icono="tienda"
                  variante="secundario"
                  onPress={() => router.push(`/tienda/${tienda.id}`)}
                />
              )}
            </View>
          </>
        ) : (
          <Text style={styles.suave}>No tiene tienda.</Text>
        )}
      </Tarjeta>

      <Tarjeta titulo="Compras">
        <Dato etiqueta="Pedidos" valor={String(compras.pedidos)} />
        <Dato etiqueta="Pagados" valor={String(compras.pagados)} />
        <Dato etiqueta="Entregados" valor={String(compras.entregados)} />
        <Dato etiqueta="Vencidos sin pagar" valor={String(compras.vencidos)} />
        <Dato etiqueta="Cancelados o anulados" valor={String(compras.cancelados)} />
        <Dato etiqueta="Gastado" valor={formatoPrecio(compras.gastado)} />
        <Dato etiqueta="Último pedido" valor={fecha(compras.ultima)} />
      </Tarjeta>

      <Tarjeta titulo="Actividad">
        <Dato etiqueta="Tiendas que sigue" valor={String(detalle.sigue)} />
        <Dato etiqueta="Reseñas escritas" valor={String(detalle.resenas)} />
        <Dato etiqueta="Reportes recibidos" valor={String(detalle.reportes_recibidos)} />
        <Dato
          etiqueta="Lo bloquearon"
          valor={`${detalle.bloqueado_por} ${detalle.bloqueado_por === 1 ? 'vez' : 'veces'}`}
        />
      </Tarjeta>

      {!soyYo && (
        <Boton
          texto={esAdmin ? 'Quitar admin' : 'Hacer admin'}
          icono="admin"
          variante={esAdmin ? 'peligro' : 'principal'}
          deshabilitado={!esAdmin && !!tienda}
          cargando={ocupado}
          onPress={confirmarRol}
        />
      )}
      {!soyYo && !esAdmin && tienda && (
        <Text style={styles.ayuda}>Una cuenta con tienda no puede ser admin: primero debe cerrar su tienda.</Text>
      )}
    </ScrollView>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <View style={styles.dato}>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <Text style={styles.valor}>{valor}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: colors.fondo },
  contenido: { padding: 16, gap: 16 },
  centro: { flex: 1, backgroundColor: colors.fondo },
  vacio: { textAlign: 'center', color: colors.textoSuave, paddingTop: 48 },
  flex: { flex: 1, gap: 2 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  nombre: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 18, color: colors.texto },
  rol: { fontSize: 13, fontWeight: '800', color: colors.verde },
  suave: { fontSize: 13, color: colors.textoSuave },
  telefono: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 14,
  },
  textoTelefono: { fontSize: 15, fontWeight: '700', color: colors.texto },
  enlace: { fontSize: 13, fontWeight: '800', color: colors.verde },
  dato: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  etiqueta: { fontSize: 13, color: colors.textoSuave },
  valor: { flexShrink: 1, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.texto },
  botones: { gap: 8, marginTop: 6 },
  ayuda: { fontSize: 12, color: colors.textoSuave, textAlign: 'center' },
});
