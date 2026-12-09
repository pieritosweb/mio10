import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Burbuja } from '@/components/Burbuja';
import { Boton, Campo, Tarjeta } from '@/components/Formulario';
import { Icono, type NombreIcono } from '@/components/Icono';
import { PideSesion } from '@/components/PideSesion';
import { useAuth } from '@/lib/auth';
import { borrarMiCuenta } from '@/lib/moderacion';
import { supabase } from '@/lib/supabase';
import { contarPorRevisar } from '@/lib/verificacion';
import { colors } from '@/theme/colors';

export default function Perfil() {
  const { session } = useAuth();
  if (!session) {
    return (
      <PideSesion
        icono="perfil"
        titulo="Tu cuenta Mío 10"
        texto="Inicia sesión con tu celular para comprar, seguir tus pedidos o abrir tu tienda."
      />
    );
  }
  return <PerfilConSesion />;
}

function PerfilConSesion() {
  const { session, salir } = useAuth();
  const uid = session?.user.id;
  const [nombre, setNombre] = useState('');
  const [nombreGuardado, setNombreGuardado] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [esAdmin, setEsAdmin] = useState(false);
  const [porRevisar, setPorRevisar] = useState(0);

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
          if (data?.rol === 'admin') contarPorRevisar().then(setPorRevisar).catch(console.warn);
        });
    }, [uid]),
  );

  async function guardarNombre() {
    if (!uid) return;
    setGuardando(true);
    const { error } = await supabase
      .from('perfiles')
      .update({ nombre: nombre.trim() || null })
      .eq('id', uid);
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
          <Boton texto="Guardar nombre" icono="guardar" onPress={guardarNombre} cargando={guardando} />
        )}
      </Tarjeta>

      <View style={styles.menu}>
        {/* Las rutas tipadas registran vendedor/index como /vendedor/index; la ruta real es /vendedor. */}
        <Opcion icono="tienda" texto="Mi tienda" onPress={() => router.push('/vendedor' as Href)} />
        {esAdmin && (
          <Opcion
            icono="admin"
            texto="Panel admin"
            burbuja={porRevisar}
            onPress={() => router.push('/admin' as Href)}
          />
        )}
        <Opcion icono="bloquear" texto="Usuarios bloqueados" onPress={() => router.push('/ajustes/bloqueados')} />
        <Opcion icono="legal" texto="Términos y privacidad" onPress={() => router.push('/legal')} />
      </View>

      <Boton texto="Cerrar sesión" icono="salir" variante="secundario" onPress={salir} />
      <Boton
        texto="Borrar mi cuenta"
        icono="borrar"
        variante="peligro"
        onPress={confirmarBorrado}
        cargando={borrando}
      />
    </ScrollView>
  );
}

function Opcion({
  icono,
  texto,
  burbuja = 0,
  onPress,
}: {
  icono: NombreIcono;
  texto: string;
  burbuja?: number;
  onPress: () => void;
}) {
  return (
    <Pressable style={styles.opcion} onPress={onPress}>
      <Icono nombre={icono} color={colors.verde} />
      <Text style={styles.textoOpcion}>{texto}</Text>
      <Burbuja cantidad={burbuja} />
      <Icono nombre="siguiente" color={colors.verde} />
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
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0EADF',
  },
  textoOpcion: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.verdeProfundo },
});
