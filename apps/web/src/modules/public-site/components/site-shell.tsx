import Link from 'next/link';
import type { ReactNode } from 'react';
import type { SiteConteudo } from '../lib/site-content';
import { SiteMenu, type SiteMenuItem } from './site-menu';

export function gestaoCurta(nome: string): string {
  const anos = nome.match(/(\d{4})\s*\/\s*(\d{4})/);
  return anos ? `Gestão ${anos[1]!.slice(2)}/${anos[2]!.slice(2)}` : nome;
}

export function menuDoSite(conteudo: SiteConteudo): SiteMenuItem[] {
  return [
    { href: '/inicio', label: 'Início' },
    { href: '/inicio/gestao', label: gestaoCurta(conteudo.gestao.nome) },
    { href: '/inicio/a-maconaria', label: 'A Maçonaria' },
    { href: '/inicio/historia', label: 'História' },
    { href: '/inicio/ex-veneraveis', label: 'Ex-Veneráveis' },
    { href: '/inicio/noticias', label: 'Notícias' },
    { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável' },
    { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo' },
    { href: '/inicio/contato', label: 'Contato' },
  ];
}

/**
 * Casca do site público: faixa de aviso, topo com menu, rodapé com as três
 * marcas (Gestão, Loja ao centro, Fraternidade Feminina) e o botão de
 * WhatsApp. Igual em todas as páginas.
 */
export function SiteShell({ conteudo, children }: { conteudo: SiteConteudo; children: ReactNode }) {
  const { aviso } = conteudo.inicio;
  const contato = conteudo.contato;
  const ano = new Date().getFullYear();
  return (
    <div className="sp">
      {aviso.ativo && aviso.texto ? (
        <div className="notice">
          <span className="dot" aria-hidden="true" />
          {aviso.link ? <Link href={aviso.link}>{aviso.texto}</Link> : <span>{aviso.texto}</span>}
        </div>
      ) : null}
      <header className="top">
        <div className="top-in">
          <Link href="/inicio" className="brand" aria-label="Verdadeira Luz nº 06, página inicial">
            <img src="/inicio/brasao-loja-topo.webp" alt="" width={42} height={41} />
            <span className="brand-name">
              <b>Verdadeira Luz nº 06</b>
              <small>Loja Maçônica · Rio Verde</small>
            </span>
          </Link>
          <SiteMenu itens={menuDoSite(conteudo)} />
          <Link href="/login" className="portal-btn hide-m">
            Portal do Irmão
          </Link>
        </div>
      </header>
      <main>{children}</main>
      <footer className="foot">
        <div className="wrap foot-grid">
          <div className="foot-col">
            <div className="foot-logos">
              <img
                src="/inicio/selo-gestao-2026-2027.webp"
                alt={conteudo.gestao.nome}
                width={52}
                height={52}
              />
              <img
                src="/inicio/brasao-loja-grande.webp"
                alt="Brasão da Loja Verdadeira Luz nº 06"
                width={76}
                height={73}
              />
              <img
                src="/inicio/fraternidade-feminina.webp"
                alt="Fraternidade Feminina Verdadeira Luz"
                width={48}
                height={48}
              />
            </div>
            <span>
              Loja Maçônica Verdadeira Luz nº 06, jurisdicionada à Grande Loja Maçônica do Estado de
              Goiás.
            </span>
          </div>
          <div className="foot-col">
            <h4>A LOJA</h4>
            <Link href="/inicio/gestao">{conteudo.gestao.nome}</Link>
            <Link href="/inicio/historia">História</Link>
            <Link href="/inicio/ex-veneraveis">Ex-Veneráveis</Link>
            <Link href="/inicio/linha-do-tempo">Linha do Tempo</Link>
            <Link href="/inicio/a-maconaria">A Maçonaria</Link>
            <Link href="/inicio/entidades">Família Verdadeira Luz</Link>
          </div>
          <div className="foot-col">
            <h4>ACOMPANHE</h4>
            <Link href="/inicio/noticias">Notícias</Link>
            <Link href="/inicio/palavra-do-veneravel">Palavra do Venerável</Link>
            {contato.instagram ? (
              <a href={contato.instagram} rel="noopener" target="_blank">
                Instagram @{conteudo.inicio.instagram.usuario}
              </a>
            ) : null}
            {contato.facebook ? (
              <a href={contato.facebook} rel="noopener" target="_blank">
                Facebook
              </a>
            ) : null}
            {contato.youtube ? (
              <a href={contato.youtube} rel="noopener" target="_blank">
                YouTube
              </a>
            ) : null}
          </div>
          <div className="foot-col">
            <h4>CONTATO</h4>
            <span>{contato.endereco}</span>
            {contato.telefone ? <span>{contato.telefone}</span> : null}
            {contato.email ? <a href={`mailto:${contato.email}`}>{contato.email}</a> : null}
            <Link href="/inicio/contato" style={{ color: 'var(--gold-l)', fontWeight: 700 }}>
              Fale conosco →
            </Link>
          </div>
        </div>
        <div className="foot-bottom">
          <div className="wrap">
            <span>
              © {ano} Loja Maçônica Verdadeira Luz nº 06
              {contato.cnpj ? ` · CNPJ ${contato.cnpj}` : ''}
            </span>
            <span>
              <Link href="/termos">Termos e privacidade</Link> ·{' '}
              <Link href="/login">Portal do Irmão</Link>
            </span>
          </div>
        </div>
      </footer>
      {contato.whatsapp ? (
        <a
          className="wa"
          href={`https://wa.me/${contato.whatsapp}`}
          rel="noopener"
          target="_blank"
          aria-label="Falar com a Loja pelo WhatsApp"
        >
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z" />
          </svg>
        </a>
      ) : null}
    </div>
  );
}
