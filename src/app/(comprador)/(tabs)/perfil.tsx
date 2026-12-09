import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Boton, Campo, Tarjeta } from '@/components/Formulario';
import { useAuth } from '@/lib/auth';
import { borrarMiCuenta } from '@/lib/moderacion';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';

export default function Perfil() {
  const { session, salir } = useAuth();
  const uid = session?.user.id;
  const [nombre, setNombre] = useState('');
  const [nombreGuardado, setNombreGuardado] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [esAdmin, setEsAdmin] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      supabase
        .from('perfiles')
        .select('nombre, rol')
        .eq('id', uid)
        .maybeSingle()
        .then(({ data }) => {
          setNombre(data?.nombre ?? '');
          setNombreGuardado(data?.nombre ?? '');
          setEsAdmin(data?.rol === 'admin');
        });
    }, [uid]),
  );

  async function guardarNombre() {
    if (!uid) return;
    setGuardando(true);
    const { error } = await supabase.from('perfiles').update({ nombre: nombre.trim() || null }).eq('id', uid);
    setGuardando(false);
    if (error) Alert.alert('Ups', 'No pudimos guardar tu nombre.');
    else setNombreGuardado(nombre.trim());
  }

  function confirmarBorrado() {
    Alert.alert(
      '¿Borrar tu cuenta?',
      'Se borran tu perfil, tu tienda y tus productos, y se cancelan los pedidos que esperan pago. No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Borrar cuenta',
          style: 'destructive',
          onPress: async () => {
            if (!uid) return;
            setBorrando(true);
            try {
              await borrarMiCuenta(uid);
              // Al cerrar la sesión, el layout raíz vuelve al login.
            } catch (e) {
              Alert.alert('No se pudo borrar', e instanceof Error ? e.message : 'Intenta de nuevo.');
            } finally {
              setBorrando(false);
            }
          },
        },
      ],
    );
  }

  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
      <Tarjeta>
        <Text style={styles.telefono}>{session?.user.phone ? `+${session.user.phone}` : 'Modo desarrollo'}</Text>
        <Campo
          etiqueta="Tu nombre"
          value={nombre}
          onChangeText={setNombre}
          maxLength={80}
          autoCapitalize="words"
          ayuda="Lo ven las tiendas a las que les compras."
        />
        {nombre.trim() !== nombreGuardado && (
          <Boton texto="Guardar nombre" onPress={guardarNombre} cargando={guardando} />
        )}
      </Tarjeta>

      <View style={styles.menu}>
        {/* Las rutas tipadas registran vendedor/index como /vendedor/index; la ruta real es /vendedor. */}
        <Opcion texto="Mi tienda" onPress={() => router.push('/vendedor' as Href)} />
        {esAdmin && <Opcion texto="Panel admin" onPress={() => router.push('/admin' as Href)} />}
        <Opcion texto="Usuarios bloqueados" onPress={() => router.push('/ajustes/bloqueados')} />
        <Opcion texto="Términos y privacidad" onPress={() => router.push('/legal')} />
      </View>

      <Boton texto="Cerrar sesión" variante="secundario" onPress={salir} />
      <Boton texto="Borrar mi cuenta" variante="peligro" onPress={confirmarBorrado} cargando={borrando} />
    </ScrollView>
  );
}

function Opcion({ texto, onPress }: { texto: string; onPress: () => void }) {
  return (
    <Pressable style={styles.opcion} onPress={onPress}>
      <Text style={styles.textoOpcion}>{texto}</Text>
      <Text style={styles.flecha}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: colors.crema },
  contenido: { padding: 16, gap: 16, paddingBottom: 48 },
  telefono: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.verdeProfundo },
  menu: { backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden' },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EADF',
  },
  textoOpcion: { fontSize: 16, fontWeight: '600', color: colors.verdeProfundo },
  flecha: { fontSize: 24, color: colors.verde },
});
