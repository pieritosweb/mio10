import { Text, type StyleProp, type TextStyle } from 'react-native';

import { palabrasBusqueda } from '@/lib/productos';
import { colors } from '@/theme/colors';

const sinTilde = (c: string) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Texto con las palabras buscadas en verde y negrita, sin importar tildes ni mayúsculas. */
export function Resaltado({
  texto,
  busqueda,
  style,
  numberOfLines,
}: {
  texto: string;
  busqueda: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  // Normaliza letra por letra para que cada posición siga apuntando al texto original.
  const normal = [...texto].map(sinTilde);
  const plano = normal.join('');
  const inicio: number[] = [];
  normal.reduce((pos, c) => (inicio.push(pos), pos + c.length), 0);

  const marcado = new Array<boolean>(normal.length).fill(false);
  for (const palabra of palabrasBusqueda(busqueda)) {
    let desde = plano.indexOf(palabra);
    while (desde !== -1) {
      const hasta = desde + palabra.length;
      inicio.forEach((p, i) => {
        if (p >= desde && p < hasta) marcado[i] = true;
      });
      desde = plano.indexOf(palabra, hasta);
    }
  }

  const letras = [...texto];
  const tramos: { texto: string; marcado: boolean }[] = [];
  letras.forEach((c, i) => {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && ultimo.marcado === marcado[i]) ultimo.texto += c;
    else tramos.push({ texto: c, marcado: marcado[i] });
  });

  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {tramos.map((t, i) =>
        t.marcado ? (
          <Text key={i} style={{ color: colors.verde, fontWeight: '900' }}>
            {t.texto}
          </Text>
        ) : (
          t.texto
        ),
      )}
    </Text>
  );
}
