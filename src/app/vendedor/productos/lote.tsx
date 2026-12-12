import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { alerta } from '@/components/Dialogo';
import { Boton, Chip, PantallaFormulario, Tarjeta } from '@/components/Formulario';
import { Icono } from '@/components/Icono';
import { mostrarAviso } from '@/components/CapaAviso';
import { useMiTienda } from '@/hooks/useMiTienda';
import { elegirImagenes, subirImagen, type ImagenLocal } from '@/lib/archivos';
import { CATEGORIAS, crearBorradores } from '@/lib/vendedor';
import { colors } from '@/theme/colors';

const MAX_FILAS = 30;

type Fila = { clave: number; foto?: ImagenLocal; titulo: string; precio: string; stock: string };

let siguienteClave = 1;
const filaVacia = (foto?: ImagenLocal): Fila => ({ clave: siguienteClave++, foto, titulo: '', precio: '', stock: '1' });

const numero = (texto: string) => Number(texto.replace(',', '.'));
const filaValida = (f: Fila) =>
  f.titulo.trim().length >= 3 && numero(f.precio) > 0 && Number.isInteger(Number(f.stock)) && Number(f.stock) >= 0;
const filaEnBlanco = (f: Fila) => !f.foto && !f.titulo.trim() && !f.precio.trim();

/** Carga rápida: varias plantas como borradores para completarlas y publicarlas después. */
export default function CrearVarios() {
  const { tienda } = useMiTienda();
  const [filas, setFilas] = useState<Fila[]>(() => [filaVacia(), filaVacia(), filaVacia()]);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  // Las filas vacías se ignoran; las que tienen algo deben estar completas.
  const conDatos = filas.filter((f) => !filaEnBlanco(f));
  const valido = conDatos.length > 0 && conDatos.every(filaValida);

  function cambiar(clave: number, cambios: Partial<Fila>) {
    setFilas((fs) => fs.map((f) => (f.clave === clave ? { ...f, ...cambios } : f)));
  }

  async function desdeFotos() {
    const libres = MAX_FILAS - conDatos.length;
    if (libres <= 0) return;
    const fotos = await elegirImagenes(libres);
    if (fotos.length === 0) return;
    // Primero llena las filas en blanco y luego agrega las que falten.
    setFilas((fs) => {
      const pendientes = [...fotos];
      const llenas = fs.map((f) => (filaEnBlanco(f) && pendientes.length ? { ...f, foto: pendientes.shift() } : f));
      return [...llenas, ...pendientes.map((p) => filaVacia(p))].slice(0, MAX_FILAS);
    });
  }

  async function cambiarFoto(clave: number) {
    const [foto] = await elegirImagenes(1);
    if (foto) cambiar(clave, { foto });
  }

  async function guardar() {
    if (!tienda) return;
    setGuardando(true);
    try {
      const listas = [];
      for (const f of conDatos) {
        listas.push({
          titulo: f.titulo.trim(),
          precio: Math.round(numero(f.precio) * 100) / 100,
          stock: Number(f.stock),
          categoria,
          foto: f.foto ? await subirImagen('fotos', tienda.id, f.foto) : undefined,
        });
      }
      await crearBorradores(tienda, listas);
      mostrarAviso(listas.length === 1 ? 'Se creó 1 borrador' : `Se crearon ${listas.length} borradores`);
      router.back();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudieron crear los productos.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <PantallaFormulario>
      <Text style={styles.aviso}>
        Se guardan como borradores con los envíos y políticas de tu tienda. Después completa cada uno (más fotos,
        descripción) y publícalo o prográmalo como drop.
      </Text>

      <Boton
        texto="Agregar desde fotos"
        icono="galeria"
        variante="secundario"
        onPress={desdeFotos}
        deshabilitado={conDatos.length >= MAX_FILAS}
      />
      <Text style={styles.ayuda}>Elige varias fotos: se crea una fila por foto.</Text>

      {filas.map((f, i) => {
        const incompleta = !filaEnBlanco(f) && !filaValida(f);
        return (
          <View key={f.clave} style={[styles.fila, incompleta && styles.filaIncompleta]}>
            <Pressable
              style={styles.foto}
              onPress={() => cambiarFoto(f.clave)}
              accessibilityRole="button"
              accessibilityLabel={f.foto ? 'Cambiar foto' : 'Agregar foto'}>
              {f.foto ? (
                <Image source={{ uri: f.foto.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <Icono nombre="camara" tamano={24} color={colors.verde} />
              )}
            </Pressable>
            <View style={styles.datos}>
              <TextInput
                style={styles.input}
                placeholder={`Planta ${i + 1}`}
                placeholderTextColor={colors.textoTenue}
                value={f.titulo}
                onChangeText={(titulo) => cambiar(f.clave, { titulo })}
                maxLength={80}
              />
              <View style={styles.filaNumeros}>
                <TextInput
                  style={[styles.input, styles.flex]}
                  placeholder="Precio S/"
                  placeholderTextColor={colors.textoTenue}
                  keyboardType="decimal-pad"
                  value={f.precio}
                  onChangeText={(precio) => cambiar(f.clave, { precio })}
                />
                <TextInput
                  style={[styles.input, styles.stock]}
                  placeholder="Stock"
                  placeholderTextColor={colors.textoTenue}
                  keyboardType="number-pad"
                  value={f.stock}
                  onChangeText={(stock) => cambiar(f.clave, { stock })}
                />
              </View>
            </View>
            <Pressable
              style={styles.quitar}
              hitSlop={8}
              onPress={() => setFilas((fs) => (fs.length > 1 ? fs.filter((x) => x.clave !== f.clave) : [filaVacia()]))}
              accessibilityRole="button"
              accessibilityLabel="Quitar fila">
              <Icono nombre="cerrar" tamano={18} color={colors.textoSuave} />
            </Pressable>
          </View>
        );
      })}

      {filas.length < MAX_FILAS && (
        <Boton
          texto="Agregar fila"
          icono="agregar"
          variante="secundario"
          onPress={() => setFilas((fs) => [...fs, filaVacia()])}
        />
      )}

      <Tarjeta titulo="Categoría para todas (opcional)">
        <View style={styles.chips}>
          {CATEGORIAS.map((c) => (
            <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(categoria === c ? null : c)} />
          ))}
        </View>
      </Tarjeta>

      <Boton
        texto={conDatos.length > 1 ? `Crear ${conDatos.length} borradores` : 'Crear borrador'}
        icono="guardar"
        onPress={guardar}
        deshabilitado={!valido || !tienda}
        cargando={guardando}
      />
      {!valido && conDatos.length > 0 && (
        <Text style={styles.ayuda}>Cada fila necesita nombre (3 letras o más), precio y stock.</Text>
      )}
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  aviso: {
    fontSize: 12,
    color: colors.textoTinteVerde,
    backgroundColor: colors.tinteVerde,
    borderRadius: 10,
    padding: 10,
  },
  ayuda: { fontSize: 11, color: colors.textoSuave },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.superficie,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 10,
  },
  filaIncompleta: { borderColor: colors.amarillo },
  foto: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datos: { flex: 1, gap: 6 },
  filaNumeros: { flexDirection: 'row', gap: 6 },
  input: {
    height: 40,
    backgroundColor: colors.fondo,
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 14,
    color: colors.texto,
  },
  stock: { width: 70, textAlign: 'center' },
  quitar: { alignSelf: 'flex-start' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
