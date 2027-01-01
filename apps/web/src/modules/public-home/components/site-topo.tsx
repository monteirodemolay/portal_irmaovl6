'use client';

import Link from '@/components/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { FotoIrmao } from '@/app/admin/novo/teste-irmao/foto-irmao';
import { LoginPopup } from '@/app/admin/novo/teste-irmao/site-logado/login-popup';
import {
  NOTIFICACOES_HREF,
  PORTAL_INICIO,
  type ItemPortal,
  type ModuloPortal,
} from '../lib/portal-menu';
import type { SiteSessao } from '../lib/site-session';
import { SinoNotificacoes } from '@/modules/notification/components/sino-notificacoes';
import { BuscaTopo, IconeLupa } from './busca-topo';
import { PublicMenu } from './public-menu';

const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

/** Só caminho interno do próprio Site: nada de endereço externo no ?entrar. */
function destinoSeguro(valor: string | null): string | null {
  if (!valor) return null;
  if (!valor.startsWith('/') || valor.startsWith('//') || valor.startsWith('/\\')) return null;
  return valor;
}

/** Item acrescentado, no mesmo formato dos itens do site (título e subtítulo). */
function ItemMenu({ item, ativo }: { item: ItemPortal; ativo: boolean }) {
  return (
    <Link href={item.href} aria-current={ativo ? 'page' : undefined}>
      <span className="vl6-nav-titulo">{item.titulo}</span>
      <span className="vl6-nav-sub">{item.sub}</span>
    </Link>
  );
}

function SeparadorMenu({ children, grupo }: { children: string; grupo?: string }) {
  return (
    <p className="site-menu-separador" role="presentation" data-grupo={grupo}>
      {children}
    </p>
  );
}

/**
 * Módulo do Portal no menu (01/01/2027): toca no nome e abre ali mesmo o
 * que há dentro. Módulo de uma tela só leva direto a ela.
 */
function ModuloDoMenu({
  modulo,
  pathname,
  naoLidas,
  aberto,
  aoTocar,
}: {
  modulo: ModuloPortal;
  pathname: string;
  naoLidas: number;
  aberto: boolean;
  aoTocar: () => void;
}) {
  const ativo = (href: string) => pathname === href;
  const unico = modulo.itens.length === 1 ? modulo.itens[0] : undefined;
  if (unico) {
    return <ItemMenu item={{ ...unico, titulo: modulo.titulo }} ativo={ativo(unico.href)} />;
  }
  const painel = `menu-modulo-${modulo.chave}`;
  return (
    <div className={aberto ? 'site-modulo aberto' : 'site-modulo'}>
      <button
        type="button"
        className="site-menu-botao"
        aria-expanded={aberto}
        aria-controls={painel}
        onClick={aoTocar}
      >
        <span className="site-modulo-nome">
          <span className="vl6-nav-titulo">{modulo.titulo}</span>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </span>
        <span className="vl6-nav-sub">{modulo.itens.map((item) => item.titulo).join(', ')}</span>
      </button>
      <div id={painel} className="site-modulo-itens" hidden={!aberto}>
        {modulo.itens.map((item) => (
          <ItemMenu
            key={item.href}
            item={
              item.href === NOTIFICACOES_HREF
                ? {
                    ...item,
                    sub:
                      naoLidas > 0
                        ? `${naoLidas} ${naoLidas === 1 ? 'nova' : 'novas'}`
                        : 'Nada novo',
                  }
                : item
            }
            ativo={ativo(item.href)}
          />
        ))}
      </div>
    </div>
  );
}

/**
 * O que o Irmão logado tem no Portal, acrescentado ao final do mesmo
 * menu do site (ajuste de Luís em 20/12/2026): os itens do site ficam
 * exatamente como estão e, depois deles, vêm os módulos do Irmão, com os
 * mesmos nomes da Gestão (01/01/2027). Gestão só com permissão.
 */
