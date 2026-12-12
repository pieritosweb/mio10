import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SelectorEnvios } from '@/components/Envios';
import { Boton, Campo } from '@/components/Formulario';
import { elegirImagenes, type ImagenLocal } from '@/lib/archivos';
import { opcionesEnvio, type OpcionEnvio } from '@/lib/envios';
import { urlFoto } from '@/lib/productos';
import { normalizarWhatsApp, type DatosTienda, type Tienda } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

type Props = {
  inicial?: Tienda | null;
  textoBoton: string;
  /** Recibe los datos y, si eligió uno nuevo, el logo a subir. */
  onGuardar: (datos: DatosTienda, logo: ImagenLocal | null) => Promise<void>;
};

export function FormTienda({ inicial, textoBoton, onGuardar }: Props) {
  const [nombre, setNombre] = useState(inicial?.nombre ?? '');
  const [ciudad, setCiudad] = useState(inicial?.ciudad ?? '');
  const [whatsapp, setWhatsapp] = useState(inicial?.whatsapp?.replace(/^\+51/, '') ?? '');
  const [titular, setTitular] = useState(inicial?.yape_titular ?? '');
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? '');
  const [envios, setEnvios] = useState<OpcionEnvio[]>(opcionesEnvio(inicial?.envios_defecto ?? []));
  const [politicas, setPoliticas] = useState(inicial?.politicas_defecto ?? '');
  const [logo, setLogo] = useState<ImagenLocal | null>(null);
  const [guardando, setGuardando] = useState(false);

  const whatsappValido = normalizarWhatsApp(whatsapp);
  const titularValido = titular.trim().length >= 3;
  const valido = nombre.trim().length >= 2 && !!whatsappValido && titularValido;
  const logoActual = logo?.uri ?? urlFoto(inicial?.logo_path ?? undefined);

  async function guardar() {
    if (!whatsappValido) return;
    setGuardando(true);
    try {
      await onGuardar(
        {
          nombre: nombre.trim(),
          ciudad: ciudad.trim() || null,
          whatsapp: whatsappValido,
          yape_titular: titular.trim(),
          descripcion: descripcion.trim() || null,
          envios_defecto: envios,
          politicas_defecto: politicas.trim() || null,
        },
        logo,
      );
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <View style={styles.form}>
      <Pressable
        style={styles.logo}
        onPress={async () => {
          const [imagen] = await elegirImagenes(1);
          if (imagen) setLogo(imagen);
        }}>
        {logoActual ? (
          <Image source={logoActual} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <Text style={styles.textoLogo}>Elegir logo</Text>
        )}
      </Pressable>
      <Campo etiqueta="Nombre de la tienda" value={nombre} onChangeText={setNombre} maxLength={60} />
      <Campo etiqueta="Ciudad" value={ciudad} onChangeText={setCiudad} maxLength={60} placeholder="Lima" />
      <Campo
        etiqueta="WhatsApp (también tu Yape/Plin)"
        value={whatsapp}
        onChangeText={(t) => setWhatsapp(t.replace(/\D/g, '').slice(0, 11))}
        keyboardType="phone-pad"
        placeholder="987 654 321"
        ayuda={whatsapp && !whatsappValido ? 'Debe ser un celular de 9 dígitos que empiece con 9.' : undefined}
        autoCorrect={false}
        spellCheck={false}
      />
      <Campo
        etiqueta="A nombre de"
        value={titular}
        onChangeText={setTitular}
        maxLength={80}
        autoCapitalize="words"
        placeholder="Como aparece en tu Yape/Plin"
        ayuda="El comprador lo verá al pagar, para confirmar que te yapea a ti."
      />
      <Campo
        etiqueta="Descripción"
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        maxLength={1000}
        placeholder="¿Qué plantas vendes? ¿Haces envíos a provincia?"
        autoCapitalize="sentences"
      />
      <View style={styles.seccion}>
        <Text style={styles.titulo}>Envíos por defecto</Text>
        <Text style={styles.ayuda}>Cada producto nuevo parte de esto. Puedes cambiarlo en cada producto.</Text>
        <Text style={styles.etiqueta}>¿Cómo envías?</Text>
        <SelectorEnvios valor={envios} onCambiar={setEnvios} />
      </View>
      <Campo
        etiqueta="Envío y políticas"
        value={politicas}
        onChangeText={setPoliticas}
        multiline
        maxLength={1000}
        autoCapitalize="sentences"
        placeholder="Costo, en cuántos días sale, cómo se empaca, si aceptas cambios…"
      />
      <Boton texto={textoBoton} icono="guardar" onPress={guardar} deshabilitado={!valido} cargando={guardando} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16 },
  logo: {
    alignSelf: 'center',
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textoLogo: { color: colors.verde, fontWeight: '700' },
  seccion: { gap: 6 },
  titulo: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.texto },
  ayuda: { fontSize: 11, color: colors.textoSuave },
  etiqueta: { fontSize: 13, fontWeight: '700', color: colors.texto, marginTop: 4 },
});
