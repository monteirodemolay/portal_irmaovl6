'use client';

import Link from '@/components/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  getMultiFactorResolver,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  TotpMultiFactorGenerator,
  type MultiFactorError,
  type MultiFactorResolver,
  type UserCredential,
} from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { PublicMenu } from '@/modules/public-home/components/public-menu';

const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

type Modo = 'login' | 'recuperar' | 'mfa';

const inputClass =
  'box-border min-h-12 w-full min-w-0 rounded-2xl border border-[#d8cdb2] bg-white px-4 text-[16px] font-semibold text-[#0b1f3a] outline-none placeholder:font-medium placeholder:text-[#8a93a5] focus:border-[#b58a2a] focus:ring-4 focus:ring-[#f2cf7a]/30';
const labelClass = 'mb-2 block text-[13px] font-extrabold text-[#0b1f3a]';

/**
 * Login em pop-up, opção 1 aprovada por Luís em 18/12/2026: central no
 * computador e folha inferior no celular, sem sair da página clone.
 *
 * Revisão de segurança desta fatia: o pop-up não cria autenticação
 * nova. Ele usa o mesmo Firebase Auth e a mesma rota
 * POST /api/v1/auth/login da tela atual, com MFA quando exigido,
 * limite de tentativas no servidor e cookie de sessão HttpOnly.
 * O cookie continua restrito ao host do Portal nesta etapa; ampliar
 * para .vl6.com.br é decisão da virada, com revisão própria, porque
 * passaria a ser enviado também aos demais subdomínios. Senha não é
 * guardada, registrada ou colocada em URL, e a recuperação responde
 * sempre da mesma forma, sem revelar se o e-mail está cadastrado.
 */
