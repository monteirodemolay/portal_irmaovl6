'use client';

import Link from '@/components/link';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { PublicBiographyView } from '../lib/public-biography-view';
import { CONTATO } from '../lib/institutional-content';
import { PublicShare } from './public-share';

const BRASAO =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

/** Frase de contexto do título, aprovada por Luís no mock-up (20/12/2026). */
const MESTRE_INSTALADO_EXPLICACAO =
  'Título vitalício do Irmão que foi eleito e empossado Venerável Mestre de uma Loja, numa cerimônia própria chamada Instalação.';

interface BioContextValue {
  bios: PublicBiographyView[];
  open: (slug: string, opener?: HTMLElement | null) => void;
}

const BioContext = createContext<BioContextValue | null>(null);

function basePath(): string {
  return window.location.pathname.startsWith('/inicio')
    ? '/inicio/ex-veneraveis'
    : '/ex-veneraveis';
}

function slugFromPath(pathname: string): string | null {
  const match = pathname.match(/\/ex-veneraveis\/([a-z0-9-]+)\/?$/);
  return match?.[1] ?? null;
}

/**
 * Pop-up da biografia do Ex-Venerável, o mesmo na Galeria e em Gestões.
 * Na Galeria (`syncUrl`), abrir muda o endereço para /ex-veneraveis/<nome>
 * e fechar volta para a Galeria; em Gestões o endereço não muda.
 */
