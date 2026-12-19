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
  '/agenda': 'Agenda',
  '/eventos': 'Eventos',
  '/biblioteca': 'Biblioteca',
  '/galeria': 'Galeria',
  '/irmaos': 'Irmãos',
  '/palavra-do-veneravel': 'Palavra do Venerável',
  '/login': 'Entrar',
  '/admin/novo': 'Gestão VL6 (entrada)',
  '/gestao': 'Gestão vigente',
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
  const base = `/${partes[0] ?? ''}`;
  if (FIXOS[base] && partes[1]) {
    return partes[1] === ':id' ? `${FIXOS[base]} · uma ficha` : `${FIXOS[base]} · ${humanizar(partes[1])}`;
  }
  return humanizar(partes.join(' · ') || caminho);
}

export const DIAS_DA_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
