import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotonMio } from '@/components/BotonMio';
import { lanzarConfeti } from '@/components/CapaConfeti';
import { Fondo } from '@/components/Fondo';
import { FotoProducto } from '@/components/FotoProducto';
import { Icono } from '@/components/Icono';
import { useAuth } from '@/lib/auth';
import { useCarrito, type ItemCarrito } from '@/lib/carrito';
import { comprarCarrito, formatoPrecio, productosCarrito } from '@/lib/productos';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

export default function Carrito() {
  const { session } = useAuth();
  const { bottom } = useSafeAreaInsets();
  const carrito = useCarrito();
  const { items, actualizar } = carrito;
  // Productos que ya no se pueden comprar (agotados, despublicados, tienda no disponible).
  const [noDisponibles, setNoDisponibles] = useState<Set<string>>(new Set());
  const [pidiendo, setPidiendo] = useState<string | null>(null);

  const ids = items.map((i) => i.producto).join(',');
  const refrescar = useCallback(async () => {
    if (!ids) return;
    try {
      const actuales = await productosCarrito(ids.split(','));
      actualizar(actuales.map((p) => ({ producto: p.id, precio: p.precio, stock: p.stock, titulo: p.titulo })));
      const ok = new Set(
        actuales
          .filter((p) => p.estado === 'publicado' && p.stock > 0 && p.tiendas.estado === 'aprobada')
          .map((p) => p.id),
      );
      setNoDisponibles(new Set(ids.split(',').filter((id) => !ok.has(id))));
    } catch (e) {
      console.warn(e);
    }
    // Solo al abrir o cuando cambian los productos, no al cambiar cantidades.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  useFocusEffect(
    useCallback(() => {
      refrescar();
    }, [refrescar]),
  );

  const tiendas = agrupar(items);

  async function pedir(tienda: string, lista: ItemCarrito[]) {
    if (!session) {
      router.push('/login');
      return;
    }
    const comprables = lista.filter((i) => !noDisponibles.has(i.producto));
    setPidiendo(tienda);
    try {
      const ordenId = await comprarCarrito(comprables.map((i) => ({ producto: i.producto, cantidad: i.cantidad })));
      comprables.forEach((i) => carrito.quitar(i.producto));
      lanzarConfeti();
      router.push(`/checkout/${ordenId}`);
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo hacer el pedido.');
      refrescar();
    } finally {
      setPidiendo(null);
    }
  }

  if (items.length === 0) {
    return (
      <Fondo style={styles.vacio}>
        <Icono nombre="carrito" tamano={48} color={colors.verde} />
        <Text style={styles.tituloVacio}>Tu carrito está vacío</Text>
        <Text style={styles.texto}>Agrega plantas y pídelas juntas a cada tienda.</Text>
        <Link href="/" style={styles.enlace}>
          Ver plantas
        </Link>
      </Fondo>
    );
  }

  return (
    <Fondo>
      <ScrollView style={styles.pantalla} contentContainerStyle={[styles.contenido, { paddingBottom: 24 + bottom }]}>
        <Text style={styles.aviso}>Cada tienda es un pedido aparte, con su propio pago por Yape o Plin.</Text>
        {tiendas.map(({ tienda, nombre, lista }) => {
          const comprables = lista.filter((i) => !noDisponibles.has(i.producto));
          const total = comprables.reduce((s, i) => s + i.precio * i.cantidad, 0);
          return (
            <View key={tienda} style={styles.tarjeta}>
              <Link href={`/tienda/${tienda}`} style={styles.tienda}>
                {nombre} ›
              </Link>
              {lista.map((item) => (
                <Fila
                  key={item.producto}
                  item={item}
                  disponible={!noDisponibles.has(item.producto)}
                  onCantidad={(c) => carrito.cambiarCantidad(item.producto, c)}
                  onQuitar={() => carrito.quitar(item.producto)}
                />
              ))}
              <View style={styles.pie}>
                <Text style={styles.total}>Total {formatoPrecio(total)}</Text>
                {pidiendo === tienda ? (
                  <ActivityIndicator color={colors.coral} style={styles.cargando} />
                ) : (
                  <BotonMio
                    onPress={() => pedir(tienda, lista)}
                    deshabilitado={comprables.length === 0 || !!pidiendo}
                  />
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </Fondo>
  );
}

function Fila({
  item,
  disponible,
  onCantidad,
  onQuitar,
}: {
  item: ItemCarrito;
  disponible: boolean;
  onCantidad: (c: number) => void;
  onQuitar: () => void;
}) {
  return (
    <View style={[styles.fila, !disponible && styles.filaInactiva]}>
      <Link href={`/producto/${item.producto}`} asChild>
        <Pressable>
          <FotoProducto ruta={item.foto} style={styles.miniatura} />
        </Pressable>
      </Link>
      <View style={styles.flex}>
        <Text style={styles.titulo} numberOfLines={2}>
          {item.titulo}
        </Text>
        {disponible ? (
          <Text style={styles.precio}>{formatoPrecio(item.precio)}</Text>
        ) : (
          <Text style={styles.agotado}>Ya no está disponible</Text>
        )}
        {disponible && (
          <View style={styles.selector}>
            <Pressable
              style={[styles.paso, item.cantidad <= 1 && styles.pasoInactivo]}
              disabled={item.cantidad <= 1}
              onPress={() => onCantidad(item.cantidad - 1)}
              hitSlop={8}
              accessibilityLabel="Quitar uno">
              <Icono nombre="quitar" tamano={16} color={colors.verde} />
            </Pressable>
            <Text style={styles.cantidad}>{item.cantidad}</Text>
            <Pressable
              style={[styles.paso, item.cantidad >= item.stock && styles.pasoInactivo]}
              disabled={item.cantidad >= item.stock}
              onPress={() => onCantidad(item.cantidad + 1)}
              hitSlop={8}
              accessibilityLabel="Agregar uno">
              <Icono nombre="agregar" tamano={16} color={colors.verde} />
            </Pressable>
          </View>
        )}
      </View>
      <Pressable onPress={onQuitar} hitSlop={10} accessibilityLabel={`Quitar ${item.titulo} del carrito`}>
        <Icono nombre="borrar" tamano={22} color={colors.textoSuave} />
      </Pressable>
    </View>
  );
}

function agrupar(items: ItemCarrito[]) {
  const grupos = new Map<string, { tienda: string; nombre: string; lista: ItemCarrito[] }>();
  for (const i of items) {
    const g = grupos.get(i.tienda) ?? { tienda: i.tienda, nombre: i.tiendaNombre, lista: [] };
    g.lista.push(i);
    grupos.set(i.tienda, g);
  }
  return [...grupos.values()];
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  contenido: { padding: 12, gap: 12 },
  aviso: { fontSize: 12, color: colors.textoSuave, textAlign: 'center' },
  tarjeta: { backgroundColor: colors.superficie, borderRadius: 16, padding: 14, gap: 12 },
  tienda: { ...tipografia.subtitulo, fontSize: 15, color: colors.texto },
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  filaInactiva: { opacity: 0.55 },
  miniatura: { width: 64, height: 64, borderRadius: 10 },
  flex: { flex: 1, gap: 4 },
  titulo: { fontSize: 14, fontWeight: '700', color: colors.texto },
  precio: { fontSize: 14, fontWeight: '800', color: colors.coral },
  agotado: { fontSize: 12, fontWeight: '700', color: colors.error },
  selector: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  paso: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoInactivo: { opacity: 0.3 },
  cantidad: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    color: colors.texto,
    minWidth: 20,
    textAlign: 'center',
  },
  pie: { borderTopWidth: 1, borderTopColor: colors.borde, paddingTop: 12, gap: 10, alignItems: 'center' },
  total: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 16, color: colors.texto },
  cargando: { height: 56 },
  vacio: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 32 },
  tituloVacio: { ...tipografia.subtitulo, fontSize: 17, color: colors.texto },
  texto: { fontSize: 14, color: colors.texto, textAlign: 'center' },
  enlace: { fontSize: 15, fontWeight: '800', color: colors.verde, marginTop: 8 },
});
