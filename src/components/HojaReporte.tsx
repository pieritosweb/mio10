import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Boton, Campo } from '@/components/Formulario';
import { claveReporte, MOTIVOS_REPORTE, reportar, type TipoReporte } from '@/lib/moderacion';
import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { alerta } from '@/components/Dialogo';

type Props = {
  /** Qué se reporta; null cierra la hoja. */
  objetivo: { tipo: TipoReporte; id: string } | null;
  onCerrar: () => void;
  /** Se llama tras enviar, con la clave `tipo:objetivo` para marcarlo como reportado. */
  onReportado?: (clave: string) => void;
};

const TITULO: Record<TipoReporte, string> = {
  producto: 'Reportar producto',
  tienda: 'Reportar tienda',
  usuario: 'Reportar usuario',
};

export function HojaReporte({ objetivo, onCerrar, onReportado }: Props) {
  const [motivo, setMotivo] = useState<string | null>(null);
  const [detalle, setDetalle] = useState('');
  const [enviando, setEnviando] = useState(false);
  const { bottom } = useSafeAreaInsets();

  function cerrar() {
    setMotivo(null);
    setDetalle('');
    onCerrar();
  }

  async function enviar() {
    if (!objetivo || !motivo) return;
    setEnviando(true);
    try {
      await reportar(objetivo.tipo, objetivo.id, detalle.trim() ? `${motivo}: ${detalle.trim()}` : motivo);
      onReportado?.(claveReporte(objetivo.tipo, objetivo.id));
      cerrar();
      alerta('Gracias', 'Recibimos tu reporte y lo revisaremos pronto.');
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo enviar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal visible={!!objetivo} transparent animationType="slide" onRequestClose={cerrar}>
      <KeyboardAvoidingView style={styles.fondo} behavior="padding">
        <Pressable style={styles.flex} onPress={cerrar} />
        <View style={[styles.hoja, { paddingBottom: 32 + bottom }]}>
          <Text style={styles.titulo}>{objetivo ? TITULO[objetivo.tipo] : ''}</Text>
          {MOTIVOS_REPORTE.map((m) => (
            <Pressable key={m} style={styles.opcion} onPress={() => setMotivo(m)}>
              <View style={[styles.radio, motivo === m && styles.radioActivo]} />
              <Text style={styles.textoOpcion}>{m}</Text>
            </Pressable>
          ))}
          <Campo
            etiqueta="Detalles (opcional)"
            value={detalle}
            onChangeText={setDetalle}
            multiline
            maxLength={500}
            autoCapitalize="sentences"
          />
          <Boton texto="Enviar reporte" icono="reportar" onPress={enviar} deshabilitado={!motivo} cargando={enviando} />
          <Boton texto="Cancelar" variante="secundario" onPress={cerrar} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  flex: { flex: 1 },
  hoja: {
    backgroundColor: colors.fondo,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    gap: 10,
  },
  titulo: { ...tipografia.subtitulo, color: colors.texto, marginBottom: 4 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: colors.verde },
  radioActivo: { backgroundColor: colors.verde },
  textoOpcion: { fontSize: 14, color: colors.texto },
});
