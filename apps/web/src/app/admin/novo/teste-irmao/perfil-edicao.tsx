import Link from '@/components/link';
import type { ReactNode } from 'react';
import type { LinhaDoCadastro, ParteDoPerfil } from '@/lib/membership/partes-do-perfil';
import { instagramHref, whatsappHref } from '@/modules/business/components/pieces';
import { ConcluirEdicao } from './concluir-edicao';

/**
 * Edição dentro do próprio perfil (pedido de Luís, 30/12/2026). A tela é a
 * mesma que os Irmãos veem; quem pode editar ganha uma canetinha ao lado de
 * cada parte, e só a parte tocada abre, no lugar dela.
 */
export interface EdicaoDoPerfil {
  /** Quem está editando: o próprio Irmão ou a Gestão. */
  quem: 'proprio' | 'gestao';
  /** Partes com canetinha. Vazio para quem só consulta (Tesoureiro). */
  partes: ParteDoPerfil[];
  /** Parte aberta agora (`?editar=`), com o formulário já montado. */
  aberta: ParteDoPerfil | null;
  editor: ReactNode;
  /** Dados do cadastro que os outros Irmãos não veem, por parte. */
  dados: Partial<Record<ParteDoPerfil, LinhaDoCadastro[]>>;
  /** Conteúdo extra que só existe na aba Cadastro (ex.: biografia pública). */
  extras?: Partial<Record<ParteDoPerfil, ReactNode>>;
}

export const TITULO_DA_PARTE: Record<ParteDoPerfil, string> = {
  identificacao: 'Foto e identificação',
  apresentacao: 'Apresentação',
  contatos: 'Contatos e redes',
  maconaria: 'Vida maçônica',
  paramaconicas: 'Paramaçônicas',
  familia: 'Família e Legado',
  trabalho: 'Trabalho e formação',
  pessoais: 'Dados pessoais',
  endereco: 'Endereço',
  privacidade: 'Privacidade',
  administracao: 'Só a Administração',
  biografia: 'Biografia pública',
};

export const rotuloParte = 'm-0 text-xs font-extrabold uppercase tracking-[0.12em] text-[#8a6a1f]';

