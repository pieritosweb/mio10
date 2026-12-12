import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from './auth';

// Un carrito por cuenta en este teléfono, más uno de invitado (sin sesión).
const CLAVE_INVITADO = 'mio10.carrito.v1';
const claveDe = (uid: string | undefined) => (uid ? `${CLAVE_INVITADO}.${uid}` : CLAVE_INVITADO);

/** Lo necesario para mostrar el carrito sin conexión; precio y stock se refrescan al abrirlo. */
export type ItemCarrito = {
  producto: string;
  tienda: string;
  tiendaNombre: string;
  titulo: string;
  precio: number;
  foto?: string;
  stock: number;
  cantidad: number;
};

type Carrito = {
  items: ItemCarrito[];
  /** Unidades en total, para la burbuja. */
  unidades: number;
  agregar: (item: ItemCarrito) => void;
  cambiarCantidad: (producto: string, cantidad: number) => void;
  quitar: (producto: string) => void;
  /** Reemplaza datos con los actuales de la base (precio, stock, título). */
  actualizar: (cambios: Pick<ItemCarrito, 'producto' | 'precio' | 'stock' | 'titulo'>[]) => void;
  vaciarTienda: (tienda: string) => void;
};

const Contexto = createContext<Carrito | null>(null);

function leer(json: string | null): ItemCarrito[] {
  try {
    return json ? JSON.parse(json) : [];
  } catch {
    return [];
  }
}

/** Suma el carrito de invitado al de la cuenta (mismas plantas: suma unidades hasta el stock). */
function fusionar(cuenta: ItemCarrito[], invitado: ItemCarrito[]) {
  const lista = [...cuenta];
  for (const nuevo of invitado) {
    const i = lista.findIndex((x) => x.producto === nuevo.producto);
    if (i < 0) lista.push(nuevo);
    else lista[i] = { ...nuevo, cantidad: Math.min(lista[i].cantidad + nuevo.cantidad, nuevo.stock) };
  }
  return lista;
}

/**
 * Carrito guardado en el teléfono, también sin cuenta; se pide sesión al hacer el pedido.
 * Al iniciar sesión, lo del invitado pasa a la cuenta. Al cerrarla, el carrito de la cuenta
 * queda guardado para su próxima visita y el teléfono vuelve a uno vacío.
 */
export function CarritoProvider({ children }: { children: ReactNode }) {
  const uid = useAuth().session?.user.id;
  const clave = claveDe(uid);
  // "clave": de qué carrito son los items cargados (null mientras carga el primero).
  const [estado, setEstado] = useState<{ clave: string | null; items: ItemCarrito[] }>({ clave: null, items: [] });
  // Mientras carga el carrito de otra cuenta, no se muestra el anterior.
  const items = estado.clave === clave ? estado.items : [];

  useEffect(() => {
    let vigente = true;
    (async () => {
      let cargados = leer(await AsyncStorage.getItem(clave));
      if (clave !== CLAVE_INVITADO) {
        const invitado = leer(await AsyncStorage.getItem(CLAVE_INVITADO));
        if (invitado.length > 0 && vigente) {
          cargados = fusionar(cargados, invitado);
          await AsyncStorage.setItem(clave, JSON.stringify(cargados));
          await AsyncStorage.removeItem(CLAVE_INVITADO);
        }
      }
      if (vigente) setEstado({ clave, items: cargados });
    })().catch(console.warn);
    return () => {
      vigente = false;
    };
  }, [clave]);

  useEffect(() => {
    if (estado.clave) AsyncStorage.setItem(estado.clave, JSON.stringify(estado.items)).catch(console.warn);
  }, [estado]);

  // Los cambios solo se aplican al carrito ya cargado de la sesión actual.
  const setItems = (cambio: (lista: ItemCarrito[]) => ItemCarrito[]) =>
    setEstado((e) => (e.clave === clave ? { ...e, items: cambio(e.items) } : e));

  const valor: Carrito = {
    items,
    unidades: items.reduce((n, i) => n + i.cantidad, 0),
    agregar: (nuevo) =>
      setItems((lista) => {
        const actual = lista.find((i) => i.producto === nuevo.producto);
        if (!actual) return [...lista, { ...nuevo, cantidad: Math.min(nuevo.cantidad, nuevo.stock) }];
        return lista.map((i) =>
          i.producto === nuevo.producto
            ? { ...nuevo, cantidad: Math.min(i.cantidad + nuevo.cantidad, nuevo.stock) }
            : i,
        );
      }),
    cambiarCantidad: (producto, cantidad) =>
      setItems((lista) =>
        lista.map((i) => (i.producto === producto ? { ...i, cantidad: Math.max(1, Math.min(cantidad, i.stock)) } : i)),
      ),
    quitar: (producto) => setItems((lista) => lista.filter((i) => i.producto !== producto)),
    actualizar: (cambios) =>
      setItems((lista) =>
        lista.map((i) => {
          const c = cambios.find((x) => x.producto === i.producto);
          return c ? { ...i, ...c, cantidad: Math.max(1, Math.min(i.cantidad, c.stock || 1)) } : i;
        }),
      ),
    vaciarTienda: (tienda) => setItems((lista) => lista.filter((i) => i.tienda !== tienda)),
  };

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useCarrito() {
  const c = useContext(Contexto);
  if (!c) throw new Error('useCarrito fuera de CarritoProvider');
  return c;
}
