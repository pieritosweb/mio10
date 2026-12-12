import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { Icono, type NombreIcono } from '@/components/Icono';
import { listarReportes, listarUsuarios, limitesRango, ventasPorTienda } from '@/lib/admin';
import { formatoPrecio } from '@/lib/productos';
import { contarPorRevisar } from '@/lib/verificacion';
import { colors } from '@/theme/colors';

type Resumen = {
  reportes: number;
  porRevisar: number;
  usuarios: number;
  conTienda: number;
  ventasMes: number;
  pedidosMes: number;
};

export default function PanelAdmin() {
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(() => {
    setCargando(true);
    const [desde, hasta] = limitesRango('mes');
    Promise.all([contarPorRevisar(), listarUsuarios(), ventasPorTienda(desde, hasta), listarReportes('abierto')])
      .then(([porRevisar, usuarios, ventas, reportes]) =>
        setResumen({
          reportes: reportes.length,
          porRevisar,
          usuarios: usuarios.length,
          conTienda: usuarios.filter((u) => u.tienda_id).length,
          ventasMes: ventas.reduce((s, v) => s + Number(v.total), 0),
          pedidosMes: ventas.reduce((s, v) => s + Number(v.pedidos), 0),
        }),
      )
      .catch(console.warn)
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  return (
    <ScrollView
      style={styles.pantalla}
      contentContainerStyle={styles.contenido}
      refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargar} colors={[colors.verde]} />}>
      <Seccion
        icono="tienda"
        titulo="Tiendas"
        detalle={
          resumen
            ? resumen.porRevisar > 0
              ? `${resumen.porRevisar} por revisar`
              : 'Nada pendiente por revisar'
            : 'Solicitudes y verificaciones'
        }
        burbuja={resumen?.porRevisar ?? 0}
        onPress={() => router.push('/admin' as Href)}
      />
      <Seccion
        icono="reportar"
        titulo="Reportes"
        detalle={
          resumen
            ? resumen.reportes > 0
              ? `${resumen.reportes} ${resumen.reportes === 1 ? 'abierto' : 'abiertos'}`
              : 'Nada por revisar'
            : 'Productos, tiendas y usuarios'
        }
        burbuja={resumen?.reportes ?? 0}
        onPress={() => router.push('/admin/reportes')}
      />
      <Seccion
        icono="usuarios"
        titulo="Usuarios"
        detalle={resumen ? `${resumen.usuarios} cuentas · ${resumen.conTienda} con tienda` : 'Cuentas y roles'}
        onPress={() => router.push('/admin/usuarios')}
      />
      <Seccion
        icono="ventas"
        titulo="Ventas"
        detalle={
          resumen
            ? `Este mes: ${formatoPrecio(resumen.ventasMes)} en ${resumen.pedidosMes} pedidos`
            : 'Por tienda y por fechas'
        }
        onPress={() => router.push('/admin/ventas')}
      />
    </ScrollView>
  );
}

function Seccion({
  icono,
  titulo,
  detalle,
  burbuja = 0,
  onPress,
}: {
  icono: NombreIcono;
  titulo: string;
  detalle: string;
  burbuja?: number;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.seccion} onPress={onPress} accessibilityRole="button">
      <View style={styles.icono}>
        <Icono nombre={icono} color={colors.verde} tamano={26} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.titulo}>{titulo}</Text>
        <Text style={styles.detalle}>{detalle}</Text>
      </View>
      <Burbuja cantidad={burbuja} />
      <Icono nombre="siguiente" color={colors.verde} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: 'transparent' },
  contenido: { padding: 16, gap: 12 },
  flex: { flex: 1, gap: 2 },
  seccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 16,
  },
  icono: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.tinteVerde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titulo: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.texto },
  detalle: { fontSize: 13, color: colors.textoSuave },
});