function IconeCaneta() {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

/** A canetinha: 36 px, sempre no fim da linha do título da parte. */
export function Canetinha({
  edicao,
  parte,
  clara = false,
}: {
  edicao: EdicaoDoPerfil | undefined;
  parte: ParteDoPerfil;
  clara?: boolean;
}) {
  if (!edicao?.partes.includes(parte) || edicao.aberta === parte) return null;
  return (
    <Link
      href={`?editar=${parte}`}
      scroll={false}
      aria-label={`Editar ${TITULO_DA_PARTE[parte].toLowerCase()}`}
      title={`Editar ${TITULO_DA_PARTE[parte].toLowerCase()}`}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
        clara
          ? 'border-white bg-[#c9a54a] text-[#0b1f3a] shadow'
          : 'border-[#d8c98f] bg-[#fffdf7] text-[#8a6a1f] hover:border-[#0b1f3a] hover:text-[#0b1f3a]'
      }`}
    >
      <IconeCaneta />
    </Link>
  );
}

function hrefDoValor(rotulo: string, valor: string): string | null {
  if (/^WhatsApp/.test(rotulo)) return whatsappHref(valor);
  if (rotulo === 'Telefone') return `tel:${valor.replace(/[^\d+]/g, '')}`;
  if (rotulo === 'E-mail') return `mailto:${valor}`;
  if (/^Instagram( antigo)?$/.test(rotulo)) return instagramHref(valor);
  if (/^(Facebook|LinkedIn|Currículo Lattes|Site)/.test(rotulo) && /^https?:\/\//.test(valor))
    return valor;
  return null;
}

/** Linhas do cadastro em duas colunas; o que falta vira uma frase só, no fim. */
export function LinhasDoCadastro({
  linhas,
  quem,
}: {
  linhas: LinhaDoCadastro[];
  quem: EdicaoDoPerfil['quem'];
}) {
  const cheias = linhas.filter((l) => l.valor);
  const vazias = linhas.filter((l) => !l.valor && !l.opcional);
  const opcionais = linhas.filter((l) => !l.valor && l.opcional);
  return (
    <div className="grid gap-2.5 rounded-2xl border border-dashed border-[#d8c98f] bg-[#fffdf7] p-4">
      {cheias.length > 0 ? (
        <dl className="m-0 grid min-w-0 gap-x-5 gap-y-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr))]">
          {cheias.map((l, i) => {
            const href = hrefDoValor(l.rotulo, l.valor!);
            return (
              <div key={`${l.rotulo}-${i}`} className="min-w-0">
                <dt className="text-xs text-[#5b6472]">{l.rotulo}</dt>
                <dd className="m-0 text-[15px] font-bold leading-snug text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith('http') ? '_blank' : undefined}
                      rel={href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="text-[#8a6a1f] underline-offset-2 hover:underline"
                    >
                      {l.valor}
                    </a>
                  ) : (
                    l.valor
                  )}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
      {vazias.length > 0 ? (
        <p className="m-0 text-[13px] font-bold text-amber-800">
          Falta informar: {vazias.map((l) => l.rotulo).join(', ')}
        </p>
      ) : null}
      {opcionais.length > 0 ? (
        <p className="m-0 text-[13px] text-[#5b6472]">
          Opcional, em branco: {opcionais.map((l) => l.rotulo).join(', ')}
        </p>
      ) : null}
      <p className="m-0 text-xs text-[#687386]">
        {quem === 'gestao'
          ? 'Visível para a Gestão. Os Irmãos veem só o autorizado na Privacidade.'
          : 'Só você e a Gestão veem este quadro.'}
      </p>
    </div>
  );
}

/**
 * Uma parte do perfil: título, canetinha no fim da linha, conteúdo e, quando
 * aberta, o formulário no mesmo lugar. Para quem só visita, é título e
 * conteúdo, sem nada a mais.
 */
export function Parte({
  edicao,
  parte,
  titulo,
  children,
  jaMostrados = [],
}: {
  edicao: EdicaoDoPerfil | undefined;
  parte: ParteDoPerfil;
  titulo?: string;
  children?: ReactNode;
  /** Rótulos que o conteúdo já mostra: preenchidos, não se repetem no quadro. */
  jaMostrados?: string[];
}) {
  const aberta = edicao?.aberta === parte;
  const linhas = edicao?.dados[parte]?.filter((l) => !l.valor || !jaMostrados.includes(l.rotulo));
  const nome = titulo ?? TITULO_DA_PARTE[parte];
  if (!edicao && !children) return null;
  return (
    // div, não section: o layout do Portal dá margem interna à primeira section
    // de cada bloco no celular, e as partes ficariam desalinhadas.
    <div
      id={`parte-${parte}`}
      role="region"
      aria-label={nome}
      className={`grid min-w-0 scroll-mt-28 grid-cols-[minmax(0,1fr)] gap-3 ${
        aberta ? 'col-span-full rounded-3xl border-2 border-[#c9a54a] bg-[#fbf7ec] p-3 sm:p-4' : ''
      }`}
    >
      <div className="flex min-h-9 items-center justify-between gap-3">
        <h3 className={rotuloParte}>{aberta ? `Editando: ${nome}` : nome}</h3>
        {aberta ? <ConcluirEdicao parte={parte} /> : <Canetinha edicao={edicao} parte={parte} />}
      </div>
      {aberta ? (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          {edicao?.editor}
          <div>
            <ConcluirEdicao parte={parte} />
          </div>
        </div>
      ) : (
        <>
          {children}
          {linhas?.length ? <LinhasDoCadastro linhas={linhas} quem={edicao!.quem} /> : null}
        </>
      )}
    </div>
  );
}