export function ExVeneravelBioProvider({
  bios,
  initialSlug = null,
  syncUrl = false,
  children,
}: {
  bios: PublicBiographyView[];
  initialSlug?: string | null;
  syncUrl?: boolean;
  children: ReactNode;
}) {
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const opener = useRef<HTMLElement | null>(null);
  const pushed = useRef(false);

  const open = useCallback(
    (next: string, from?: HTMLElement | null) => {
      opener.current = from ?? null;
      setSlug(next);
      if (syncUrl) {
        window.history.pushState(null, '', `${basePath()}/${next}`);
        pushed.current = true;
      }
    },
    [syncUrl],
  );

  const close = useCallback(() => {
    setSlug(null);
    if (syncUrl) {
      if (pushed.current) {
        pushed.current = false;
        window.history.back();
      } else if (slugFromPath(window.location.pathname)) {
        window.history.replaceState(null, '', basePath());
      }
    }
    opener.current?.focus();
  }, [syncUrl]);

  useEffect(() => {
    if (!syncUrl) return;
    const onPop = () => {
      pushed.current = false;
      setSlug(slugFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [syncUrl]);

  const atual = slug ? (bios.find((bio) => bio.slug === slug) ?? null) : null;
  const value = useMemo(() => ({ bios, open }), [bios, open]);

  return (
    <BioContext.Provider value={value}>
      {children}
      {atual ? <BioDialog bio={atual} onClose={close} /> : null}
    </BioContext.Provider>
  );
}

/** Botão que abre o pop-up (foto ou nome do Ex-Venerável). */
export function ExVeneravelBioTrigger({
  slug,
  className,
  label,
  children,
}: {
  slug: string;
  className?: string;
  label: string;
  children: ReactNode;
}) {
  const ctx = useContext(BioContext);
  if (!ctx || !ctx.bios.some((bio) => bio.slug === slug)) return <>{children}</>;
  return (
    <button
      type="button"
      className={`vl6-bio-trigger ${className ?? ''}`}
      aria-label={label}
      onClick={(event) => ctx.open(slug, event.currentTarget)}
    >
      {children}
    </button>
  );
}

function normalize(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Galeria de Ex-Veneráveis com busca por nome, profissão, cidade e década. */
export function ExVeneraveisGallery() {
  const ctx = useContext(BioContext);
  const [busca, setBusca] = useState('');
  const [decada, setDecada] = useState('');
  const bios = ctx?.bios ?? [];
  const decadas = useMemo(
    () => [...new Set(bios.flatMap((bio) => bio.decadas))].sort().reverse(),
    [bios],
  );
  const termo = normalize(busca.trim());
  const visiveis = bios.filter((bio) => {
    const texto = normalize(
      [
        bio.nome,
        bio.vida?.profissao,
        bio.datas?.cidadeNatal,
        ...bio.gestoes.map((gestao) => gestao.nome),
      ]
        .filter(Boolean)
        .join(' '),
    );
    return (!termo || texto.includes(termo)) && (!decada || bio.decadas.includes(decada));
  });

  return (
    <>
      <form className="vl6-bio-busca" role="search" onSubmit={(event) => event.preventDefault()}>
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar por nome, profissão ou cidade"
          aria-label="Buscar Ex-Venerável"
        />
        <select
          value={decada}
          onChange={(event) => setDecada(event.target.value)}
          aria-label="Década"
        >
          <option value="">Todas as décadas</option>
          {decadas.map((item) => (
            <option key={item} value={item}>
              Década de {item}
            </option>
          ))}
        </select>
      </form>
      {visiveis.length === 0 ? (
        <p className="vl6-lead">Nenhum Ex-Venerável encontrado com essa busca.</p>
      ) : null}
      <ul className="vl6-c6 vl6-exv-grid" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {visiveis.map((bio) => (
          <li key={bio.slug} className="vl6-card vl6-lift min-w-0 overflow-hidden">
            <a
              href={`/inicio/ex-veneraveis/${bio.slug}`}
              className="block"
              aria-label={`Abrir a biografia de ${bio.nome}`}
              onClick={(event) => {
                event.preventDefault();
                ctx?.open(bio.slug, event.currentTarget);
              }}
            >
              <Foto bio={bio} classe="vl6-exv-foto" />
              <span className="block p-5 text-center">
                <span className="vl6-meta block">
                  Gestão {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}
                </span>
                <span className="vl6-h3 mt-2 block" style={{ fontSize: 19 }}>
                  {bio.nome}
                </span>
                {bio.vida?.profissao ? (
                  <span className="mt-2 block text-[13px] leading-snug text-[#6b6656]">
                    {bio.vida.profissao}
                  </span>
                ) : null}
                {bio.inMemoriam ? <span className="vl6-bio-mem">In Memoriam</span> : null}
                <span className="mt-3 block text-[13px] font-bold text-[#9a7424]">
                  Ver biografia →
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

function Foto({ bio, classe }: { bio: PublicBiographyView; classe: string }) {
  return bio.fotoUrl ? (
    <span className={classe}>
      <img src={bio.fotoUrl} alt={`Foto de ${bio.nome}`} loading="lazy" />
    </span>
  ) : (
    <span className={`${classe} vl6-exv-foto-sem`}>
      <img src={BRASAO} alt="" width={100} height={100} />
    </span>
  );
}

function BioDialog({ bio, onClose }: { bio: PublicBiographyView; onClose: () => void }) {
  const fechar = useRef<HTMLButtonElement>(null);
  const corpo = useRef<HTMLDivElement>(null);
  const [explicar, setExplicar] = useState(false);

  useEffect(() => {
    fechar.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const ir = (id: string) =>
    corpo.current?.querySelector(`#${id}`)?.scrollIntoView({ behavior: 'smooth' });
  const secoes = [
    bio.loja || bio.gestoes.length ? ['bio-loja', 'O que fez pela Loja'] : null,
    bio.maconica ? ['bio-mac', 'Trajetória maçônica'] : null,
    bio.vida || bio.datas?.cidadeNatal ? ['bio-vida', 'Vida profana'] : null,
    bio.palavras ? ['bio-pal', 'Em suas palavras'] : null,
    bio.memoria ? ['bio-mem', 'Memória da família'] : null,
    bio.publicacoes?.length ? ['bio-pub', 'Publicações'] : null,
  ].filter((item): item is [string, string] => item !== null);
  const datas = bio.datas
    ? bio.inMemoriam
      ? [bio.datas.nascimento, bio.datas.falecimento].filter(Boolean).join(' · ')
      : bio.datas.nascimento
        ? `Nascido em ${bio.datas.nascimento}`
        : null
    : null;

  return (
    <div
      className="vl6-bio-ov"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="vl6-bio-md"
        role="dialog"
        aria-modal="true"
        aria-labelledby="vl6-bio-nome"
        ref={corpo}
      >
        <button
          ref={fechar}
          type="button"
          className="vl6-bio-x"
          onClick={onClose}
          aria-label="Fechar"
        >
          ×
        </button>
        <header className="vl6-bio-head">
          <Foto bio={bio} classe="vl6-bio-foto" />
          <div>
            <span className="vl6-bio-eyebrow">
              {bio.inMemoriam ? 'In Memoriam' : 'Ex-Venerável Mestre'}
            </span>
            <h2 id="vl6-bio-nome">{bio.nome}</h2>
            <p className="vl6-bio-sub">
              Venerável Mestre na{bio.gestoes.length > 1 ? 's Gestões' : ' Gestão'}{' '}
              {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}
            </p>
            {datas ? <p className="vl6-bio-datas">{datas}</p> : null}
            {bio.datas?.cidadeNatal && !bio.vida ? (
              <p className="vl6-bio-datas">Natural de {bio.datas.cidadeNatal}</p>
            ) : null}
            {bio.inMemoriam ? (
              <span className="vl6-bio-mem">Partiu para o Oriente Eterno</span>
            ) : null}
          </div>
        </header>

        {secoes.length > 1 ? (
          <nav className="vl6-bio-jump" aria-label="Partes da biografia">
            {secoes.map(([id, titulo]) => (
              <button key={id} type="button" onClick={() => ir(id)}>
                {titulo}
              </button>
            ))}
          </nav>
        ) : null}

        <section className="vl6-bio-sec" id="bio-loja">
          <h3>O que fez pela Loja</h3>
          {bio.loja?.lema ? (
            <p>
              <strong>Lema:</strong> {bio.loja.lema}
            </p>
          ) : null}
          {bio.loja?.marco ? (
            <p>
              <strong>Marco da Gestão:</strong> {bio.loja.marco}
            </p>
          ) : null}
          {bio.loja?.realizacoes.length ? (
            <ul>
              {bio.loja.realizacoes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          {bio.gestoes.map((gestao) => (
            <p key={gestao.slug} className="vl6-bio-note">
              <Link href={`/inicio/gestoes/${gestao.slug}`}>Gestão {gestao.nome}</Link>
              {gestao.vigilantes.length ? ` · ${gestao.vigilantes.join(' · ')}` : ''}
              {gestao.nota ? ` · ${gestao.nota}` : ''}
            </p>
          ))}
        </section>

        {bio.maconica ? (
          <section className="vl6-bio-sec" id="bio-mac">
            <h3>Trajetória maçônica</h3>
            <dl className="vl6-bio-kv">
              {bio.maconica.iniciacaoAno ? (
                <>
                  <dt>Iniciação</dt>
                  <dd>{bio.maconica.iniciacaoAno}</dd>
                </>
              ) : null}
              <dt>Títulos</dt>
              <dd>
                {[
                  'Mestre Instalado',
                  ...bio.maconica.titulos.filter((t) => t !== 'Mestre Instalado'),
                ].join(', ')}
                <button
                  type="button"
                  className="vl6-bio-info"
                  aria-expanded={explicar}
                  aria-label="O que é Mestre Instalado"
                  onClick={() => setExplicar((valor) => !valor)}
                >
                  i
                </button>
                {explicar ? (
                  <span className="vl6-bio-infotx">{MESTRE_INSTALADO_EXPLICACAO}</span>
                ) : null}
              </dd>
              {bio.maconica.honrarias.length ? (
                <>
                  <dt>Honrarias</dt>
                  <dd>{bio.maconica.honrarias.join('; ')}</dd>
                </>
              ) : null}
            </dl>
          </section>
        ) : null}

        {bio.vida ? (
          <section className="vl6-bio-sec" id="bio-vida">
            <h3>Vida profana</h3>
            <dl className="vl6-bio-kv">
              {bio.datas?.cidadeNatal ? (
                <>
                  <dt>Cidade natal</dt>
                  <dd>{bio.datas.cidadeNatal}</dd>
                </>
              ) : null}
              {bio.vida.profissao ? (
                <>
                  <dt>Profissão</dt>
                  <dd>{bio.vida.profissao}</dd>
                </>
              ) : null}
              {bio.vida.formacao ? (
                <>
                  <dt>Formação</dt>
                  <dd>{bio.vida.formacao}</dd>
                </>
              ) : null}
              {bio.vida.servicos ? (
                <>
                  <dt>Comunidade</dt>
                  <dd className="vl6-bio-pre">{bio.vida.servicos}</dd>
                </>
              ) : null}
              {bio.vida.obras ? (
                <>
                  <dt>Obras</dt>
                  <dd className="vl6-bio-pre">{bio.vida.obras}</dd>
                </>
              ) : null}
              {bio.familia ? (
                <>
                  <dt>Família</dt>
                  <dd>{bio.familia}</dd>
                </>
              ) : null}
            </dl>
          </section>
        ) : null}

        {bio.palavras ? (
          <section className="vl6-bio-sec" id="bio-pal">
            <h3>Em suas palavras</h3>
            {bio.palavras.map((item) => (
              <div key={item.pergunta} className="vl6-bio-q">
                <strong>{item.pergunta}</strong>
                <p>{item.resposta}</p>
              </div>
            ))}
            <p className="vl6-bio-note">Texto do próprio Irmão.</p>
          </section>
        ) : null}

        {bio.memoria ? (
          <section className="vl6-bio-sec" id="bio-mem">
            <h3>Memória da família</h3>
            {bio.memoria.texto ? <p className="vl6-bio-pre">{bio.memoria.texto}</p> : null}
            {bio.memoria.frase ? (
              <div className="vl6-bio-q">
                <p>{bio.memoria.frase}</p>
              </div>
            ) : null}
            {bio.familia && !bio.vida ? (
              <p className="vl6-bio-note">Família: {bio.familia}</p>
            ) : null}
            {bio.memoria.assinatura ? (
              <p className="vl6-bio-note">{bio.memoria.assinatura}</p>
            ) : null}
          </section>
        ) : null}

        {bio.publicacoes?.length ? (
          <section className="vl6-bio-sec" id="bio-pub">
            <h3>Publicações</h3>
            <ul className="m-0 grid list-none gap-2 p-0">
              {bio.publicacoes.map((p) => (
                <li key={p.slug}>
                  <a
                    href={`${basePath().replace(/ex-veneraveis$/, 'publicacoes')}/${p.slug}`}
                    className="font-bold underline"
                  >
                    {p.titulo}
                  </a>
                  <span className="vl6-bio-note"> · {p.rotulo}</span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        {!bio.publicada ? (
          <section className="vl6-bio-sec vl6-bio-constr">
            <h3>Biografia em construção</h3>
            <p>
              Ainda estamos reunindo a história deste Irmão. Fotos, documentos e lembranças ajudam a
              completar esta página.
            </p>
            <a
              href={`${CONTATO.whatsappHref}?text=${encodeURIComponent(
                `Olá! Tenho informações, fotos ou documentos sobre o Irmão ${bio.nome}, Ex-Venerável da Verdadeira Luz nº 06, para a biografia no site.`,
              )}`}
              target="_blank"
              rel="noreferrer"
              className="vl6-btn vl6-btn-gold"
            >
              Conhece a história deste Irmão? Contribua
            </a>
            <p className="vl6-bio-note">A conversa abre no WhatsApp da Loja, {CONTATO.telefone}.</p>
          </section>
        ) : null}

        {bio.fontes ? <p className="vl6-bio-fontes">Fontes: {bio.fontes}</p> : null}
        <div className="vl6-bio-share">
          <PublicShare
            path={`/ex-veneraveis/${bio.slug}`}
            titulo={`${bio.nome} · Ex-Venerável · Verdadeira Luz nº 06`}
          />
        </div>
      </div>
    </div>
  );
}
