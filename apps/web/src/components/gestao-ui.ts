// Classes do padrão institucional do Site Novo (creme, azul-marinho e
// dourado; Cormorant Garamond nos títulos e Manrope no texto), usadas por
// todas as telas da Gestão VL6.
export const gestaoUi = {
  cartao:
    'min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.06)] sm:p-6',
  rotulo: 'text-xs font-extrabold uppercase tracking-[0.18em] text-[#8a6d12]',
  titulo: 'font-display text-[28px] font-bold leading-tight text-[#0b1f3a] sm:text-4xl',
  subtitulo: 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]',
  texto: 'text-[15px] leading-relaxed text-[#43536b]',
  link: 'min-w-0 rounded-2xl border border-[#e7dfca] bg-white p-4 transition-colors hover:border-[#c9a24a] hover:bg-[#fbf7ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]',
  linkTitulo: 'block text-base font-extrabold text-[#0b1f3a] [overflow-wrap:anywhere]',
  linkTexto: 'mt-1 block text-sm leading-relaxed text-[#43536b]',
  primario:
    'inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#0b1f3a] px-5 text-[15px] font-extrabold text-white hover:bg-[#12294d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]',
  secundario:
    'inline-flex min-h-12 items-center justify-center rounded-2xl border border-[#e7dfca] bg-white px-5 text-[15px] font-extrabold text-[#0b1f3a] hover:border-[#c9a24a] hover:bg-[#fbf7ec] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]',
  campo:
    'min-h-12 w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-4 text-base text-[#0b1f3a] placeholder:text-[#6b7487] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]',
} as const;

export function normalizarBusca(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}
