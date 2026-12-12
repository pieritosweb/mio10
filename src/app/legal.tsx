import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/theme/colors';
import { tipografia } from '@/theme/typography';
import { useMargenInferior } from '@/hooks/useMargenInferior';

// BORRADOR: revisar con un abogado antes de publicar en las tiendas.
// Versión web pública (Google Play): web/privacidad/ → jarjargreen.com/mio10/privacidad/
// Mantener ambos textos en sincronía.
const RESPONSABLE = 'JAR JAR GREEN S.A.C.';
const CONTACTO = 'paskinho@gmail.com';
const ACTUALIZADO = '9 de diciembre de 2026';

const SECCIONES: { titulo: string; parrafos: string[] }[] = [
  {
    titulo: 'Términos de uso',
    parrafos: [
      'Mío 10 es una plataforma que conecta a personas que venden plantas (vendedores) con personas que quieren comprarlas (compradores) en el Perú. Mío 10 no es parte de la compraventa: cada vendedor es responsable de sus productos, sus precios, sus envíos y del cumplimiento de las normas que le apliquen.',
      'Para usar la app debes tener al menos 18 años y registrarte con un número de celular válido. Eres responsable de lo que hagas con tu cuenta.',
    ],
  },
  {
    titulo: 'Compras y pagos',
    parrafos: [
      'Al tocar ¡Mío! te comprometes a comprar el producto al precio publicado. Tienes 24 horas para pagar y enviar tu voucher; si no lo haces, la compra se cancela y el producto vuelve a estar disponible.',
      'Los pagos con Yape o Plin se hacen directamente al vendedor. Mío 10 no recibe ni custodia tu dinero. Cualquier reclamo sobre el pago, el estado de la planta o el envío se coordina primero con el vendedor; puedes reportarlo desde la app.',
    ],
  },
  {
    titulo: 'Reglas para vendedores',
    parrafos: [
      'Solo puedes vender plantas que tengas y describir su estado con fotos reales. Está prohibido vender especies protegidas o de extracción ilegal, y plantas o productos cuyo comercio o traslado no esté permitido.',
      'El envío de plantas entre regiones puede requerir autorización de SENASA. Cumplir esos requisitos es responsabilidad del vendedor.',
      'Antes de aparecer en la app, cada vendedor debe verificar su identidad con su DNI y una selfie, y un administrador de Mío 10 revisa la tienda. Podemos rechazar la verificación, suspender tiendas o retirar productos que incumplan estas reglas.',
    ],
  },
  {
    titulo: 'Contenido prohibido y reportes',
    parrafos: [
      'No se permiten estafas, contenido ofensivo, discriminatorio o sexual, spam ni suplantación de identidad. Puedes reportar productos, tiendas y usuarios, y bloquear a cualquier usuario desde la app. Revisamos los reportes y podemos suspender cuentas que incumplan estas reglas.',
    ],
  },
  {
    titulo: 'Política de privacidad',
    parrafos: [
      'Tratamos tus datos personales conforme a la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.',
      'Datos que recogemos: número de celular, nombre, direcciones de envío, capturas de pago (vouchers), fotos y datos de tu tienda, y tu actividad de compras y ventas. Si eres vendedor, además: número y fotos de tu DNI, una selfie con tu DNI y, si lo registras, tu RUC.',
      'Para qué los usamos: crear tu cuenta, procesar tus compras y ventas, que el vendedor pueda enviarte tu pedido, prevenir fraudes, atender reportes y enviarte notificaciones sobre tus pedidos.',
      'Verificación de vendedores: usamos el DNI, la selfie y el RUC solo para confirmar tu identidad antes de aprobar tu tienda y para investigar reportes de fraude. Se guardan en un almacenamiento privado al que solo acceden los administradores de Mío 10, no se muestran a los compradores (solo la insignia de vendedor verificado o de negocio con RUC) y se borran cuando eliminas tu cuenta.',
      'Con quién los compartimos: con el vendedor o comprador de cada pedido, solo lo necesario para completarlo (nombre, teléfono, dirección y voucher). Usamos proveedores de infraestructura (Supabase) para almacenar los datos. No vendemos tus datos.',
    ],
  },
  {
    titulo: 'Tus derechos y borrar tu cuenta',
    parrafos: [
      'Puedes acceder, rectificar y cancelar tus datos, u oponerte a su uso. Puedes borrar tu cuenta en cualquier momento desde Perfil → Borrar mi cuenta: se eliminan tu perfil, tu tienda y tus productos. Los registros de pedidos ya realizados se conservan sin tus datos de perfil, porque la otra parte los necesita como historial.',
      `Para cualquier consulta sobre tus datos, escríbenos a ${CONTACTO}.`,
    ],
  },
];

export default function Legal() {
  const margen = useMargenInferior();
  return (
    <ScrollView style={styles.pantalla} contentContainerStyle={[styles.contenido, margen]}>
      <Text style={styles.actualizado}>
        Responsable: {RESPONSABLE}. Última actualización: {ACTUALIZADO}
      </Text>
      {SECCIONES.map((s) => (
        <View key={s.titulo} style={styles.seccion}>
          <Text style={styles.titulo}>{s.titulo}</Text>
          {s.parrafos.map((p) => (
            <Text key={p.slice(0, 40)} style={styles.parrafo}>
              {p}
            </Text>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pantalla: { backgroundColor: colors.fondo },
  contenido: { padding: 20, gap: 20, paddingBottom: 48 },
  actualizado: { fontSize: 12, color: colors.textoSuave },
  seccion: { gap: 8 },
  titulo: { ...tipografia.subtitulo, fontSize: 16, color: colors.texto },
  parrafo: { fontSize: 14, lineHeight: 19, color: colors.texto },
});
