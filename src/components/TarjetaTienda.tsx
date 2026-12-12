import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FotoProducto } from '@/components/FotoProducto';
import { BotonSeguirChico, Sellos } from '@/components/Social';
import { useAuth } from '@/lib/auth';
import type { TiendaDestacada } from '@/lib/productos';
import { colors } from '@/theme/colors';

/** Tarjeta compacta de tienda para la cuadrícula de 2 columnas de Inicio. */
export function TarjetaTienda({ tienda, sinSeguir }: { tienda: TiendaDestacada; sinSeguir?: boolean }) {
  const { session } = useAuth();
  // Se sigue desde la tarjeta, sin entrar al perfil (no la propia; un admin no sigue).
  const seguible = !sinSeguir && tienda.dueno !== session?.user.id;
  // La foto principal de sus dos últimas plantas; sin plantas, su logo.
  const fotos = tienda.productos.map((p) => p.fotos[0]).filter(Boolean);
  // El botón Seguir va fuera del enlace (encima, como hermano): dentro, el toque se lo lleva la tarjeta.
  return (
    <View style={styles.contenedor}>
      <Link href={`/tienda/${tienda.id}`} asChild>
        <Pressable style={styles.tarjeta} accessibilityLabel={`Tienda ${tienda.nombre}`}>
          <View style={styles.portada}>
            {fotos.length === 0 ? (
              <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.llena} />
            ) : (
              fotos.slice(0, 2).map((f) => <FotoProducto key={f} ruta={f} style={styles.llena} />)
            )}
            {tienda.descuento_seguidores > 0 && (
              <Text style={styles.promo}>-{tienda.descuento_seguidores}% al seguir</Text>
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
      {seguible && (
        <View style={styles.seguir}>
          <BotonSeguirChico
            flotante
            tienda={{
              id: tienda.id,
              nombre: tienda.nombre,
              descuento: tienda.descuento_seguidores,
              mensaje: tienda.promo_texto,
            }}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1 },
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
  seguir: { position: 'absolute', top: 7, right: 7 },
  promo: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: colors.amarillo,
    color: colors.verdeProfundo,
    fontSize: 10,
    fontWeight: '800',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pie: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 },
  logo: { width: 26, height: 26, borderRadius: 13, borderWidth: 1, borderColor: colors.borde },
  flex: { flex: 1 },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  nombre: { flexShrink: 1, fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: colors.texto },
  ciudad: { fontSize: 11, color: colors.textoSuave },
  calificacion: { color: colors.amarillo, fontWeight: '800' },
});