export function LoginPopup({
  aberto,
  aoFechar,
  destino,
}: {
  aberto: boolean;
  aoFechar: () => void;
  /** Site único (20/12/2026): para onde seguir depois do login. Sem ele, fica na mesma página. */
  destino?: string | null;
}) {
  const router = useRouter();
  const dialogoRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [modo, setModo] = useState<Modo>('login');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [codigoMfa, setCodigoMfa] = useState('');
  const [mfaResolver, setMfaResolver] = useState<MultiFactorResolver | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    const focoAnterior = document.activeElement as HTMLElement | null;
    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focoInicial = window.setTimeout(() => emailRef.current?.focus(), 30);

    const aoTeclar = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        aoFechar();
        return;
      }
      if (event.key !== 'Tab' || !dialogoRef.current) return;
      const focaveis = Array.from(
        dialogoRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href]',
        ),
      ).filter((elemento) => elemento.offsetParent !== null);
      if (focaveis.length === 0) return;
      const primeiro = focaveis[0]!;
      const ultimo = focaveis[focaveis.length - 1]!;
      if (event.shiftKey && document.activeElement === primeiro) {
        event.preventDefault();
        ultimo.focus();
      } else if (!event.shiftKey && document.activeElement === ultimo) {
        event.preventDefault();
        primeiro.focus();
      }
    };

    document.addEventListener('keydown', aoTeclar);
    return () => {
      window.clearTimeout(focoInicial);
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener('keydown', aoTeclar);
      focoAnterior?.focus?.();
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  async function concluirLogin(credential: UserCredential) {
    const idToken = await credential.user.getIdToken();
    const response = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });
    if (!response.ok) {
      setErro('Não foi possível entrar. Confira os dados e tente novamente.');
      return false;
    }
    setSenha('');
    setCodigoMfa('');
    aoFechar();
    // Mesma página: o servidor relê a sessão e troca o topo deslogado
    // pela Área do Irmão no menu, sem navegar para outra tela. Com
    // destino (área fechada pedida antes do login), segue para ela.
    if (destino) router.push(destino);
    router.refresh();
    return true;
  }

  async function entrar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), senha);
      await concluirLogin(credential);
    } catch (error) {
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === 'auth/multi-factor-auth-required'
      ) {
        setMfaResolver(getMultiFactorResolver(firebaseAuth, error as MultiFactorError));
        setModo('mfa');
      } else {
        setErro('E-mail ou senha não conferem. Tente novamente.');
      }
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarMfa(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mfaResolver) return;
    const hint = mfaResolver.hints.find(
      (item) => item.factorId === TotpMultiFactorGenerator.FACTOR_ID,
    );
    if (!hint) {
      setErro('Não foi possível confirmar o segundo fator desta conta.');
      return;
    }
    setErro(null);
    setEnviando(true);
    try {
      const assertion = TotpMultiFactorGenerator.assertionForSignIn(hint.uid, codigoMfa);
      const credential = await mfaResolver.resolveSignIn(assertion);
      await concluirLogin(credential);
    } catch {
      setErro('Código não confere. Tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  async function recuperarSenha(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErro(null);
    setAviso(null);
    setEnviando(true);
    try {
      await sendPasswordResetEmail(firebaseAuth, email.trim());
    } catch {
      // Resposta genérica de propósito: não revelar cadastro.
    } finally {
      setEnviando(false);
      setAviso(
        'Se este e-mail estiver cadastrado, você receberá um link temporário para criar uma nova senha.',
      );
    }
  }

  function voltarAoLogin() {
    setModo('login');
    setErro(null);
    setAviso(null);
    setCodigoMfa('');
    window.setTimeout(() => emailRef.current?.focus(), 30);
  }

  return (
    <div
      className="fixed inset-0 z-[80] flex min-w-0 items-end justify-center bg-[#071426]/60 p-0 backdrop-blur-[2px] min-[760px]:items-center min-[760px]:p-6"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) aoFechar();
      }}
    >
      <div
        ref={dialogoRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-popup-titulo"
        className="box-border max-h-[92dvh] w-full min-w-0 max-w-[460px] overflow-y-auto rounded-t-[28px] bg-[#fffdf7] p-5 shadow-[0_28px_80px_rgba(7,20,38,0.35)] min-[760px]:rounded-[28px] min-[760px]:p-7"
      >
        <div className="mb-5 flex min-w-0 items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRASAO_URL} alt="" width={46} height={46} className="shrink-0" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#8a6d12]">
                Portal do Irmão
              </p>
              <h2
                id="login-popup-titulo"
                className="font-display m-0 text-[27px] font-semibold leading-tight text-[#0b1f3a]"
              >
                {modo === 'recuperar'
                  ? 'Recuperar senha'
                  : modo === 'mfa'
                    ? 'Confirmar acesso'
                    : 'Entrar na Área do Irmão'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar login"
            onClick={aoFechar}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#ddd2ba] bg-white text-2xl leading-none text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
          >
            ×
          </button>
        </div>

        {erro ? (
          <p
            role="alert"
            className="mb-4 rounded-2xl bg-[#fbeae8] px-4 py-3 text-sm font-bold text-[#8c2f28]"
          >
            {erro}
          </p>
        ) : null}
        {aviso ? (
          <p
            role="status"
            className="mb-4 rounded-2xl bg-[#eef5e9] px-4 py-3 text-sm font-bold text-[#315c2b]"
          >
            {aviso}
          </p>
        ) : null}

        {modo === 'mfa' ? (
          <form onSubmit={confirmarMfa} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <div className="min-w-0">
              <label htmlFor="login-popup-mfa" className={labelClass}>
                Código do autenticador
              </label>
              <input
                id="login-popup-mfa"
                className={`${inputClass} text-center text-lg tracking-[0.35em]`}
                value={codigoMfa}
                onChange={(event) => setCodigoMfa(event.target.value.replace(/\D/g, ''))}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="000000"
                autoFocus
                required
              />
            </div>
            <button
              type="submit"
              disabled={enviando || codigoMfa.length !== 6}
              className="min-h-12 rounded-full bg-[#0b1f3a] px-5 font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {enviando ? 'Confirmando...' : 'Confirmar e entrar'}
            </button>
            <button
              type="button"
              onClick={voltarAoLogin}
              className="min-h-11 font-bold text-[#6f6138] underline underline-offset-4"
            >
              Voltar
            </button>
          </form>
        ) : modo === 'recuperar' ? (
          <form onSubmit={recuperarSenha} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <div className="min-w-0">
              <label htmlFor="login-popup-email-recuperar" className={labelClass}>
                E-mail cadastrado
              </label>
              <input
                ref={emailRef}
                id="login-popup-email-recuperar"
                className={inputClass}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="seu@email.com"
                required
              />
            </div>
            <button
              type="submit"
              disabled={enviando || !email.trim()}
              className="min-h-12 rounded-full bg-[#0b1f3a] px-5 font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {enviando ? 'Enviando...' : 'Enviar link de recuperação'}
            </button>
            <button
              type="button"
              onClick={voltarAoLogin}
              className="min-h-11 font-bold text-[#6f6138] underline underline-offset-4"
            >
              Voltar ao login
            </button>
          </form>
        ) : (
          <form onSubmit={entrar} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
            <div className="min-w-0">
              <label htmlFor="login-popup-email" className={labelClass}>
                E-mail
              </label>
              <input
                ref={emailRef}
                id="login-popup-email"
                className={inputClass}
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="seu@email.com"
                required
              />
            </div>
            <div className="min-w-0">
              <label htmlFor="login-popup-senha" className={labelClass}>
                Senha
              </label>
              <div className="relative min-w-0">
                <input
                  id="login-popup-senha"
                  className={`${inputClass} pr-24`}
                  type={mostrarSenha ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={senha}
                  onChange={(event) => setSenha(event.target.value)}
                  placeholder="Digite sua senha"
                  required
                />
                <button
                  type="button"
                  aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                  onClick={() => setMostrarSenha((valor) => !valor)}
                  className="absolute right-2 top-1/2 min-h-9 -translate-y-1/2 rounded-full px-3 text-sm font-extrabold text-[#6f6138] hover:bg-[#f7f1e5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#b58a2a]"
                >
                  {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
            </div>
            <div className="flex min-w-0 justify-end">
              <button
                type="button"
                onClick={() => {
                  setModo('recuperar');
                  setErro(null);
                  setAviso(null);
                  window.setTimeout(() => emailRef.current?.focus(), 30);
                }}
                className="min-h-11 font-bold text-[#6f6138] underline underline-offset-4"
              >
                Esqueci minha senha
              </button>
            </div>
            <button
              type="submit"
              disabled={enviando || !email.trim() || !senha}
              className="min-h-12 rounded-full bg-[#0b1f3a] px-5 font-extrabold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {enviando ? 'Entrando...' : 'Entrar'}
            </button>
            <p className="m-0 text-center text-[13px] font-semibold leading-relaxed text-[#687386]">
              Acesso somente para Irmãos cadastrados da Verdadeira Luz nº 06.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

/**
 * Topo deslogado do clone: mesmo padrão enxuto do Site, menu público e
 * botão Portal do Irmão abrindo o pop-up na própria página. No celular,
 * o item Portal do Irmão dentro do menu abre o mesmo pop-up.
 */
export function CabecalhoSiteCloneDeslogado() {
  const [loginAberto, setLoginAberto] = useState(false);
  const abrirLogin = () => setLoginAberto(true);

  return (
    <>
      <header className="vl6-header" style={{ position: 'static' }}>
        <div
          className="vl6-header-in site-logado-header-in"
          style={{
            boxSizing: 'border-box',
            paddingInline: 14,
            columnGap: 10,
            rowGap: 10,
          }}
        >
          <Link
            href="/admin/novo/teste-irmao/site-logado"
            aria-label="Verdadeira Luz nº 06, Site"
            className="vl6-marca"
            style={{ flex: '1 1 auto' }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRASAO_URL} alt="" width={46} height={46} />
            <span className="min-w-0">
              <span className="vl6-marca-nome" style={{ fontSize: 19 }}>
                Verdadeira Luz nº 06
              </span>
              <span className="vl6-marca-sub" style={{ fontSize: 9.5, letterSpacing: '0.11em' }}>
                Loja Maçônica · Rio Verde
              </span>
            </span>
          </Link>
          <PublicMenu onPortalClick={abrirLogin} />
          <button
            type="button"
            onClick={abrirLogin}
            className="vl6-portal-btn vl6-hideM"
            style={{ border: 0, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Portal do Irmão
          </button>
        </div>
      </header>
      <LoginPopup aberto={loginAberto} aoFechar={() => setLoginAberto(false)} />
    </>
  );
}
