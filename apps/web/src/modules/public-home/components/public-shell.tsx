import Link from 'next/link';
import type { ReactNode } from 'react';
import { CONTATO } from '../lib/institutional-content';
import { PublicMenu } from './public-menu';

/**
 * Casca pública no modelo do Claude (16/12/2026): faixa azul de aviso,
 * topo creme com brasão original, menu de 9 itens e botão Portal do
 * Irmão, e rodapé azul escuro em 4 colunas. Brasões e selo são os
 * arquivos já existentes em public/inicio, sem redesenho. O Wix atual
 * continua no ar como reserva; domínio e Portal principal intocados.
 *
 * `tenantNome`, `brasaoUrl`, `gestaoNome` e `bleed` seguem aceitos para
 * as páginas que já usavam a casca; o miolo agora é sempre o contêiner
 * de 1240px do modelo, com as seções cuidando do próprio ritmo.
 */
export function PublicShell({ children }: {
  tenantNome?: string;
  brasaoUrl?: string | null;
  gestaoNome?: string | null;
  bleed?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="vl6pub">
      {new Date() < new Date('2027-01-24T00:00:00-03:00') && (
        <div className="vl6-faixa">
          <span className="vl6-pulse" aria-hidden="true" />
          <span>
            Estamos em <strong style={{ color: '#e3c57a' }}>recesso</strong>. As atividades
            retornam em janeiro de 2027.
          </span>
        </div>
      )}
      <header className="vl6-header">
        <div className="vl6-header-in">
          <Link href="/inicio" aria-label="Verdadeira Luz nº 06, início" className="vl6-marca">
            <img src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png" alt="" width={46} height={46} />
            <span>
              <span className="vl6-marca-nome">Verdadeira Luz nº 06</span>
              <span className="vl6-marca-sub">Loja Maçônica · Rio Verde</span>
            </span>
          </Link>
          <PublicMenu />
          <Link href="/login" className="vl6-portal-btn vl6-hideM">
            Portal do Irmão
          </Link>
        </div>
      </header>
      <main>{children}</main>
      <PublicFooter />
    </div>
  );
}

