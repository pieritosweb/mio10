import { useEffect, useState } from 'react';

import { useAuth } from '@/lib/auth';
import { soyAdmin } from '@/lib/verificacion';

/** Si la cuenta con sesión es admin (la seguridad real está en la base). */
export function useEsAdmin() {
  const { session } = useAuth();
  const uid = session?.user.id;
  const [resultado, setResultado] = useState<{ uid: string; admin: boolean } | null>(null);

  useEffect(() => {
    if (!uid) return;
    let vigente = true;
    soyAdmin(uid)
      .then((admin) => vigente && setResultado({ uid, admin }))
      .catch(console.warn);
    return () => {
      vigente = false;
    };
  }, [uid]);

  return !!uid && resultado?.uid === uid && resultado.admin;
}
