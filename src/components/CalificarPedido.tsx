import { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { Boton } from '@/components/Formulario';
import { SelectorEstrellas } from '@/components/Social';
import { miResena, resenarOrden } from '@/lib/social';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

/** Reseña del comprador sobre la tienda, cuando el pedido ya se entregó. Se puede editar. */
export function CalificarPedido({ ordenId, tiendaNombre }: { ordenId: string; tiendaNombre: string }) {
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');
  const [enviada, setEnviada] = useState(false);
  const [editando, setEditando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    miResena(ordenId)
      .then((r) => {
        if (!r) return;
        setEstrellas(r.estrellas);
        setComentario(r.comentario ?? '');
        setEnviada(true);
        setEditando(false);
      })
      .catch(console.warn);
  }, [ordenId]);

  async function enviar() {
    setEnviando(true);
    try {
      await resenarOrden(ordenId, estrellas, comentario);
      setEnviada(true);
      setEditando(false);
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No pudimos guardar tu reseña.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <View style={styles.tarjeta}>
      <Text style={styles.titulo}>
        {enviada && !editando ? '¡Gracias por tu reseña!' : `¿Qué tal ${tiendaNombre}?`}
      </Text>
      {editando ? (
        <>
          <Text style={styles.ayuda}>Tu opinión ayuda a otros coleccionistas a elegir dónde comprar.</Text>
          <SelectorEstrellas valor={estrellas} onCambiar={setEstrellas} />
          <TextInput
            style={styles.entrada}
            value={comentario}
            onChangeText={setComentario}
            placeholder="Cuéntanos cómo llegó tu planta (opcional)"
            placeholderTextColor={colors.textoTenue}
            multiline
            maxLength={500}
          />
          <Boton
            texto={enviada ? 'Actualizar reseña' : 'Publicar reseña'}
            icono="estrella"
            onPress={enviar}
            cargando={enviando}
            deshabilitado={estrellas === 0}
          />
        </>
      ) : (
        <>
          <SelectorEstrellas valor={estrellas} onCambiar={() => setEditando(true)} />
          {comentario ? <Text style={styles.comentario}>{comentario}</Text> : null}
          <Boton texto="Editar reseña" icono="editar" variante="secundario" onPress={() => setEditando(true)} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { backgroundColor: colors.superficie, borderRadius: 16, padding: 16, gap: 12 },
  titulo: { ...tipografia.subtitulo, fontSize: 16, color: colors.texto, textAlign: 'center' },
  ayuda: { fontSize: 12, color: colors.textoSuave, textAlign: 'center' },
  entrada: {
    minHeight: 80,
    backgroundColor: colors.superficieAlta,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borde,
    padding: 12,
    color: colors.texto,
    fontSize: 14,
    textAlignVertical: 'top',
  },
  comentario: { fontSize: 14, color: colors.texto, textAlign: 'center', fontStyle: 'italic' },
});
