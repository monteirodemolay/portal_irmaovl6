import Link from '@/components/link';

// Etapa 2 do Portal do Irmão, aprovada por Luís em 18/12/2026:
// Comunidade, perfil do outro Irmão, Negócios, Galeria de Honra e Conta e
// privacidade no padrão do Site Novo. Celular primeiro, grades com
// minmax(0,1fr) e filhos com min-width:0, sem quebra à direita.

export const card =
  'min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
export const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
export const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
export const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';
export const vazio = 'mt-2 rounded-2xl bg-[#f7f1df] p-4 text-[15px] leading-relaxed text-[#43536b]';
export const linkAcao =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';
/** Mesmo botão de linkAcao, para fundo azul-marinho (texto dourado claro). */
export const linkAcaoClaro =
  'inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#f3d98b] hover:bg-white/10';
export const linkPrimario =
  'inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-white hover:bg-[#12294d]';
// Botão ou aba ativa: azul-marinho com texto branco bem visível, correção
// aprovada por Luís em 18/12/2026 para todas as telas da Etapa 2.
export const linkAtivo =
  'inline-flex min-h-10 items-center rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-white';
// Abas das Etapas 2 a 6: faixa compacta rolável na horizontal, para não
// empurrar o conteúdo no celular. Ativa em azul-marinho com texto branco.
export const abaAcao =
  'inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full border border-[#d8c98f] px-3 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]';
export const abaAtiva =
  'inline-flex min-h-9 shrink-0 items-center whitespace-nowrap rounded-full bg-[#0b1f3a] px-3 text-sm font-extrabold text-white';
export const faixaAbas =
  'flex min-w-0 flex-nowrap gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';

const ABAS = [
  { href: '/admin/novo/teste-irmao/comunidade', rotulo: 'Comunidade' },
  { href: '/business', rotulo: 'VL6 Business' },
  { href: '/admin/novo/teste-irmao/galeria-de-honra', rotulo: 'Galeria de Honra' },
  { href: '/admin/novo/teste-irmao/legado', rotulo: 'Legado da Loja' },
  { href: '/admin/novo/teste-irmao/conta', rotulo: 'Conta e privacidade' },
] as const;

export function AbasEtapa2({ ativa }: { ativa: string }) {
  return (
    <nav aria-label="Pessoas e vínculos" className={faixaAbas}>
      {ABAS.map((aba) => (
        <Link
          key={aba.href}
          href={aba.href}
          aria-current={aba.href === ativa ? 'page' : undefined}
          className={aba.href === ativa ? abaAtiva : abaAcao}
        >
          {aba.rotulo}
        </Link>
      ))}
      <Link href="/admin/novo/teste-irmao" className={abaAcao}>
        Boas-vindas
      </Link>
    </nav>
  );
}

export async function safe<T>(load: () => Promise<T>): Promise<T | null> {
  try {
    return await load();
  } catch {
    return null;
  }
}

/**
 * Data civil (nascimento, Iniciação, Elevação, Exaltação, honraria): o dia
 * gravado vale como dia do calendário, sem fuso. Cadastros antigos guardam
 * meia-noite UTC; formatar no fuso de Brasília mostraria o dia anterior.
 */
export function formatarDataCivil(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export function formatarData(data: Date | null | undefined): string | null {
  if (!data) return null;
  const d = data instanceof Date ? data : new Date(data);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}
