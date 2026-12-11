import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const CLAVE = 'mio10.carrito.v1';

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

/** Carrito guardado en el teléfono, también sin cuenta; se pide sesión al hacer el pedido. */
export function CarritoProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ItemCarrito[]>([]);
  const [cargado, setCargado] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CLAVE)
      .then((json) => {
        if (json) setItems(JSON.parse(json));
      })
      .catch(console.warn)
      .finally(() => setCargado(true));
  }, []);

  useEffect(() => {
    if (cargado) AsyncStorage.setItem(CLAVE, JSON.stringify(items)).catch(console.warn);
  }, [items, cargado]);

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
