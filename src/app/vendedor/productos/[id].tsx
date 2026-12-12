import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Boton, Campo, Chip, PantallaFormulario, Tarjeta } from '@/components/Formulario';
import { SelectorEnvios } from '@/components/Envios';
import { Icono } from '@/components/Icono';
import { fechaDropInicial, SelectorFecha, textoFechaDrop } from '@/components/SelectorFecha';
import { useMiTienda } from '@/hooks/useMiTienda';
import { elegirImagenes, subirImagen, type ImagenLocal } from '@/lib/archivos';
import { opcionesEnvio, type OpcionEnvio } from '@/lib/envios';
import { urlFoto } from '@/lib/productos';
import { archivarProducto, CATEGORIAS, guardarProducto, obtenerMiProducto } from '@/lib/vendedor';
import { colors } from '@/theme/colors';
import { alerta } from '@/components/Dialogo';

const MAX_FOTOS = 8;

// Una foto ya subida (ruta en el bucket) o una nueva elegida de la galería.
type Foto = { ruta: string } | { local: ImagenLocal };

// Publicar ya, dejar como borrador o programar un drop (borrador con fecha que se publica solo).
type Cuando = 'ahora' | 'borrador' | 'drop';

const OPCIONES_CUANDO: { valor: Cuando; texto: string }[] = [
  { valor: 'ahora', texto: 'Publicar ahora' },
  { valor: 'drop', texto: '🔥 Programar drop' },
  { valor: 'borrador', texto: 'Borrador' },
];

