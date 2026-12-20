'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { FotoIrmao } from '@/app/admin/novo/teste-irmao/foto-irmao';
import { LoginPopup } from '@/app/admin/novo/teste-irmao/site-logado/login-popup';
import {
  itensGestaoSite,
  PORTAL_GRUPOS,
  PORTAL_INICIO,
  PORTAL_LEITURA_COMPLETA,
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

function ItemPainel({ item, aoEscolher }: { item: ItemPortal; aoEscolher: () => void }) {
  return (
    <Link
      href={item.href}
      onClick={aoEscolher}
      className="block min-w-0 rounded-[10px] px-[9px] py-[7px] hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
    >
      <span className="vl6-nav-titulo">{item.titulo}</span>
      <span className="vl6-nav-sub">{item.sub}</span>
    </Link>
  );
}

function TituloGrupo({ children }: { children: string }) {
  return (
    <p className="m-0 mb-1 px-[9px] text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9a7424]">
      {children}
    </p>
  );
}

/**
 * Painel das áreas exclusivas, aberto pelo item Portal do Irmão do menu
 * do Site. Mesmo creme, mesma tipografia e mesmo padrão de item do
 * menu público, para a passagem ao Portal ser imperceptível. Grupos do
 * mock-up de 18/12/2026; Gestão só com permissão, decidida no servidor.
 */
function PainelPortal({
  sessao,
  aoFechar,
}: {
  sessao: SiteSessao;
  aoFechar: () => void;
}) {
  const router = useRouter();
  const gestao = itensGestaoSite(sessao.gestao);
  const avisos = sessao.naoLidas;

  async function sair() {
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => null);
    await signOut(firebaseAuth).catch(() => null);
    aoFechar();
    router.replace('/');
    router.refresh();
  }

  return (
    <div
      id="painel-portal-irmao"
      role="region"
      aria-label="Portal do Irmão"
      className="site-painel-portal"
    >
      <div className="site-painel-in">
        <div className="site-painel-cabeca">
          <div className="flex min-w-0 items-center gap-3">
            <FotoIrmao fotoUrl={sessao.fotoUrl} nome={sessao.nome} tamanho="pequena" />
            <span className="min-w-0">
              <span className="block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#9a7424]">
                Portal do Irmão
              </span>
              <strong className="font-display block truncate text-[19px] font-semibold text-[#13234f]">
                Ir∴ {sessao.nome}
              </strong>
            </span>
          </div>
          {sessao.liberado ? (
            <form
              action="/portal/memoria"
              method="get"
              role="search"
              className="site-painel-busca"
              onSubmit={aoFechar}
            >
              <label htmlFor="busca-portal" className="sr-only">
                Buscar na Memória da Loja
              </label>
              <input
                id="busca-portal"
                name="q"
                type="search"
                placeholder="Buscar na Memória da Loja"
                className="min-h-11 w-full min-w-0 rounded-full border border-[#d8cdb2] bg-white px-4 text-[15px] font-semibold text-[#13234f] outline-none focus:border-[#b58a2a]"
              />
            </form>
          ) : null}
        </div>

        {sessao.liberado ? (
          <div className="site-painel-grade">
            <div className="min-w-0">
              <TituloGrupo>Início</TituloGrupo>
              <ItemPainel item={PORTAL_INICIO} aoEscolher={aoFechar} />
              {PORTAL_GRUPOS.slice(0, 1).map((grupo) => (
                <div key={grupo.titulo} className="mt-3 min-w-0">
                  <TituloGrupo>{grupo.titulo}</TituloGrupo>
                  {grupo.itens.map((item) => (
                    <ItemPainel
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
                      aoEscolher={aoFechar}
                    />
                  ))}
                </div>
              ))}
            </div>
            {PORTAL_GRUPOS.slice(1).map((grupo) => (
              <div key={grupo.titulo} className="min-w-0">
                <TituloGrupo>{grupo.titulo}</TituloGrupo>
                {grupo.itens.map((item) => (
                  <ItemPainel key={item.href} item={item} aoEscolher={aoFechar} />
                ))}
                {grupo.titulo === 'Minha conta' ? (
                  <button
                    type="button"
                    onClick={sair}
                    className="block w-full min-w-0 rounded-[10px] px-[9px] py-[7px] text-left hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
                    style={{ border: 0, background: 'transparent', cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    <span className="vl6-nav-titulo" style={{ color: '#a33b32' }}>
                      Sair
                    </span>
                    <span className="vl6-nav-sub">Encerrar a sessão</span>
                  </button>
                ) : null}
              </div>
            ))}
            {gestao.length > 0 ? (
              <div className="site-painel-gestao min-w-0">
                <TituloGrupo>Gestão</TituloGrupo>
                {gestao.map((item) => (
                  <ItemPainel key={item.href} item={item} aoEscolher={aoFechar} />
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-[15px] font-semibold text-[#43536b]">
              O Portal do Irmão está em aprimoramento. Em breve as áreas exclusivas abrem aqui.
            </p>
            <button
              type="button"
              onClick={sair}
              className="vl6-portal-btn"
              style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }}
            >
              Sair
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const CSS_TOPO = `
.site-topo{position:sticky;top:0;z-index:40}
.site-topo .vl6-header{position:relative;top:auto}
.site-painel-portal{position:absolute;left:0;right:0;top:100%;z-index:60;background:#f7f4ec;border-top:1px solid #ece6d6;border-bottom:1px solid #ddd5c2;box-shadow:0 18px 34px rgba(19,35,79,.16);max-height:calc(100dvh - 90px);overflow-y:auto}
.site-painel-in{max-width:1240px;margin:0 auto;padding:16px 5% 22px;box-sizing:border-box}
.site-painel-cabeca{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px;padding-bottom:12px;border-bottom:1px solid #ece6d6}
.site-painel-busca{flex:1 1 280px;max-width:420px;min-width:0}
.site-painel-grade{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px 16px;padding-top:14px}
.site-painel-grade button,.site-painel-grade a{width:100%;box-sizing:border-box}
.site-foto-topo{position:relative;display:inline-flex;flex:none;border-radius:999px}
.site-foto-topo:focus-visible{outline:2px solid #b58a2a;outline-offset:2px}
.site-foto-selo{position:absolute;right:-4px;top:-4px;display:grid;place-items:center;height:19px;min-width:19px;padding:0 4px;border-radius:999px;border:2px solid #f7f4ec;background:#a33b32;color:#fff;font-size:11px;font-weight:800;line-height:1;box-sizing:border-box}
@container site (max-width:1080px){.site-painel-grade{grid-template-columns:repeat(2,minmax(0,1fr))}}
@container site (max-width:560px){.site-painel-grade{grid-template-columns:minmax(0,1fr)}.site-painel-busca{max-width:none}}
`;

/**
 * Topo do Site único (aprovado por Luís em 20/12/2026): o mesmo topo,
 * o mesmo menu e a mesma página com e sem login. Sem login, Portal do
 * Irmão abre o login em pop-up ali mesmo. Com login, o mesmo item abre
 * o painel das áreas exclusivas, e a foto do Irmão aparece à direita.
 */
export function SiteTopo({ sessao }: { sessao: SiteSessao | null }) {
  const pathname = usePathname();
  const [entrar, setEntrar] = useState<string | null>(null);
  const [loginAberto, setLoginAberto] = useState(false);
  const [painelAberto, setPainelAberto] = useState(false);
  const raizRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    setPainelAberto(false);
  }, [pathname]);

  useEffect(() => {
    if (!painelAberto) return;
    const fora = (event: PointerEvent) => {
      if (!raizRef.current?.contains(event.target as Node)) setPainelAberto(false);
    };
    const esc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPainelAberto(false);
    };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', esc);
    };
  }, [painelAberto]);

  const alternarPainel = () => setPainelAberto((valor) => !valor);
  const abrirLogin = () => setLoginAberto(true);

  return (
    <div ref={raizRef} className="site-topo">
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
              <PublicMenu
                onPortalClick={alternarPainel}
                portalAberto={painelAberto}
                portalSub="Áreas exclusivas"
                leituraCompletaHref={sessao.liberado ? PORTAL_LEITURA_COMPLETA : undefined}
              />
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
              <button
                type="button"
                onClick={alternarPainel}
                aria-expanded={painelAberto}
                aria-controls="painel-portal-irmao"
                className="vl6-portal-btn vl6-hideM"
                style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Portal do Irmão
              </button>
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
      {sessao && painelAberto ? (
        <PainelPortal sessao={sessao} aoFechar={() => setPainelAberto(false)} />
      ) : null}
      {!sessao ? (
        <LoginPopup
          aberto={loginAberto}
          aoFechar={() => setLoginAberto(false)}
          destino={entrar}
        />
      ) : null}
    </div>
  );
}
