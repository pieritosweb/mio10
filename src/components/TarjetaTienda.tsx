import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { Sellos } from '@/components/Social';
import type { TiendaDestacada } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Tarjeta grande de tienda para el carrusel de Inicio: portada con sus plantas, logo y nombre. */
export function TarjetaTienda({ tienda }: { tienda: TiendaDestacada }) {
  // Primero la foto principal de cada planta; si son pocas, se completa con las demás.
  const fotos = [...tienda.productos.map((p) => p.fotos[0]), ...tienda.productos.flatMap((p) => p.fotos.slice(1))]
    .filter(Boolean)
    .slice(0, 3);
  return (
    <Link href={`/tienda/${tienda.id}`} asChild>
      <Pressable style={styles.tarjeta} accessibilityLabel={`Tienda ${tienda.nombre}`}>
        <View style={styles.portada}>
          {fotos.length === 0 ? (
            <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.llena} />
          ) : fotos.length < 3 ? (
            <FotoProducto ruta={fotos[0]} style={styles.llena} />
          ) : (
            <>
              <FotoProducto ruta={fotos[0]} style={styles.principal} />
              <View style={styles.columna}>
                <FotoProducto ruta={fotos[1]} style={styles.llena} />
                <FotoProducto ruta={fotos[2]} style={styles.llena} />
              </View>
            </>
          )}
        </View>
        <View style={styles.pie}>
          <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.logo} />
          <View style={styles.flex}>
            <View style={styles.fila}>
              <Text style={styles.nombre} numberOfLines={1}>
                {tienda.nombre}
              </Text>
              <Sellos tienda={tienda} tamano={14} />
            </View>
            <Text style={styles.ciudad} numberOfLines={1}>
              {tienda.calificacion != null && (
                <Text style={styles.calificacion}>
                  ★ {tienda.calificacion.toFixed(1)} ({tienda.num_resenas}) ·{' '}
                </Text>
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
    width: 250,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.superficie,
    borderWidth: 1.5,
    borderColor: colors.verde,
  },
  portada: { height: 170, flexDirection: 'row', gap: 2, backgroundColor: colors.superficieAlta },
  principal: { flex: 2 },
  columna: { flex: 1, gap: 2 },
  llena: { flex: 1 },
  pie: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10 },
  logo: { width: 38, height: 38, borderRadius: 19, borderWidth: 1.5, borderColor: colors.borde },
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  nombre: { flexShrink: 1, fontFamily: 'Nunito_800ExtraBold', fontSize: 16, color: colors.texto },
  ciudad: { fontSize: 12, color: colors.textoSuave },
  calificacion: { color: colors.amarillo, fontWeight: '800' },
});
