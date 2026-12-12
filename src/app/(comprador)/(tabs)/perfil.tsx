import { router, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { Burbuja } from '@/components/Burbuja';
import { ElegirAvatar } from '@/components/ElegirAvatar';
import { FotoProducto } from '@/components/FotoProducto';
import { Boton, Campo, Tarjeta } from '@/components/Formulario';
import { Icono, type NombreIcono } from '@/components/Icono';
import { PideSesion } from '@/components/PideSesion';
import { useMiTienda } from '@/hooks/useMiTienda';
import { escribirSoporteCorreo, escribirSoporteWhatsApp } from '@/lib/soporte';
import { useAuth } from '@/lib/auth';
import { miPerfil } from '@/lib/avatares';
import { miCuponBienvenida, type Cupon } from '@/lib/cupones';
import { borrarMiCuenta } from '@/lib/moderacion';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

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
  const [avatar, setAvatar] = useState<string | null>(null);
  const [eligiendo, setEligiendo] = useState(false);
  const [cupon, setCupon] = useState<Cupon | null>(null);
  const { tienda } = useMiTienda();

  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      miCuponBienvenida().then(setCupon).catch(console.warn);
      miPerfil(uid)
        .then((data) => {
          setNombre(data?.nombre ?? '');
          setNombreGuardado(data?.nombre ?? '');
          setAvatar(data?.avatar ?? null);
          setEsAdmin(data?.rol === 'admin');
        })
        .catch(console.warn);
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
    if (error) alerta('Ups', 'No pudimos guardar tu nombre.');
    else setNombreGuardado(nombre.trim());
  }

  function confirmarBorrado() {
    alerta(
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
              alerta('No se pudo borrar', e instanceof Error ? e.message : 'Intenta de nuevo.');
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
        <View style={styles.cabecera}>
          <Pressable onPress={() => setEligiendo(true)} accessibilityRole="button" accessibilityLabel="Cambiar avatar">
            <Avatar valor={avatar} nombre={nombreGuardado} tamano={84} />
            <View style={styles.lapiz}>
              <Icono nombre="editar" tamano={14} color={colors.crema} />
            </View>
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.saludo} numberOfLines={1}>
              {nombreGuardado ? `Hola, ${nombreGuardado.split(' ')[0]}` : 'Hola 🌿'}
            </Text>
            <Text style={styles.telefono}>{session?.user.phone ? `+${session.user.phone}` : 'Modo desarrollo'}</Text>
          </View>
        </View>
        <Campo
          etiqueta="Nombre para tus pedidos"
          value={nombre}
          onChangeText={setNombre}
          maxLength={80}
          autoCapitalize="words"
          ayuda="Lo ve la tienda para enviarte tu planta. En tus reseñas solo sale tu primer nombre."
        />
        {nombre.trim() !== nombreGuardado && (
          <Boton texto="Guardar nombre" icono="guardar" onPress={guardarNombre} cargando={guardando} />
        )}
      </Tarjeta>

      {tienda && (
        // La tienda es la otra faceta de la misma cuenta: su nombre es público; el tuyo, no.
        <Pressable style={styles.tienda} onPress={() => router.push('/vendedor' as Href)}>
          <FotoProducto ruta={tienda.logo_path ?? undefined} style={styles.logoTienda} />
          <View style={styles.flex}>
            <Text style={styles.etiquetaTienda}>Tu tienda</Text>
            <Text style={styles.nombreTienda} numberOfLines={1}>
              {tienda.nombre}
            </Text>
            <Text style={styles.estadoTienda}>
              {tienda.estado === 'aprobada'
                ? 'Visible para todos'
                : tienda.estado === 'suspendida'
                  ? 'Suspendida'
                  : 'En revisión'}
            </Text>
          </View>
          <Icono nombre="siguiente" color={colors.verde} />
        </Pressable>
      )}

      {cupon && (
        <View style={styles.cupon}>
          <Icono nombre="promo" tamano={28} color={colors.coral} />
          <View style={styles.flex}>
            <Text style={styles.etiquetaTienda}>Tu cupón de bienvenida</Text>
            <Text style={styles.montoCupon}>S/ {Number(cupon.monto)} de descuento</Text>
            <Text style={styles.estadoTienda}>
              Desde S/ {Number(cupon.pedido_minimo)} · Vence el {new Date(cupon.vence_en).toLocaleDateString('es-PE')} ·
              Lo podrás usar cuando activemos los pagos en la app.
            </Text>
          </View>
        </View>
      )}

      <View style={styles.menu}>
        {/* Las rutas tipadas registran vendedor/index como /vendedor/index; la ruta real es /vendedor. */}
        {/* Un admin no abre tienda; tiene su panel en la pestaña Panel. */}
        {!esAdmin && <Opcion icono="favorito" texto="Mis favoritos" onPress={() => router.push('/favoritos')} />}
        {tienda && (
          <Opcion icono="tienda" texto="Ver mi tienda" onPress={() => router.push(`/tienda/${tienda.id}`)} />
        )}
        {!tienda && !esAdmin && (
          <Opcion icono="tienda" texto="Abrir mi tienda" onPress={() => router.push('/vendedor' as Href)} />
        )}
        <Opcion icono="bloquear" texto="Usuarios bloqueados" onPress={() => router.push('/ajustes/bloqueados')} />
        <Opcion
          icono="ayuda"
          texto="Ayuda y contacto"
          onPress={() =>
            alerta('¿Cómo quieres escribirnos?', 'La administración de Mío 10 te responde.', [
              { text: 'WhatsApp', onPress: () => escribirSoporteWhatsApp().catch(() => {}) },
              { text: 'Correo', onPress: () => escribirSoporteCorreo().catch(() => {}) },
              { text: 'Cancelar', style: 'cancel' },
            ])
          }
        />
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
      {uid && (
        <ElegirAvatar
          visible={eligiendo}
          uid={uid}
          actual={avatar}
          onCerrar={() => setEligiendo(false)}
          onCambio={setAvatar}
        />
      )}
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
  pantalla: { backgroundColor: 'transparent' },
  contenido: { padding: 16, gap: 16, paddingBottom: 48 },
  telefono: { fontSize: 15, color: colors.textoSuave },
  flex: { flex: 1, gap: 2 },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  saludo: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.texto },
  lapiz: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.verde,
    borderWidth: 2,
    borderColor: colors.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tienda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.verde,
    padding: 14,
  },
  logoTienda: { width: 52, height: 52, borderRadius: 26 },
  cupon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.coral,
    padding: 14,
  },
  montoCupon: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: colors.texto },
  etiquetaTienda: { fontSize: 12, fontWeight: '800', color: colors.verde, textTransform: 'uppercase' },
  nombreTienda: { fontFamily: 'Nunito_800ExtraBold', fontSize: 18, color: colors.texto },
  estadoTienda: { fontSize: 13, color: colors.textoSuave },
  menu: { backgroundColor: colors.superficie, borderRadius: 16, overflow: 'hidden' },
  opcion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.borde,
  },
  textoOpcion: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.texto },
});
