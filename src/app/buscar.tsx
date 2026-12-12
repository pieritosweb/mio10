import { Link, router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FotoProducto } from '@/components/FotoProducto';
import { Icono } from '@/components/Icono';
import { Resaltado } from '@/components/Resaltado';
import { buscarTodo, formatoPrecio } from '@/lib/productos';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';

type Resultados = Awaited<ReturnType<typeof buscarTodo>>;

/** Buscador general: sugiere tiendas y plantas mientras escribes; un toque te lleva directo. */
export default function Buscar() {
  const { top, bottom } = useSafeAreaInsets();
  const [busqueda, setBusqueda] = useState('');
  const [consulta, setConsulta] = useState('');
  // Cada respuesta guarda a qué búsqueda corresponde: así se sabe si la vigente ya llegó.
  const [respuesta, setRespuesta] = useState<{ consulta: string; resultados: Resultados } | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setConsulta(busqueda.trim()), 250);
    return () => clearTimeout(t);
  }, [busqueda]);

  useEffect(() => {
    if (!consulta) return;
    let vigente = true;
    buscarTodo(consulta)
      .then((resultados) => vigente && setRespuesta({ consulta, resultados }))
      .catch((e) => {
        console.warn(e);
        if (vigente) setRespuesta({ consulta, resultados: { tiendas: [], plantas: [] } });
      });
    // Si escribe otra letra antes de que llegue la respuesta, se descarta la vieja.
    return () => {
      vigente = false;
    };
  }, [consulta]);

  const cargando = !!consulta && respuesta?.consulta !== consulta;
  // Mientras llega la nueva, se siguen viendo las sugerencias anteriores.
  const resultados = consulta ? (respuesta?.resultados ?? null) : null;

  const vacio = resultados && resultados.tiendas.length === 0 && resultados.plantas.length === 0;

  return (
    <View style={[styles.pantalla, { paddingTop: top + 8 }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.barra}>
        <View style={styles.buscador}>
          <Icono nombre="buscar" tamano={20} color={colors.textoSuave} />
          <TextInput
            style={styles.entrada}
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Busca tiendas y plantas"
            placeholderTextColor={colors.textoTenue}
            autoFocus
            autoCorrect={false}
            returnKeyType="search"
            accessibilityLabel="Buscar tiendas y plantas"
          />
          {cargando ? (
            <ActivityIndicator size="small" color={colors.verde} />
          ) : (
            busqueda.length > 0 && (
              <Pressable onPress={() => setBusqueda('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
                <Icono nombre="cerrar" tamano={20} color={colors.textoSuave} />
              </Pressable>
            )
          )}
        </View>
        <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button">
          <Text style={styles.cancelar}>Cancelar</Text>
        </Pressable>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 24 + bottom }}>
        {!consulta && <Text style={styles.ayuda}>Escribe el nombre de una planta, una tienda o tu ciudad.</Text>}
        {vacio && <Text style={styles.ayuda}>No encontramos nada con &quot;{consulta}&quot;.</Text>}

        {resultados && resultados.tiendas.length > 0 && (
          <View style={styles.seccion}>
            <Titulo icono="tienda" texto="Tiendas" />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.tiendas}>
              {resultados.tiendas.map((t) => (
                <Link key={t.id} href={`/tienda/${t.id}`} asChild>
                  <Pressable style={styles.tienda} accessibilityLabel={`Tienda ${t.nombre}`}>
                    <FotoProducto ruta={t.logo_path ?? undefined} style={styles.avatar} />
                    <Resaltado texto={t.nombre} busqueda={consulta} style={styles.nombreTienda} numberOfLines={2} />
                  </Pressable>
                </Link>
              ))}
            </ScrollView>
          </View>
        )}

        {resultados && resultados.plantas.length > 0 && (
          <View style={styles.seccion}>
            <Titulo icono="planta" texto="Plantas" />
            {resultados.plantas.map((p) => (
              <Link key={p.id} href={`/producto/${p.id}`} asChild>
                <Pressable style={styles.planta}>
                  <FotoProducto ruta={p.fotos[0]} style={styles.miniatura} />
                  <View style={styles.flex}>
                    <Resaltado texto={p.titulo} busqueda={consulta} style={styles.titulo} numberOfLines={1} />
                    <Text style={styles.detalle} numberOfLines={1}>
                      {p.tiendas.nombre} · <Text style={styles.precio}>{formatoPrecio(p.precio)}</Text>
                    </Text>
                  </View>
                  <Icono nombre="siguiente" tamano={20} color={colors.textoTenue} />
                </Pressable>
              </Link>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function Titulo({ icono, texto }: { icono: 'tienda' | 'planta'; texto: string }) {
  return (
    <View style={styles.encabezado}>
      <Icono nombre={icono} tamano={18} color={colors.verde} />
      <Text style={styles.textoTitulo}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colors.fondo },
  barra: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingBottom: 8 },
  buscador: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.superficieAlta,
    borderRadius: 14,
    paddingHorizontal: 12,
    minHeight: 46,
  },
  entrada: { flex: 1, fontSize: 15, color: colors.texto, paddingVertical: 10 },
  cancelar: { fontSize: 15, fontWeight: '700', color: colors.texto },
  ayuda: { color: colors.textoSuave, textAlign: 'center', padding: 32, fontSize: 14 },
  seccion: { paddingTop: 16, gap: 10 },
  encabezado: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16 },
  textoTitulo: { ...tipografia.subtitulo, fontSize: 15, color: colors.texto },
  tiendas: { paddingHorizontal: 16, gap: 16 },
  tienda: { width: 76, alignItems: 'center', gap: 6 },
  avatar: { width: 64, height: 64, borderRadius: 32, borderWidth: 1.5, borderColor: colors.verde },
  nombreTienda: { fontSize: 12, color: colors.texto, textAlign: 'center' },
  planta: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 6 },
  miniatura: { width: 52, height: 52, borderRadius: 10 },
  flex: { flex: 1, gap: 2 },
  titulo: { fontSize: 14, color: colors.texto },
  detalle: { fontSize: 12, color: colors.textoSuave },
  precio: { color: colors.coral, fontWeight: '800' },
});
