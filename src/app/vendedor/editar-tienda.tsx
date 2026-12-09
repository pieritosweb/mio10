import { router } from 'expo-router';
import { ActivityIndicator, StyleSheet } from 'react-native';

import { FormTienda } from '@/components/FormTienda';
import { PantallaFormulario } from '@/components/Formulario';
import { useMiTienda } from '@/hooks/useMiTienda';
import { subirImagen } from '@/lib/archivos';
import { actualizarTienda } from '@/lib/vendedor';
import { colors } from '@/theme/colors';

export default function EditarTienda() {
  const { tienda, cargando } = useMiTienda();

  if (cargando || !tienda) return <ActivityIndicator style={styles.centro} color={colors.verde} />;

  return (
    <PantallaFormulario>
      <FormTienda
        inicial={tienda}
        textoBoton="Guardar cambios"
        onGuardar={async (datos, logo) => {
          const logo_path = logo ? await subirImagen('fotos', tienda.id, logo) : tienda.logo_path;
          await actualizarTienda(tienda.id, { ...datos, logo_path });
          router.back();
        }}
      />
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colors.crema },
});