function PublicFooter() {
  const ano = new Date().getFullYear();
  return (
    <footer className="vl6-footer">
      <div className="vl6-wrap vl6-foot">
        <div className="vl6-foot-col">
          <div className="flex items-center gap-2.5">
            <img src="https://static.wixstatic.com/media/fda302_15544acbec2b47c19f56ef7d91d738db~mv2.png/v1/fill/w_760,h_760,al_c,q_90,enc_avif,quality_auto/fda302_15544acbec2b47c19f56ef7d91d738db~mv2.png" alt="Gestão 2026/2027" width={52} height={52} style={{ width: 52, height: 'auto' }} />
            <img src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png" alt="Brasão da Loja" width={76} height={76} style={{ width: 76, height: 'auto' }} />
            <img src="https://static.wixstatic.com/media/fda302_005c542648a7432e8130d79028e8fa9a~mv2.png/v1/crop/x_151,y_0,w_294,h_300/fill/w_294,h_300,al_c,q_90,enc_avif,quality_auto/fda302_005c542648a7432e8130d79028e8fa9a~mv2.png" alt="Brasão da Grande Loja Maçônica do Estado de Goiás" width={52} height={52} style={{ width: 52, height: 'auto' }} />
          </div>
          <span>
            Loja Maçônica Verdadeira Luz nº 06, jurisdicionada à Grande Loja Maçônica do Estado de
            Goiás.
          </span>
        </div>
        <nav className="vl6-foot-col" aria-label="A Loja">
          <h3>A LOJA</h3>
          <Link href="/inicio/gestao">Gestão 2026/2027</Link>
          <Link href="/inicio/gestoes">Gestões anteriores</Link>
          <Link href="/inicio/historia">História</Link>
          <Link href="/inicio/ex-veneraveis">Ex-Veneráveis</Link>
          <Link href="/inicio/linha-do-tempo">Linha do Tempo</Link>
          <Link href="/inicio/a-maconaria">A Maçonaria</Link>
          <Link href="/inicio/paramaconicas">Entidades paramaçônicas</Link>
        </nav>
        <nav className="vl6-foot-col" aria-label="Acompanhe">
          <h3>ACOMPANHE</h3>
          <Link href="/inicio/noticias">Notícias</Link>
          <Link href="/inicio/palavra-do-veneravel">Palavra do Venerável</Link>
          <a href={CONTATO.instagram} target="_blank" rel="noreferrer">Instagram @lojavl6</a>
          <a href={CONTATO.facebook} target="_blank" rel="noreferrer">Facebook</a>
          <a href={CONTATO.youtube} target="_blank" rel="noreferrer">YouTube</a>
        </nav>
        <div className="vl6-foot-col">
          <h3>CONTATO</h3>
          <span>
            Rua Raul Seabra, 71, Centro
            <br />
            Rio Verde, GO · 75.901-300
          </span>
          <a href={CONTATO.whatsappHref} target="_blank" rel="noreferrer">{CONTATO.telefone}</a>
          <a href={`mailto:${CONTATO.email}`}>{CONTATO.email}</a>
          <Link href="/inicio/contato" style={{ color: '#e3c57a', fontWeight: 700 }}>
            Fale conosco →
          </Link>
        </div>
      </div>
      <div style={{ borderTop: '1px solid rgba(255,255,255,.12)' }}>
        <div className="vl6-wrap flex flex-wrap justify-between gap-3 py-5 text-[12.5px]">
          <span>© {ano} Loja Maçônica Verdadeira Luz nº 06 · CNPJ {CONTATO.cnpj}</span>
          <span>
            <Link href="/inicio/contato">Fale conosco</Link>
            {' · '}
            <Link href="/login">Portal do Irmão</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

/** Cabeçalho padrão de página interna do modelo. */
export function PublicPageHeader({
  crumb,
  eyebrow,
  titulo,
  resumo,
}: {
  crumb: string;
  eyebrow: string;
  titulo: string;
  resumo?: string;
}) {
  return (
    <section className="vl6-head">
      <div className="vl6-wrap">
        <p className="vl6-crumb">
          <Link href="/inicio">Início</Link> › {crumb}
        </p>
        <p className="vl6-eyebrow">{eyebrow}</p>
        <h1 className="vl6-h1">{titulo}</h1>
        <div className="vl6-filete" aria-hidden="true" />
        {resumo && (
          <p className="vl6-lead" style={{ maxWidth: 720, marginTop: 22 }}>
            {resumo}
          </p>
        )}
      </div>
    </section>
  );
}

/** Cabeçalho de seção da home: eyebrow, título e link à direita. */
export function PublicSectionHead({
  eyebrow,
  titulo,
  href,
  hrefLabel,
}: {
  eyebrow: string;
  titulo: string;
  href?: string;
  hrefLabel?: string;
}) {
  return (
    <div className="vl6-sec-head">
      <div>
        <p className="vl6-eyebrow">{eyebrow}</p>
        <h2 className="vl6-h2">{titulo}</h2>
      </div>
      {href && hrefLabel && <Link href={href}>{hrefLabel} →</Link>}
    </div>
  );
}

/** Título de seção, mantido para compatibilidade das páginas públicas. */
export function PublicSectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="vl6-h2">{children}</h2>;
}

/** Título de página interna, mantido para compatibilidade. */
export function PublicPageTitle({ children }: { children: ReactNode }) {
  return <h1 className="vl6-h1">{children}</h1>;
}

export function formatPublicDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

/** "há 11 horas", "há 3 dias": tempo relativo como no blog do Wix. */
export function formatPublicRelative(iso: string | null, now = new Date()): string {
  if (!iso) return '';
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
  const abs = Math.abs(diffSeconds);
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60) || -1, 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSeconds / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSeconds / (86400 * 30)), 'month');
  return formatPublicDate(iso);
}
