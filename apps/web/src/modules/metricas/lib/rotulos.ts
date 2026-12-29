import { findAdminToolForPath } from '@/modules/admin/lib/admin-workspace';

function humanizar(slug: string): string {
  const texto = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const FIXOS: Record<string, string> = {
  '/': 'Página inicial',
  '/inicio': 'Página inicial do Site',
  '/dashboard': 'Início do Portal do Irmão',
  '/noticias': 'Notícias',
  '/acervo': 'Acervo',
  '/agenda': 'Meus compromissos',
  '/eventos': 'Eventos',
  '/biblioteca': 'Biblioteca',
  '/galeria': 'Galeria',
  '/irmaos': 'Irmãos',
  '/palavra-do-veneravel': 'Palavra do Venerável',
  '/login': 'Entrar',
  '/admin/novo': 'Gestão VL6 (entrada)',
  '/gestao': 'Gestão vigente',
  // Site único (20/12/2026): páginas públicas sem /inicio e Portal em /portal.
  '/gestoes': 'Gestões',
  '/historia': 'História',
  '/linha-do-tempo': 'Linha do Tempo',
  '/ex-veneraveis': 'Ex-Veneráveis',
  '/publicacoes': 'Produções dos Irmãos',
  '/a-maconaria': 'A Maçonaria',
  '/paramaconicas': 'Paramaçônicas',
  '/contato': 'Contato',
  '/portal': 'Início do Portal',
  '/portal/agenda': 'Agenda e presença',
  '/portal/avisos': 'Avisos',
  '/portal/palavra-e-noticias': 'Palavra e Notícias',
  '/portal/comunidade': 'Comunidade',
  '/portal/galeria-de-honra': 'Galeria de Honra',
  '/portal/legado': 'Legado da Loja',
  '/portal/biblioteca': 'Biblioteca',
  '/portal/conhecimento': 'Conhecimento',
  '/portal/memoria': 'Memória da Loja',
  '/portal/contribuir': 'Contribuir',
  '/portal/publicacoes': 'Publicações',
  '/portal/meu-perfil': 'Meu perfil',
  '/portal/cartas': 'Cartas',
  '/portal/conta': 'Conta e privacidade',
  '/business': 'VL6 Business',
};

/** Nome da tela, em português, a partir do endereço guardado. */
export function rotuloDoCaminho(caminho: string): string {
  if (FIXOS[caminho]) return FIXOS[caminho];
  if (caminho.startsWith('/admin')) {
    const tela = findAdminToolForPath(caminho.replace(/:id/g, 'x'));
    if (tela) return `Gestão · ${tela.label}`;
    return `Gestão · ${caminho.replace('/admin/', '')}`;
  }
  const partes = caminho.split('/').filter(Boolean);
  // A parte mais longa já conhecida dá o nome; o resto vira "uma ficha" ou o trecho.
  for (let n = partes.length - 1; n >= 1; n--) {
    const base = `/${partes.slice(0, n).join('/')}`;
    if (FIXOS[base]) {
      const resto = partes.slice(n);
      return `${FIXOS[base]} · ${resto.map((p) => (p === ':id' ? 'uma ficha' : humanizar(p))).join(' · ')}`;
    }
  }
  return humanizar(partes.join(' · ') || caminho);
}

export const DIAS_DA_SEMANA = [
  'Domingo',
  'Segunda',
  'Terça',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sábado',
];