function ItensDoIrmao({ sessao, pathname }: { sessao: SiteSessao; pathname: string }) {
  const router = useRouter();
  // Um módulo aberto por vez; o da tela atual já vem aberto.
  const limpo = pathname.replace(/^\/admin\/novo\/teste-irmao(?=\/|$)/, '/portal');
  const moduloAtual = sessao.modulos.find((m) =>
    m.itens.some((i) => limpo === i.href || limpo.startsWith(`${i.href}/`)),
  );
  const [moduloAberto, setModuloAberto] = useState<string | null>(moduloAtual?.chave ?? null);
  const chaveAtual = moduloAtual?.chave ?? null;
  useEffect(() => setModuloAberto(chaveAtual), [chaveAtual]);
  const ativo = (href: string) => pathname === href;

  async function sair() {
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => null);
    await signOut(firebaseAuth).catch(() => null);
    router.replace('/');
    router.refresh();
  }

  const botaoSair = (
    <button type="button" onClick={sair} className="site-menu-botao">
      <span className="vl6-nav-titulo" style={{ color: '#a33b32' }}>
        Sair
      </span>
      <span className="vl6-nav-sub">Encerrar a sessão</span>
    </button>
  );

  const gestao =
    sessao.gestao.length > 0 ? (
      <>
        <SeparadorMenu grupo="gestao">
          {sessao.plataforma ? 'Painel da Plataforma' : 'Gestão'}
        </SeparadorMenu>
        {sessao.gestao.map((item) => (
          <ItemMenu key={item.href} item={item} ativo={ativo(item.href)} />
        ))}
      </>
    ) : null;

  if (sessao.plataforma) {
    return (
      <>
        {gestao}
        {botaoSair}
      </>
    );
  }

  if (!sessao.liberado) {
    return (
      <>
        <SeparadorMenu>{`Portal do Irmão · Ir∴ ${sessao.nome}`}</SeparadorMenu>
        <ItemMenu
          item={{
            href: '/portal-em-aprimoramento',
            titulo: 'Portal do Irmão',
            sub: 'Em aprimoramento',
          }}
          ativo={false}
        />
        {botaoSair}
      </>
    );
  }

  return (
    <>
      <SeparadorMenu>{`Portal do Irmão · Ir∴ ${sessao.nome}`}</SeparadorMenu>
      <ItemMenu item={PORTAL_INICIO} ativo={ativo(PORTAL_INICIO.href)} />
      {sessao.modulos.map((modulo) => (
        <ModuloDoMenu
          key={modulo.chave}
          modulo={modulo}
          pathname={pathname}
          naoLidas={sessao.naoLidas}
          aberto={moduloAberto === modulo.chave}
          aoTocar={() => setModuloAberto(moduloAberto === modulo.chave ? null : modulo.chave)}
        />
      ))}
      {botaoSair}
      {gestao}
    </>
  );
}

