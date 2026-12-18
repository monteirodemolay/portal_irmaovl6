import Link from 'next/link';
import type { ReactNode } from 'react';
import { ancora, type BlocoTexto } from '../lib/site-content';
import type { MateriaResumo } from '../lib/wix-site-api';

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <div className={light ? 'eyebrow light' : 'eyebrow'}>{children}</div>;
}

export function H2({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <h2 className="h2" style={light ? { color: '#fff' } : undefined}>
      {children}
    </h2>
  );
}

/** Cabeçalho das páginas internas: caminho, etiqueta, título e resumo. */
export function PageHero({
  crumb,
  etiqueta,
  titulo,
  resumo,
  children,
}: {
  crumb: string;
  etiqueta: string;
  titulo: string;
  resumo?: string;
  children?: ReactNode;
}) {
  return (
    <section className="phero">
      <div className="phero-in">
        <div className="crumb">
          <Link href="/inicio">Início</Link> › <span>{crumb}</span>
        </div>
        {etiqueta ? <span className="eyebrow rise">{etiqueta}</span> : null}
        <h1 className="h1 rise d1" style={{ maxWidth: 900 }}>
          {titulo}
        </h1>
        <div className="bar-gold grow" />
        {resumo ? <p className="lead rise d2">{resumo}</p> : null}
        {children}
      </div>
    </section>
  );
}

const DATA_FMT = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function dataCurta(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : DATA_FMT.format(d);
}

export function hrefMateria(item: Pick<MateriaResumo, 'slug' | 'editoria'>): string {
  const base =
    item.editoria === 'Palavra do Venerável' ? '/inicio/palavra-do-veneravel' : '/inicio/noticias';
  return `${base}/${encodeURIComponent(item.slug)}`;
}

export function NewsCard({ item }: { item: MateriaResumo }) {
  return (
    <Link href={hrefMateria(item)} className="card lift">
      <div className="pic">
        {item.capaUrl ? (
          <img src={item.capaUrl} alt={item.capaAlt} loading="lazy" />
        ) : (
          <img className="logo" src="/inicio/brasao-loja-grande.webp" alt="" loading="lazy" />
        )}
      </div>
      <span className="meta">
        {item.editoria} · {dataCurta(item.dataPublicacao)}
      </span>
      <h3>{item.titulo}</h3>
    </Link>
  );
}

/** Texto institucional em blocos: títulos com âncora, citações e listas. */
export function Blocos({ blocos }: { blocos: BlocoTexto[] }) {
  const out: ReactNode[] = [];
  let lista: string[] = [];
  const fecharLista = (key: string) => {
    if (!lista.length) return;
    out.push(
      <ul key={key} className="diamonds">
        {lista.map((texto, i) => (
          <li key={i}>{texto.replace(/[;.]$/, '')}</li>
        ))}
      </ul>,
    );
    lista = [];
  };
  blocos.forEach((bloco, i) => {
    if (bloco.tipo === 'item') {
      lista.push(bloco.texto);
      return;
    }
    fecharLista(`l${i}`);
    if (bloco.tipo === 'titulo') {
      out.push(
        <h2 key={i} id={ancora(bloco.texto)}>
          {bloco.texto}
        </h2>,
      );
    } else if (bloco.tipo === 'citacao') {
      out.push(
        <p key={i} className="cite">
          {bloco.texto}
        </p>,
      );
    } else {
      out.push(<p key={i}>{bloco.texto}</p>);
    }
  });
  fecharLista('lend');
  return <>{out}</>;
}

export function Sumario({
  blocos,
  titulo = 'Nesta página',
}: {
  blocos: BlocoTexto[];
  titulo?: string;
}) {
  const titulos = blocos.filter((b) => b.tipo === 'titulo');
  if (!titulos.length) return null;
  return (
    <nav className="toc" aria-label={titulo}>
      <Eyebrow>{titulo}</Eyebrow>
      <div style={{ height: 10 }} />
      {titulos.map((b) => (
        <a key={b.texto} href={`#${ancora(b.texto)}`}>
          {b.texto}
        </a>
      ))}
    </nav>
  );
}

export function EntidadeCard({
  entidade,
  completo = false,
}: {
  entidade: {
    nome: string;
    tipo: string;
    descricao: string;
    logoUrl: string;
    instagram: string;
    link: string;
  };
  completo?: boolean;
}) {
  const usuario = entidade.instagram.match(/instagram\.com\/([\w.]+)/)?.[1];
  return (
    <div className="tile" style={{ alignItems: 'flex-start', gap: 12 }}>
      <div
        style={{
          width: 84,
          height: 84,
          borderRadius: 16,
          background: 'var(--sand)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
        }}
      >
        <img
          src={entidade.logoUrl || '/inicio/brasao-loja-grande.webp'}
          alt=""
          style={{
            width: '80%',
            height: '80%',
            objectFit: 'contain',
            opacity: entidade.logoUrl ? 1 : 0.5,
          }}
        />
      </div>
      {entidade.tipo ? <Eyebrow>{entidade.tipo}</Eyebrow> : null}
      <b>{entidade.nome}</b>
      {completo && entidade.descricao ? <span>{entidade.descricao}</span> : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
        {usuario ? (
          <a
            href={entidade.instagram}
            rel="noopener"
            target="_blank"
            className="more"
            style={{ fontSize: 14 }}
          >
            @{usuario} →
          </a>
        ) : null}
        {entidade.link ? (
          <a
            href={entidade.link}
            rel="noopener"
            target="_blank"
            className="more"
            style={{ fontSize: 14 }}
          >
            Saiba mais →
          </a>
        ) : null}
      </div>
    </div>
  );
}
