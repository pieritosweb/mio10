import { Link, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotonMio } from '@/components/BotonMio';
import { FotoProducto } from '@/components/FotoProducto';
import { useAuth } from '@/lib/auth';
import { comprar, formatoPrecio, obtenerProducto, type ProductoDetalle } from '@/lib/productos';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

// TODO: galería de fotos, temporizador e historial de pujas (fase 2).
export default function Producto() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const [producto, setProducto] = useState<ProductoDetalle | null>(null);
  const [cargando, setCargando] = useState(true);
  const [comprando, setComprando] = useState(false);

  useEffect(() => {
    obtenerProducto(id)
      .then(setProducto)
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [id]);

  if (cargando) {
    return <ActivityIndicator style={styles.centro} color={colors.verde} />;
  }
  if (!producto) {
    return <Text style={[styles.centro, styles.texto]}>Esta planta ya no está disponible.</Text>;
  }

  const esMio = producto.tiendas?.dueno === session?.user.id;
  const disponible = producto.estado === 'publicado' && producto.stock > 0 && !esMio;

  async function decirMio() {
    if (!session) {
      Alert.alert('Inicia sesión', 'Necesitas una cuenta para comprar.');
      return;
    }
    setComprando(true);
    try {
      const ordenId = await comprar(producto!.id);
      router.replace(`/checkout/${ordenId}`);
    } catch (e) {
      Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo completar la compra.');
      obtenerProducto(id).then(setProducto); // refresca el stock
    } finally {
      setComprando(false);
    }
  }

  return (
    <View style={styles.pantalla}>
      <Stack.Screen options={{ title: producto.titulo }} />
      <ScrollView contentContainerStyle={styles.contenido}>
        <FotoProducto ruta={producto.fotos[0]} style={styles.foto} />
        <View style={styles.info}>
          <Text style={styles.titulo}>{producto.titulo}</Text>
          <Text style={styles.precio}>{formatoPrecio(producto.precio)}</Text>
          <Text style={styles.stock}>
            {producto.stock === 0
              ? 'Agotado'
              : producto.stock === 1
                ? '¡Solo queda 1! El primero en decir mío, se la lleva.'
                : `${producto.stock} disponibles`}
          </Text>
          {producto.tiendas && (
            <Link href={`/tienda/${producto.tiendas.id}`} style={styles.tienda}>
              {producto.tiendas.nombre}
              {producto.tiendas.ciudad ? ` · ${producto.tiendas.ciudad}` : ''} ›
            </Link>
          )}
          {producto.descripcion && <Text style={styles.texto}>{producto.descripcion}</Text>}
        </View>
      </ScrollView>
      <View style={styles.barra}>
        {esMio ? (
          <Text style={styles.texto}>Este producto es de tu tienda.</Text>
        ) : comprando ? (
          <ActivityIndicator color={colors.coral} />
        ) : (
          <BotonMio onPress={decirMio} deshabilitado={!disponible} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.crema },
  centro: { flex: 1, textAlign: 'center', textAlignVertical: 'center', backgroundColor: colors.crema },
  contenido: { paddingBottom: 24 },
  foto: { aspectRatio: 1, width: '100%' },
  info: { padding: 16, gap: 8 },
  titulo: { ...tipografia.subtitulo, fontSize: 24, color: colors.verdeProfundo },
  precio: { fontFamily: 'Nunito_900Black', fontSize: 28, color: colors.coral },
  stock: { fontSize: 15, fontWeight: '700', color: colors.verdeProfundo },
  tienda: { fontSize: 15, fontWeight: '700', color: colors.verde },
  texto: { fontSize: 15, color: colors.verdeProfundo, lineHeight: 22 },
  barra: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E8E0D0',
    backgroundColor: colors.crema,
    alignItems: 'center',
    minHeight: 88,
    justifyContent: 'center',
  },
});