const CSS_TOPO = `
.site-topo{position:sticky;top:0;z-index:40}
.site-topo .vl6-header{position:relative;top:auto}
/* O painel aberto ocupa a janela inteira, não só a faixa de 1240 px. */
.site-topo .vl6-header-in{position:static}
.site-topo a{text-decoration:none}
.site-menu-separador{grid-column:1/-1;margin:8px 0 0;padding:10px 9px 2px;border-top:1px solid #ece6d6;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9a7424;overflow-wrap:anywhere}
.site-menu-botao{display:block;width:100%;min-width:0;box-sizing:border-box;padding:7px 9px;border:0;border-radius:10px;background:transparent;text-align:left;cursor:pointer;font-family:inherit}
.site-menu-botao:hover{background:#fff}
.site-menu-botao:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-modulo{min-width:0}
.site-modulo.aberto{border-radius:10px;background:#fff;outline:1px solid #e3d3a3;outline-offset:0}
.site-topo .site-modulo.aberto>.site-menu-botao{border-bottom:0}
.site-modulo-nome{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;color:#13234f}
.site-modulo-nome svg{flex:none;transition:transform .15s}
.site-modulo.aberto .site-modulo-nome svg{transform:rotate(180deg)}
.site-modulo.aberto>.site-menu-botao>.vl6-nav-sub{display:none}
.site-modulo-itens{margin:0 8px 8px;padding-left:4px;border-left:2px solid #d9c48b}
.site-modulo-itens[hidden]{display:none}
.site-modulo-itens a{display:block}
.site-modulo-itens a:hover{background:#f7f4ec}
.site-modulo-itens .vl6-nav-titulo{font-weight:700}
@media (prefers-reduced-motion:reduce){.site-modulo-nome svg{transition:none}}
.site-foto-topo{position:relative;display:inline-flex;flex:none;border-radius:999px}
.site-foto-topo:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-sino-topo{display:inline-flex;flex:none}
@container site (min-width:1081px){.site-topo.logado{position:relative}}
/* Tablet e celular (20/12/2026, Luís achou feio): o botão de menu ficava
   sozinho no meio do topo. Agora fica à direita, ao lado do Portal do
   Irmão (ou da foto, com login); o brasão segue à esquerda. */
.site-topo .vl6-marca{margin-right:auto}.site-topo .vl6-portal-btn,.site-topo .vl6-burger.site-lupa,.site-topo .site-sino-topo,.site-topo .site-foto-topo{order:1}.site-topo .vl6-burger:not(.site-lupa){order:2}
/* Nome completo da Loja em todos os topos (Luís, 28/12/2026): Loja
   Maçônica menor em cima e Verdadeira Luz grande embaixo. */
.site-marca-prefixo{display:block;margin-bottom:1px;font-size:11px;font-weight:700;line-height:1.2;letter-spacing:.14em;text-transform:uppercase;color:#6b6656;white-space:nowrap}
.site-topo .vl6-marca-nome{font-size:25px;line-height:1.05}
/* Celular com login (Luís, 21/12/2026): brasão, sino, foto e Menu numa
   linha só. O nome fica completo, sem cortar. */
@container site (max-width:560px){.site-topo .vl6-header-in{flex-wrap:nowrap;gap:8px}.site-topo .vl6-marca{flex:1 1 auto}.site-topo .vl6-marca>span{min-width:0}.site-topo .site-marca-prefixo{font-size:10px}.site-topo .vl6-marca-nome{font-size:20px}.site-topo.logado .vl6-header-in{gap:6px;padding-inline:12px}.site-topo.logado .vl6-marca{gap:7px}.site-topo.logado .vl6-marca img{width:36px;height:36px}.site-topo.logado .vl6-marca-nome{font-size:16px;white-space:normal}.site-topo.logado .site-marca-prefixo{font-size:9px;letter-spacing:.1em}.site-topo.logado .vl6-burger,.site-topo.logado .site-lupa{width:40px;height:42px;min-width:40px}}
@container site (max-width:389px){.site-topo:not(.logado) .vl6-marca{gap:8px}.site-topo:not(.logado) .vl6-marca-nome{font-size:18px;white-space:normal}.site-topo.logado .vl6-header-in{padding-inline:10px;gap:5px}.site-topo.logado .vl6-marca{gap:5px}.site-topo.logado .vl6-marca img{width:30px;height:30px}.site-topo.logado .vl6-marca-nome{font-size:14.5px}.site-topo.logado .site-marca-prefixo{font-size:8.5px;letter-spacing:.06em}}
/* Lupa ao lado do Menu e painel da busca (Luís, 28/12/2026). */
.site-topo .site-lupa.aberta{background:#13234f;border-color:#13234f;color:#fff}
.site-topo .site-lupa:focus-visible,.site-topo .vl6-burger:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-busca{position:absolute;top:calc(100% + 1px);left:0;right:0;z-index:50;box-sizing:border-box;max-height:calc(100dvh - 120px);overflow-y:auto;padding:16px max(5%,calc((100% - 1240px) / 2 + 5%)) 20px;background:#f7f4ec;border-bottom:1px solid #ddd5c2;box-shadow:0 18px 34px rgba(19,35,79,.14)}
.site-busca-campo{display:flex;align-items:center;gap:10px;margin:0;padding:0 14px;height:52px;box-sizing:border-box;border:2px solid #b58a2a;border-radius:12px;background:#fff;color:#13234f}
.site-busca-campo svg{flex:none}
.site-busca-campo input{flex:1 1 auto;min-width:0;height:100%;padding:0;border:0;outline:0;box-shadow:none;background:transparent;font-family:inherit;font-size:17px;color:#13234f;appearance:none}
.site-busca-aviso{margin:10px 0 0;font-size:13px;font-weight:600;color:#6b6656}
.site-busca-grupos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 32px;align-items:start}
.site-busca-grupos section{min-width:0;margin-top:14px}
.site-busca-grupos h2{margin:0 0 2px;font-family:inherit;font-size:11.5px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#8a6620}
.site-busca-grupos a,.site-busca-grupos button{display:block;width:100%;box-sizing:border-box;padding:10px 0;border:0;border-bottom:1px solid #e7dfca;background:transparent;text-align:left;font-family:inherit;cursor:pointer;overflow-wrap:anywhere}
.site-busca-grupos a:hover .vl6-nav-titulo,.site-busca-grupos button:hover .vl6-nav-titulo{color:#9a7424}
.site-busca-grupos a:focus-visible,.site-busca-grupos button:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-busca-grupos .vl6-nav-titulo{font-size:15.5px;line-height:1.3}
.site-busca-grupos .vl6-nav-sub{font-size:13px}
.site-busca-grupos mark{border-radius:4px;background:#efdca6;color:inherit}
@container site (max-width:1080px){.site-busca-grupos{grid-template-columns:repeat(2,minmax(0,1fr))}.site-lupa .vl6-burger-texto{display:none}}
@container site (max-width:760px){.site-busca-grupos{grid-template-columns:minmax(0,1fr)}}
@container site (max-width:1080px){.vl6-nav.open .site-menu-botao{padding:10px;border-bottom:1px solid #ece6d6}.vl6-nav.open .site-menu-botao .vl6-nav-titulo{font-size:16px}}
`;

/**
 * Topo do Site único (aprovado por Luís em 20/12/2026): o mesmo topo e o
 * mesmo menu com e sem login. Sem login, Portal do Irmão abre o login em
 * pop-up ali mesmo. Com login, o menu continua com todos os itens do site
 * e só acrescenta, ao final, as áreas do Irmão; a foto aparece à direita.
 */
