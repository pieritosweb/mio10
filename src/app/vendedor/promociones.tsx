import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BannerPromo } from '@/components/BannerPromo';
import { Boton, Campo, Chip, PantallaFormulario, Tarjeta } from '@/components/Formulario';
import { useMiTienda } from '@/hooks/useMiTienda';
import { guardarPromo, obtenerPromo } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

const DESCUENTOS = [0, 5, 10, 15, 20, 25, 30];

export default function Promociones() {
  const { tienda } = useMiTienda();
  const tiendaId = tienda?.id;
  const [cargado, setCargado] = useState(false);
  const [texto, setTexto] = useState('');
  const [descuento, setDescuento] = useState(0);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!tiendaId) return;
    obtenerPromo(tiendaId)
      .then((p) => {
        setTexto(p.promo_texto ?? '');
        setDescuento(p.descuento_seguidores);
      })
      .catch(console.warn)
      .finally(() => setCargado(true));
  }, [tiendaId]);

  if (!tiendaId || !cargado) return <ActivityIndicator style={styles.centro} color={colors.verde} />;

  async function guardar() {
    setGuardando(true);
    try {
      await guardarPromo(tiendaId!, texto, descuento);
      alerta('Listo', 'Tu promoción ya se ve en tu tienda y en tus plantas.');
      router.back();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <PantallaFormulario>
      <Tarjeta titulo="Descuento para seguidores">
        <Text style={styles.ayuda}>
          Quien siga tu tienda tendrá este descuento en su primera compra contigo. Se aplica solo al crear el pedido.
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {DESCUENTOS.map((d) => (
            <Chip
              key={d}
              texto={d === 0 ? 'Sin descuento' : `${d}%`}
              activo={descuento === d}
              onPress={() => setDescuento(d)}
            />
          ))}
        </ScrollView>
      </Tarjeta>

      <Tarjeta titulo="Mensaje destacado">
        <Campo
          etiqueta="Lo que quieras contar (opcional)"
          value={texto}
          onChangeText={setTexto}
          maxLength={140}
          multiline
          placeholder="Ej.: Envíos gratis en Lima por compras desde S/ 80 🌿"
          ayuda={`${texto.length}/140`}
        />
      </Tarjeta>

      <View style={styles.vista}>
        <Text style={styles.etiquetaVista}>Así lo verán los compradores</Text>
        {descuento > 0 || texto.trim() ? (
          <BannerPromo descuento={descuento} texto={texto} estado="invitar" />
        ) : (
          <Text style={styles.ayuda}>Sin promoción, no se muestra nada.</Text>
        )}
      </View>

      <Boton texto="Guardar promoción" icono="guardar" onPress={guardar} cargando={guardando} />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colors.fondo },
  ayuda: { fontSize: 14, color: colors.textoSuave, lineHeight: 20 },
  chips: { gap: 8 },
  vista: { gap: 8 },
  etiquetaVista: { fontSize: 13, fontWeight: '800', color: colors.textoSuave, textTransform: 'uppercase' },
});
