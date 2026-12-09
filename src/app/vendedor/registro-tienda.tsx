import { router, type Href } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { FormTienda } from '@/components/FormTienda';
import { PantallaFormulario } from '@/components/Formulario';
import { subirImagen } from '@/lib/archivos';
import { actualizarTienda, crearTienda } from '@/lib/vendedor';
import { colors } from '@/theme/colors';

export default function RegistroTienda() {
  return (
    <PantallaFormulario>
      <Text style={styles.intro}>
        Abre tu tienda en Mío 10. Después te pediremos verificar tu identidad con tu DNI; cuando la aprobemos, tus plantas aparecen en el feed.
      </Text>
      <FormTienda
        textoBoton="Registrar tienda"
        onGuardar={async (datos, logo) => {
          const tienda = await crearTienda(datos);
          // El logo va en la carpeta de la tienda, así que se sube después de crearla.
          if (logo) {
            const ruta = await subirImagen('fotos', tienda.id, logo);
            await actualizarTienda(tienda.id, { logo_path: ruta });
          }
          // Paso siguiente: verificar identidad. Al volver, cae en el panel (/vendedor).
          // Las rutas tipadas registran vendedor/index como /vendedor/index; la ruta real es /vendedor.
          router.replace('/vendedor' as Href);
          router.push('/vendedor/verificacion');
        }}
      />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, color: colors.verdeProfundo, lineHeight: 21 },
});
