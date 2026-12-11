import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Boton } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { ocultarProducto } from '@/lib/admin';
import { colors } from '@/theme/colors';

/**
 * Opciones de admin en la tienda o en un producto, en lugar de reportar o bloquear.
 * Aprobar o suspender la tienda se hace desde su ficha admin.
 */
export function OpcionesAdmin({
  tiendaId,
  dueno,
  producto,
  onOculto,
}: {
  tiendaId: string;
  dueno: string;
  producto?: { id: string; publicado: boolean };
  onOculto?: () => void;
}) {
  const [ocultando, setOcultando] = useState(false);

  function ocultar() {
    if (!producto) return;
    Alert.alert('Ocultar producto', 'Saldrá del catálogo y avisaremos a la tienda.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Ocultar',
        style: 'destructive',
        onPress: async () => {
          setOcultando(true);
          try {
            await ocultarProducto(producto.id);
            Alert.alert('Listo', 'Producto oculto.');
            onOculto?.();
          } catch (e) {
            Alert.alert('Ups', e instanceof Error ? e.message : 'No se pudo ocultar.');
          } finally {
            setOcultando(false);
          }
        },
      },
    ]);
  }

  return (
    <View style={styles.caja}>
      <View style={styles.titulo}>
        <Icono nombre="admin" tamano={18} color={colors.textoTinteAzul} />
        <Text style={styles.textoTitulo}>Opciones de admin</Text>
      </View>
      <Boton
        texto="Ficha de la tienda"
        icono="tienda"
        variante="secundario"
        onPress={() => router.push(`/admin/${tiendaId}`)}
      />
      <Boton
        texto="Ver dueño"
        icono="perfil"
        variante="secundario"
        onPress={() => router.push(`/admin/usuario/${dueno}`)}
      />
      {producto?.publicado && (
        <Boton texto="Ocultar producto" icono="archivar" variante="peligro" cargando={ocultando} onPress={ocultar} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: {
    gap: 8,
    marginTop: 20,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.bordeAzul,
    backgroundColor: colors.tinteAzul,
  },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  textoTitulo: { fontSize: 13, fontWeight: '800', color: colors.textoTinteAzul, textTransform: 'uppercase' },
});
