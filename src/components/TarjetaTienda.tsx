import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { Sellos } from '@/components/Social';
import type { TiendaDestacada } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Tarjeta compacta de tienda para la cuadrícula de 2 columnas de Inicio. */
export function TarjetaTienda({ tienda }: { tienda: TiendaDestacada }) {
  // La foto principal de sus dos últimas plantas; sin plantas, su logo.
  const fotos = tienda.productos.map((p) => p.fotos[0]).filter(Boolean);
  return (
    <Link href={`/tienda/${tienda.id}`} asChild>
      <Pressable style={styles.tarjeta} accessibilityLabel={`Tienda ${tienda.nombre}`}>
        <View style={styles.portada}>
          {fotos.length === 0 ? (
            <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.llena} />
          ) : (
            fotos.slice(0, 2).map((f) => <FotoProducto key={f} ruta={f} style={styles.llena} />)
          )}
        </View>
        <View style={styles.pie}>
          <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.logo} />
          <View style={styles.flex}>
            <View style={styles.fila}>
              <Text style={styles.nombre} numberOfLines={1}>
                {tienda.nombre}
              </Text>
              <Sellos tienda={tienda} tamano={12} />
            </View>
            <Text style={styles.ciudad} numberOfLines={1}>
              {tienda.calificacion != null && (
                <Text style={styles.calificacion}>★ {tienda.calificacion.toFixed(1)} · </Text>
              )}
              {tienda.ciudad ?? 'Perú'}
            </Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    flex: 1,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: colors.superficie,
    borderWidth: 1,
    borderColor: colors.borde,
  },
  portada: { aspectRatio: 1.6, flexDirection: 'row', gap: 2, backgroundColor: colors.superficieAlta },
  llena: { flex: 1 },
  pie: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  logo: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.borde },
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  nombre: { flexShrink: 1, fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.texto },
  ciudad: { fontSize: 11, color: colors.textoSuave },
  calificacion: { color: colors.amarillo, fontWeight: '800' },
});
