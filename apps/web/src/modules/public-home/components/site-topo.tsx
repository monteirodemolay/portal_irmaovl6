'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Fragment, useEffect, useState } from 'react';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { FotoIrmao } from '@/app/admin/novo/teste-irmao/foto-irmao';
import { LoginPopup } from '@/app/admin/novo/teste-irmao/site-logado/login-popup';
import {
  itensGestaoSite,
  PORTAL_GRUPOS,
  PORTAL_INICIO,
  type ItemPortal,
} from '../lib/portal-menu';
import type { SiteSessao } from '../lib/site-session';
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

function SeparadorMenu({ children }: { children: string }) {
  return (
    <p className="site-menu-separador" role="presentation">
      {children}
    </p>
  );
}

/**
 * O que o Irmão logado tem no Portal, acrescentado ao final do mesmo
 * menu do site (ajuste de Luís em 20/12/2026): os itens do site ficam
 * exatamente como estão e, depois deles, vêm as áreas do Irmão, no mesmo
 * formato, nos grupos de 18/12/2026. Gestão só com permissão.
 */
function ItensDoIrmao({ sessao, pathname }: { sessao: SiteSessao; pathname: string }) {
  const router = useRouter();
  const avisos = sessao.naoLidas;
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

  if (!sessao.liberado) {
    return (
      <>
        <SeparadorMenu>{`Portal do Irmão · Ir∴ ${sessao.nome}`}</SeparadorMenu>
        <ItemMenu
          item={{ href: '/portal-em-aprimoramento', titulo: 'Portal do Irmão', sub: 'Em aprimoramento' }}
          ativo={false}
        />
        {botaoSair}
      </>
    );
  }

  const gestao = itensGestaoSite(sessao.gestao);
  return (
    <>
      <SeparadorMenu>{`Portal do Irmão · Ir∴ ${sessao.nome}`}</SeparadorMenu>
      <ItemMenu item={PORTAL_INICIO} ativo={ativo(PORTAL_INICIO.href)} />
      {PORTAL_GRUPOS.map((grupo) => (
        <Fragment key={grupo.titulo}>
          {grupo.itens.map((item) => (
            <ItemMenu
              key={item.href}
              item={
                item.titulo === 'Avisos'
                  ? {
                      ...item,
                      sub:
                        avisos > 0
                          ? `${avisos} ${avisos === 1 ? 'não lido' : 'não lidos'}`
                          : 'Nenhum pendente',
                    }
                  : item
              }
              ativo={ativo(item.href)}
            />
          ))}
        </Fragment>
      ))}
      {botaoSair}
      {gestao.length > 0 ? (
        <>
          <SeparadorMenu>Gestão</SeparadorMenu>
          {gestao.map((item) => (
            <ItemMenu key={item.href} item={item} ativo={ativo(item.href)} />
          ))}
        </>
      ) : null}
    </>
  );
}

const CSS_TOPO = `
.site-topo{position:sticky;top:0;z-index:40}
.site-topo .vl6-header{position:relative;top:auto}
.site-menu-separador{grid-column:1/-1;margin:8px 0 0;padding:10px 9px 2px;border-top:1px solid #ece6d6;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#9a7424;overflow-wrap:anywhere}
.site-menu-botao{display:block;width:100%;min-width:0;box-sizing:border-box;padding:7px 9px;border:0;border-radius:10px;background:transparent;text-align:left;cursor:pointer;font-family:inherit}
.site-menu-botao:hover{background:#fff}
.site-menu-botao:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-foto-topo{position:relative;display:inline-flex;flex:none;border-radius:999px}
.site-foto-topo:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-foto-selo{position:absolute;right:-4px;top:-4px;display:grid;place-items:center;height:19px;min-width:19px;padding:0 4px;border-radius:999px;border:2px solid #f7f4ec;background:#a33b32;color:#fff;font-size:11px;font-weight:800;line-height:1;box-sizing:border-box}
@container site (min-width:1081px){.site-topo.logado{position:relative}}
/* Tablet e celular (20/12/2026, Luís achou feio): o botão de menu ficava
   sozinho no meio do topo. Agora fica à direita, ao lado do Portal do
   Irmão (ou da foto, com login); o brasão segue à esquerda. */
@container site (max-width:1080px){.site-topo .vl6-marca{margin-right:auto}.site-topo .vl6-portal-btn,.site-topo .site-foto-topo{order:1}.site-topo .vl6-burger{order:2}}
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

  const abrirLogin = () => setLoginAberto(true);

  return (
    // No computador, com login o menu fica mais longo (itens do site mais
    // os do Irmão): o topo deixa de acompanhar a rolagem para não cobrir a
    // página. No celular o menu fica recolhido no botão, como sempre.
    <div className={sessao ? 'site-topo logado' : 'site-topo'}>
      <style>{CSS_TOPO}</style>
      <header className="vl6-header">
        <div className="vl6-header-in">
          <Link href="/inicio" aria-label="Verdadeira Luz nº 06, início" className="vl6-marca">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRASAO_URL} alt="" width={46} height={46} />
            <span>
              <span className="vl6-marca-nome">Verdadeira Luz nº 06</span>
              <span className="vl6-marca-sub">Loja Maçônica · Rio Verde</span>
            </span>
          </Link>
          {sessao ? (
            <>
              <PublicMenu extra={<ItensDoIrmao sessao={sessao} pathname={pathname} />} />
              <Link
                href="/portal"
                aria-label={`Portal do Irmão de ${sessao.nome}`}
                className="site-foto-topo"
              >
                <FotoIrmao fotoUrl={sessao.fotoUrl} nome={sessao.nome} tamanho="pequena" />
                {sessao.naoLidas > 0 ? (
                  <span className="site-foto-selo" aria-label={`${sessao.naoLidas} avisos não lidos`}>
                    {sessao.naoLidas}
                  </span>
                ) : null}
              </Link>
            </>
          ) : (
            <>
              <PublicMenu onPortalClick={abrirLogin} />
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
      </header>
      {!sessao ? (
        <LoginPopup aberto={loginAberto} aoFechar={() => setLoginAberto(false)} destino={entrar} />
      ) : null}
    </div>
  );
}
