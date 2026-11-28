// Configuració pública (la clau "publishable" és segura al navegador:
// les escriptures només es poden fer amb el PIN, a través de funcions del servidor).
export const SUPABASE_URL = 'https://gtelohgyzdtiktaqqhrw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_qPx638XZ2SGJdCTJ1a7meA_ForMJMv3';

// Entorn: la web de proves (repositori marcador-balmes-proves) fa servir l'equip "proves",
// amb dades separades de les reals. La de producció (piabalmes.com) fa servir "balmes".
export const ENV = /-proves(\/|$)/.test(location.pathname) || ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'proves' : 'produccio';

// Equip per defecte. Per a altres equips de l'escola: ?equip=<slug>
export const DEFAULT_TEAM = ENV === 'proves' ? 'proves' : 'balmes';

export const SCHOOL = {
  name: 'Escola Pia Balmes',
  short: 'Balmes',
  logo: 'https://balmes.escolapia.cat/wp-content/uploads/logo-caixa-EP-Balmes-1.png',
  emblem: 'https://balmes.escolapia.cat/wp-content/uploads/cropped-fav-270x270.png',
};

// Clau de GIPHY (per buscar GIFs des de l'administrador). És una clau pública de navegador.
export const GIPHY_KEY = 'EHUCqId1gVltDvLyFkDo7ANJMPC8CabB';