export function SiteTopo({ sessao }: { sessao: SiteSessao | null }) {
  const pathname = usePathname() ?? '';
  const [entrar, setEntrar] = useState<string | null>(null);
  const [loginAberto, setLoginAberto] = useState(false);
  // Um painel por vez: abrir a busca fecha o menu e vice-versa.
  const [painel, setPainel] = useState<'menu' | 'busca' | null>(null);
  const topoRef = useRef<HTMLDivElement>(null);
  const lupaRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setPainel(null);
  }, [pathname]);

  useEffect(() => {
    if (!painel) return;
    const comEsc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setPainel(null);
      if (painel === 'busca') lupaRef.current?.focus();
    };
    const tocarFora = (event: PointerEvent) => {
      if (!topoRef.current?.contains(event.target as Node)) setPainel(null);
    };
    window.addEventListener('keydown', comEsc);
    document.addEventListener('pointerdown', tocarFora);
    return () => {
      window.removeEventListener('keydown', comEsc);
      document.removeEventListener('pointerdown', tocarFora);
    };
  }, [painel]);

  // Área fechada pedida sem login: o Site volta para a página inicial
  // com ?entrar=<destino> e o pop-up abre sozinho.
  useEffect(() => {
    if (sessao) return;
    const destino = destinoSeguro(new URLSearchParams(window.location.search).get('entrar'));
    if (destino) {
      setEntrar(destino);
      setLoginAberto(true);
    }
  }, [sessao, pathname]);

  const abrirLogin = () => {
    setPainel(null);
    setLoginAberto(true);
  };
  const buscando = painel === 'busca';
  const menu = {
    aberto: painel === 'menu',
    aoMudar: (aberto: boolean) => setPainel(aberto ? 'menu' : null),
  };
  const lupa = (
    <button
      ref={lupaRef}
      type="button"
      className={buscando ? 'vl6-burger site-lupa aberta' : 'vl6-burger site-lupa'}
      aria-label={buscando ? 'Fechar busca' : 'Buscar'}
      aria-expanded={buscando}
      aria-controls="busca-do-site"
      onClick={() => setPainel(buscando ? null : 'busca')}
    >
      {buscando ? (
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      ) : (
        <IconeLupa />
      )}
      <span className="vl6-burger-texto" aria-hidden="true">
        {buscando ? 'Fechar' : 'Buscar'}
      </span>
    </button>
  );

  return (
    // No computador, com login o menu fica mais longo (itens do site mais
    // os do Irmão): o topo deixa de acompanhar a rolagem para não cobrir a
    // página. No celular o menu fica recolhido no botão, como sempre.
    <div
      ref={topoRef}
      id="topo-do-site"
      className={sessao ? 'site-topo logado' : 'site-topo'}
      // Tocar num item da mesma página não muda o endereço: fecha aqui.
      onClick={(event) => {
        if ((event.target as Element).closest('a')) setPainel(null);
      }}
    >
      <style>{CSS_TOPO}</style>
      <header className="vl6-header">
        <div className="vl6-header-in">
          <Link href="/inicio" aria-label="Verdadeira Luz nº 06, início" className="vl6-marca">
            <img src={BRASAO_URL} alt="" width={46} height={46} />
            <span>
              <span className="site-marca-prefixo">Loja Maçônica</span>{' '}
              <span className="vl6-marca-nome">Verdadeira Luz nº{'\u00a0'}06</span>
            </span>
          </Link>
          {sessao ? (
            <>
              <PublicMenu {...menu} extra={<ItensDoIrmao sessao={sessao} pathname={pathname} />} />
              {lupa}
              {sessao.plataforma ? null : (
                <span className="site-sino-topo">
                  <SinoNotificacoes naoLidas={sessao.naoLidas} />
                </span>
              )}
              <Link
                href={sessao.plataforma ? '/plataforma' : '/portal'}
                aria-label={
                  sessao.plataforma ? 'Painel da Plataforma' : `Portal do Irmão de ${sessao.nome}`
                }
                className="site-foto-topo"
              >
                <FotoIrmao fotoUrl={sessao.fotoUrl} nome={sessao.nome} tamanho="pequena" />
              </Link>
            </>
          ) : (
            <>
              <PublicMenu {...menu} aoAbrirPortal={abrirLogin} />
              {lupa}
              <button
                type="button"
                onClick={abrirLogin}
                className="vl6-portal-btn vl6-hideM"
                style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Portal do Irmão
              </button>
            </>
          )}
        </div>
        {buscando ? <BuscaTopo sessao={sessao} aoEntrar={abrirLogin} /> : null}
      </header>
      {!sessao ? (
        <LoginPopup aberto={loginAberto} aoFechar={() => setLoginAberto(false)} destino={entrar} />
      ) : null}
    </div>
  );
}
