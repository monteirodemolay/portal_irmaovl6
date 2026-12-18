// Padrão visual do Portal do Irmão (Etapa 2, aprovado em 18/12/2026),
// reaproveitado no VL6 Business. Celular primeiro: grades com
// minmax(0,1fr), filhos com min-width:0, botões com 44 px de altura.
export {
  abaAcao,
  abaAtiva,
  card,
  faixaAbas,
  linkAcao,
  linkAtivo,
  linkPrimario,
  selo,
  texto,
  titulo,
  vazio,
} from '@/app/admin/novo/teste-irmao/etapa2-ui';

export const campo =
  'min-h-11 w-full min-w-0 rounded-2xl border border-[#d8cfb6] bg-white px-3 py-2 text-[16px] text-[#0b1f3a] outline-none focus:border-[#b58a2a] focus:ring-2 focus:ring-[#f3d98b]';
export const rotulo = 'grid min-w-0 gap-1 text-sm font-bold text-[#0b1f3a]';
export const ajuda = 'text-xs font-normal leading-snug text-[#5b6472]';
export const botaoPrimario =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white hover:bg-[#12294d] disabled:opacity-60';
export const botaoSecundario =
  'inline-flex min-h-11 items-center justify-center rounded-full border border-[#d8c98f] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df] disabled:opacity-60';
export const botaoOuro =
  'inline-flex min-h-11 items-center justify-center rounded-full bg-[#c9a44c] px-5 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#d8b65f]';
export const etiqueta =
  'inline-flex items-center rounded-full bg-[#f3e6c0] px-2.5 py-0.5 text-xs font-extrabold text-[#5a4614]';
export const etiquetaAzul =
  'inline-flex items-center rounded-full bg-[#dbe6f5] px-2.5 py-0.5 text-xs font-extrabold text-[#1d3a66]';
export const subtitulo = 'font-display text-xl font-bold text-[#0b1f3a]';
export const grade2 = 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2';