export default function EditarProducto() {
  // "clonar": id de un producto propio del que se copia todo menos las fotos.
  const { id, clonar } = useLocalSearchParams<{ id: string; clonar?: string }>();
  const esNuevo = id === 'nuevo';
  const fuente = esNuevo ? clonar : id;
  const { tienda } = useMiTienda();

  const [cargando, setCargando] = useState(!!fuente);
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  // null: aún no se tocó; un producto nuevo toma los envíos y políticas por defecto de la tienda.
  const [politicasElegidas, setPoliticas] = useState<string | null>(null);
  const [enviosElegidos, setEnvios] = useState<OpcionEnvio[] | null>(null);
  const politicas = politicasElegidas ?? tienda?.politicas_defecto ?? '';
  const envios = enviosElegidos ?? opcionesEnvio(tienda?.envios_defecto);
  const [categoria, setCategoria] = useState<string | null>(null);
  const [precio, setPrecio] = useState('');
  const [stock, setStock] = useState('1');
  const [cuando, setCuando] = useState<Cuando>('ahora');
  const [publicaEn, setPublicaEn] = useState<Date>(fechaDropInicial);
  // Un admin lo ocultó: solo puede quedar como borrador.
  const [oculto, setOculto] = useState(false);
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!fuente) return;
    obtenerMiProducto(fuente)
      .then((p) => {
        if (!p) return;
        if (esNuevo) {
          // Copia: mismos datos, sin fotos y como borrador hasta que le pongas las suyas.
          setTitulo(`${p.titulo} (copia)`.slice(0, 80));
          setDescripcion(p.descripcion ?? '');
          setPoliticas(p.politicas_envio ?? '');
          setEnvios(opcionesEnvio(p.envios));
          setCategoria(p.categoria);
          setPrecio(String(p.precio));
          setStock(String(p.stock));
          setCuando('borrador');
          return;
        }
        setTitulo(p.titulo);
        setDescripcion(p.descripcion ?? '');
        setPoliticas(p.politicas_envio ?? '');
        setEnvios(opcionesEnvio(p.envios));
        setCategoria(p.categoria);
        setPrecio(String(p.precio));
        setStock(String(p.stock));
        setOculto(p.oculto_por_admin);
        if (p.publica_en) {
          setCuando('drop');
          setPublicaEn(new Date(p.publica_en));
        } else {
          setCuando(p.estado === 'publicado' || p.estado === 'agotado' ? 'ahora' : 'borrador');
        }
        setFotos(p.fotos.map((ruta) => ({ ruta })));
      })
      .catch((e) => console.warn(e))
      .finally(() => setCargando(false));
  }, [fuente, esNuevo]);

  const precioNum = Number(precio.replace(',', '.'));
  const stockNum = Number(stock);
  const valido =
    titulo.trim().length >= 3 &&
    precioNum > 0 &&
    Number.isInteger(stockNum) &&
    stockNum >= 0 &&
    (cuando === 'borrador' || fotos.length > 0) &&
    (cuando !== 'drop' || stockNum >= 1);

  async function agregarFotos() {
    const nuevas = await elegirImagenes(MAX_FOTOS - fotos.length);
    setFotos((f) => [...f, ...nuevas.map((local) => ({ local }))].slice(0, MAX_FOTOS));
  }

  async function guardar() {
    if (!tienda) return;
    if (cuando === 'drop' && publicaEn.getTime() < Date.now() + 5 * 60 * 1000) {
      alerta('Elige otra hora', 'Programa el drop con al menos 5 minutos de anticipación.');
      return;
    }
    setGuardando(true);
    try {
      // Sube las fotos nuevas a fotos/{tienda}/... y conserva el orden.
      const rutas: string[] = [];
      for (const f of fotos) {
        rutas.push('ruta' in f ? f.ruta : await subirImagen('fotos', tienda.id, f.local));
      }
      await guardarProducto(tienda.id, esNuevo ? null : id, {
        titulo: titulo.trim(),
        descripcion: descripcion.trim() || null,
        politicas_envio: politicas.trim() || null,
        envios,
        categoria,
        fotos: rutas,
        precio: Math.round(precioNum * 100) / 100,
        stock: stockNum,
        estado: cuando === 'ahora' ? (stockNum === 0 ? 'agotado' : 'publicado') : 'borrador',
        publica_en: cuando === 'drop' ? publicaEn.toISOString() : null,
      });
      router.back();
    } catch (e) {
      alerta('Ups', e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  function archivar() {
    alerta('¿Archivar producto?', 'Dejará de mostrarse en tu tienda y en el feed.', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Archivar',
        style: 'destructive',
        onPress: async () => {
          try {
            await archivarProducto(id);
            router.back();
          } catch (e) {
            alerta('Ups', e instanceof Error ? e.message : 'No se pudo archivar.');
          }
        },
      },
    ]);
  }

  if (cargando) return <ActivityIndicator style={styles.centro} color={colors.verde} />;

  return (
    <PantallaFormulario>
      <Stack.Screen
        options={{ title: clonar ? 'Copia de producto' : esNuevo ? 'Nuevo producto' : 'Editar producto' }}
      />
      {oculto && (
        <Text style={styles.avisoOculto}>
          Un admin ocultó este producto tras un reporte: puedes editarlo, pero no volver a publicarlo. Escríbenos si
          crees que es un error.
        </Text>
      )}
      {clonar && (
        <Text style={styles.aviso}>Copiamos todo menos las fotos. Agrégale las suyas y ajusta lo que cambie.</Text>
      )}

      <Tarjeta titulo={`Fotos (${fotos.length}/${MAX_FOTOS})`}>
        <Text style={styles.ayuda}>
          La portada es la que se ve en el feed. Toca otra foto para usarla como portada.
        </Text>
        <View style={styles.galeria}>
          {fotos.map((f, i) => (
            <Pressable
              key={'ruta' in f ? f.ruta : f.local.uri}
              style={styles.foto}
              disabled={i === 0}
              onPress={() =>
                alerta('¿Usar como portada?', 'Será la foto que se vea en el feed.', [
                  { text: 'Cancelar', style: 'cancel' },
                  {
                    text: 'Usar como portada',
                    onPress: () => setFotos((fs) => [fs[i], ...fs.filter((_, j) => j !== i)]),
                  },
                ])
              }>
              <Image
                source={'ruta' in f ? urlFoto(f.ruta) : f.local.uri}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
              />
              {i === 0 && <Text style={styles.portada}>Portada</Text>}
              <Pressable
                style={styles.quitar}
                hitSlop={8}
                onPress={() => setFotos((fs) => fs.filter((_, j) => j !== i))}>
                <Icono nombre="cerrar" tamano={16} color="#FFFFFF" />
              </Pressable>
            </Pressable>
          ))}
          {fotos.length < MAX_FOTOS && (
            <Pressable style={[styles.foto, styles.agregar]} onPress={agregarFotos}>
              <Icono nombre="agregar" tamano={32} color={colors.verde} />
            </Pressable>
          )}
        </View>
      </Tarjeta>

      <Campo etiqueta="Título" value={titulo} onChangeText={setTitulo} maxLength={80} autoCapitalize="words" />
      <Campo
        etiqueta="Descripción"
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        maxLength={2000}
        autoCapitalize="sentences"
        placeholder="Tamaño, maceta, cuidados, estado de la planta…"
      />
      <View style={styles.fila}>
        <View style={styles.flex}>
          <Campo
            etiqueta="Precio (S/)"
            value={precio}
            onChangeText={(t) => setPrecio(t.replace(/[^0-9.,]/g, ''))}
            keyboardType="decimal-pad"
            placeholder="0.00"
            autoCorrect={false}
            spellCheck={false}
          />
        </View>
        <View style={[styles.flex, styles.campoStock]}>
          <Text style={styles.etiqueta}>Stock</Text>
          <View style={styles.contador}>
            <Pressable
              style={[styles.paso, !(stockNum > 0) && styles.pasoInactivo]}
              disabled={!(stockNum > 0)}
              onPress={() => setStock(String(stockNum - 1))}
              hitSlop={6}>
              <Icono nombre="quitar" tamano={20} color={colors.verde} />
            </Pressable>
            <TextInput
              style={styles.inputStock}
              value={stock}
              onChangeText={(t) => setStock(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              autoCorrect={false}
              spellCheck={false}
            />
            <Pressable style={styles.paso} onPress={() => setStock(String((Number(stock) || 0) + 1))} hitSlop={6}>
              <Icono nombre="agregar" tamano={20} color={colors.verde} />
            </Pressable>
          </View>
          {stock === '1' && <Text style={styles.ayuda}>Con 1 es un drop relámpago.</Text>}
        </View>
      </View>

      <View style={styles.campo}>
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

      <View style={styles.campo}>
        <Text style={styles.etiqueta}>Categoría</Text>
        <View style={styles.chips}>
          {CATEGORIAS.map((c) => (
            <Chip key={c} texto={c} activo={categoria === c} onPress={() => setCategoria(categoria === c ? null : c)} />
          ))}
        </View>
      </View>

      <Tarjeta titulo="¿Cuándo sale?">
        {oculto ? (
          <Text style={styles.ayuda}>Se guarda como borrador.</Text>
        ) : (
          <>
            <View style={styles.chips}>
              {OPCIONES_CUANDO.map((o) => (
                <Chip key={o.valor} texto={o.texto} activo={cuando === o.valor} onPress={() => setCuando(o.valor)} />
              ))}
            </View>
            <Text style={styles.ayuda}>
              {cuando === 'ahora'
                ? 'Visible en el feed cuando tu tienda esté aprobada.'
                : cuando === 'drop'
                  ? `Sale solo el ${textoFechaDrop(publicaEn)}. Tus seguidores lo ven como próximo drop y les avisamos 10 minutos antes.`
                  : 'Se guarda como borrador; nadie más lo ve.'}
            </Text>
            {cuando === 'drop' && <SelectorFecha valor={publicaEn} onCambio={setPublicaEn} />}
          </>
        )}
      </Tarjeta>
      {cuando !== 'borrador' && fotos.length === 0 && (
        <Text style={styles.ayuda}>Agrega al menos una foto para publicar.</Text>
      )}
      {cuando === 'drop' && stockNum < 1 && <Text style={styles.ayuda}>Un drop necesita al menos 1 en stock.</Text>}

      <Boton
        texto="Guardar"
        icono="guardar"
        onPress={guardar}
        deshabilitado={!valido || !tienda}
        cargando={guardando}
      />
      {!esNuevo && !oculto && (
        <Boton
          texto="Duplicar (sin fotos)"
          icono="copiar"
          variante="secundario"
          onPress={() => router.push({ pathname: '/vendedor/productos/[id]', params: { id: 'nuevo', clonar: id } })}
        />
      )}
      {!esNuevo && <Boton texto="Archivar producto" icono="archivar" variante="peligro" onPress={archivar} />}
    </PantallaFormulario>
  );
}

const styles = StyleSheet.create({
  centro: { flex: 1, backgroundColor: colors.fondo },
  flex: { flex: 1 },
  galeria: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  foto: { width: 84, height: 84, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.superficieAlta },
  portada: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(15,61,46,0.8)',
    color: colors.crema,
    fontSize: 11,
    fontWeight: '800',
    textAlign: 'center',
    paddingVertical: 2,
  },
  quitar: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  agregar: {
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campo: { gap: 6 },
  aviso: {
    fontSize: 13,
    color: colors.textoTinteVerde,
    backgroundColor: colors.tinteVerde,
    borderRadius: 10,
    padding: 10,
  },
  etiqueta: { fontSize: 14, fontWeight: '700', color: colors.texto },
  ayuda: { fontSize: 12, color: colors.textoSuave },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fila: { flexDirection: 'row', gap: 12 },
  campoStock: { gap: 6 },
  contador: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  paso: {
    width: 40,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.verde,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pasoInactivo: { opacity: 0.3 },
  inputStock: {
    flex: 1,
    minWidth: 0,
    height: 44,
    backgroundColor: colors.superficie,
    borderWidth: 1.5,
    borderColor: colors.borde,
    borderRadius: 12,
    fontSize: 16,
    textAlign: 'center',
    color: colors.texto,
  },
  avisoOculto: {
    fontSize: 13,
    color: colors.textoTinteRojo,
    backgroundColor: colors.tinteRojo,
    borderRadius: 10,
    padding: 10,
  },
});
