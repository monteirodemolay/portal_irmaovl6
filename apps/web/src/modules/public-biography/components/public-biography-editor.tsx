'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import type { PublicBiographyVisibility } from '@vl6/domain';
import type { PublicBiographyActionState } from '../actions/public-biography-actions';

export interface PublicBiographyEditorValues {
  mostrar: PublicBiographyVisibility;
  abertura: string;
  cidadeNatal: string;
  lemaGestao: string;
  marcoGestao: string;
  realizacoes: string;
  servicosComunidade: string;
  obras: string;
  quemSou: string;
  gestaoDeixou: string;
  palavraFutura: string;
  memoriaTexto: string;
  memoriaFrase: string;
  memoriaAutor: string;
  memoriaParentesco: string;
  memoriaNomes: string;
  fontes: string;
  publicada: boolean;
  /** O site mostra o texto inicial da Loja até alguém salvar aqui. */
  textoDaLoja: boolean;
  atualizadaEm: string | null;
  slug: string | null;
}

const cartao = 'min-w-0 rounded-3xl border border-[#e7dfca] bg-white p-5 sm:p-6';
const subtitulo = 'font-display m-0 text-2xl font-bold leading-tight text-[#0b1f3a]';
const ajuda = 'm-0 mt-1 text-sm leading-relaxed text-[#5b687d]';
const rotulo = 'mb-1 block text-sm font-extrabold text-[#0b1f3a]';
const campo =
  'w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-4 py-3 text-base text-[#0b1f3a] placeholder:text-[#6b7487] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';
const primario =
  'inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#0b1f3a] px-5 text-[15px] font-extrabold text-white hover:bg-[#12294d] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';
const secundario =
  'inline-flex min-h-12 items-center justify-center rounded-2xl border border-[#e7dfca] bg-white px-5 text-[15px] font-extrabold text-[#0b1f3a] hover:border-[#c9a24a] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';

/** Partes da biografia, na ordem da página do Irmão no Site. */
function partesDe(
  falecido: boolean,
): Array<{ nome: keyof PublicBiographyVisibility; label: string; detalhe: string }> {
  return [
    { nome: 'datas', label: 'Datas e cidade natal', detalhe: 'Nascimento, partida e cidade.' },
    {
      nome: 'loja',
      label: 'O que fez pela Loja',
      detalhe: 'Lema, realizações e as notícias marcadas como marco ou homenagem.',
    },
    {
      nome: 'maconica',
      label: 'Trajetória maçônica',
      detalhe: 'Ano e Loja de iniciação, Companheiro, Mestre, títulos e honrarias.',
    },
    { nome: 'filosofico', label: 'Graus filosóficos', detalhe: 'O que está no perfil.' },
    { nome: 'formacao', label: 'Formação', detalhe: 'Cursos e certificados do perfil.' },
    { nome: 'trabalho', label: 'Vida profissional', detalhe: 'Onde trabalhou, do perfil.' },
    { nome: 'vida', label: 'Vida profana', detalhe: 'Profissão, comunidade e obras.' },
    { nome: 'lattes', label: 'Currículo Lattes', detalhe: 'Botão que abre o currículo no CNPq.' },
    { nome: 'publicacoes', label: 'Publicações', detalhe: 'Artigos, livros e peças aprovadas.' },
    { nome: 'instituicoes', label: 'Instituições', detalhe: 'Entidades de que participa.' },
    {
      nome: 'palavras',
      label: falecido ? 'Memória da família' : 'Em minhas palavras',
      detalhe: falecido ? 'O texto da família ou da Loja.' : 'As três perguntas abaixo.',
    },
    {
      nome: 'familia',
      label: 'Família',
      detalhe: falecido
        ? 'Só os nomes que a família aceitou mostrar.'
        : 'Nome da esposa e dos filhos, do cadastro.',
    },
  ];
}

/** As chaves, todas ligadas de início, e o resumo do que o visitante verá. */
function OQueMostrar({
  valores,
  falecido,
}: {
  valores: PublicBiographyVisibility;
  falecido: boolean;
}) {
  const partes = partesDe(falecido);
  const [ligadas, setLigadas] = useState(valores);
  return (
    <section className={cartao}>
      <h2 className={subtitulo}>O que mostrar</h2>
      <p className={ajuda}>
        Tudo já vem ligado. Desligue o que não deve aparecer. O que está vazio no perfil não
        aparece, e telefone, endereço e documentos nunca saem do Portal.
      </p>
      <div className="mt-2">
        {partes.map((parte) => (
          <Chave
            key={parte.nome}
            {...parte}
            ligada={ligadas[parte.nome]}
            onChange={(ligada) => setLigadas((atual) => ({ ...atual, [parte.nome]: ligada }))}
          />
        ))}
      </div>
      <p className="m-0 mt-4 rounded-2xl bg-[#f3ead2] p-4 text-[15px] text-[#0b1f3a]" role="status">
        <strong className="block">O visitante verá</strong>
        {[
          'Nome, foto, cargos e Gestões',
          'Texto de abertura',
          ...partes.filter((parte) => ligadas[parte.nome]).map((parte) => parte.label),
        ].join(', ')}
        .
      </p>
    </section>
  );
}

function Chave({
  nome,
  label,
  detalhe,
  ligada,
  onChange,
}: {
  nome: string;
  label: string;
  detalhe: string;
  ligada: boolean;
  onChange: (ligada: boolean) => void;
}) {
  return (
    <label className="flex min-h-12 cursor-pointer items-start justify-between gap-4 border-b border-[#efe7d3] py-3 last:border-b-0">
      <span>
        <span className="block text-[15px] font-extrabold text-[#0b1f3a]">{label}</span>
        <span className="block text-sm text-[#5b687d]">{detalhe}</span>
      </span>
      <input
        type="checkbox"
        name={`mostrar_${nome}`}
        checked={ligada}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-6 w-6 shrink-0 accent-[#0b1f3a]"
      />
    </label>
  );
}

function Texto({
  nome,
  label,
  valor,
  max,
  linhas = 3,
  placeholder,
}: {
  nome: string;
  label: string;
  valor: string;
  max: number;
  linhas?: number;
  placeholder?: string;
}) {
  const [conteudo, setConteudo] = useState(valor);
  return (
    <div className="mt-4">
      <label htmlFor={`bio-${nome}`} className={rotulo}>
        {label}
      </label>
      {linhas > 1 ? (
        <textarea
          id={`bio-${nome}`}
          name={nome}
          rows={linhas}
          maxLength={max}
          value={conteudo}
          placeholder={placeholder}
          onChange={(event) => setConteudo(event.target.value)}
          className={campo}
        />
      ) : (
        <input
          id={`bio-${nome}`}
          name={nome}
          maxLength={max}
          value={conteudo}
          placeholder={placeholder}
          onChange={(event) => setConteudo(event.target.value)}
          className={`${campo} min-h-12`}
        />
      )}
      {max <= 600 || linhas > 1 ? (
        <p className="m-0 mt-1 text-right text-xs text-[#6b7487]">
          {conteudo.length} de {max}
        </p>
      ) : null}
    </div>
  );
}

function Botoes({ publicar }: { publicar: string }) {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap gap-3">
      <button type="submit" name="publicar" value="1" className={primario} disabled={pending}>
        {pending ? 'Salvando…' : publicar}
      </button>
      <button type="submit" name="publicar" value="0" className={secundario} disabled={pending}>
        Salvar como rascunho
      </button>
    </div>
  );
}

/**
 * Biografia pública, padronizada (mock-up aprovado por Luís em 20/12/2026).
 * O mesmo formulário serve ao Irmão no Editar perfil e à Administração na
 * ficha única; só a Administração vê a Memória (de quem partiu).
 */
export function PublicBiographyEditor({
  valores,
  modo,
  falecido,
  action,
}: {
  valores: PublicBiographyEditorValues;
  modo: 'irmao' | 'administracao';
  falecido: boolean;
  action: (
    state: PublicBiographyActionState,
    formData: FormData,
  ) => Promise<PublicBiographyActionState>;
}) {
  const [state, formAction] = useActionState<PublicBiographyActionState, FormData>(action, {
    error: null,
  });
  const v = valores;
  const enderecoPublico = `https://www.vl6.com.br/ex-veneraveis/${v.slug ?? ''}`;

  return (
    <form action={formAction} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <section className={cartao}>
        <h2 className={subtitulo}>Texto de abertura</h2>
        <p className={ajuda}>
          {modo === 'irmao'
            ? 'A Loja prepara o texto com você. Leia e mude o que quiser antes de autorizar.'
            : falecido
              ? 'Quem foi o Irmão, em poucos parágrafos. É a primeira coisa que o visitante lê.'
              : 'Prepare o texto com o Irmão e salve como rascunho: ele lê, ajusta e autoriza no perfil dele.'}
        </p>
        <Texto
          nome="abertura"
          label={falecido ? 'Quem foi' : 'Quem é'}
          valor={v.abertura}
          max={5000}
          linhas={8}
          placeholder="De onde veio, o que faz, como chegou à Maçonaria e o que a Loja deve a ele."
        />
      </section>

      <OQueMostrar valores={v.mostrar} falecido={falecido} />

      <section className={cartao}>
        <h2 className={subtitulo}>O que fez pela Loja</h2>
        <p className={ajuda}>
          {modo === 'irmao'
            ? 'A Secretaria ou a Administração podem completar e conferir com as atas.'
            : 'Confira com as atas antes de publicar.'}
        </p>
        <Texto nome="lemaGestao" label="Lema da Gestão" valor={v.lemaGestao} max={200} linhas={1} />
        <Texto
          nome="marcoGestao"
          label="Marco principal da Gestão, em uma frase"
          valor={v.marcoGestao}
          max={200}
          linhas={1}
          placeholder="Ex.: Reforma do telhado e da fachada do Templo."
        />
        <Texto
          nome="realizacoes"
          label="Realizações (uma por linha)"
          valor={v.realizacoes}
          max={2000}
          linhas={5}
          placeholder="Obras, campanhas sociais, eventos, conquistas da Loja"
        />
      </section>

      <section className={cartao}>
        <h2 className={subtitulo}>Vida profana</h2>
        <p className={ajuda}>
          Profissão, cursos e trabalhos vêm do perfil. Aqui entra o que é só da biografia.
        </p>
        <Texto
          nome="cidadeNatal"
          label="Cidade natal"
          valor={v.cidadeNatal}
          max={200}
          linhas={1}
          placeholder="Ex.: Rio Verde, GO"
        />
        <Texto
          nome="servicosComunidade"
          label="Serviços à comunidade"
          valor={v.servicosComunidade}
          max={2000}
          linhas={3}
          placeholder="Associações, clubes, conselhos, cargos públicos, voluntariado"
        />
        <Texto
          nome="obras"
          label="Obras, livros, projetos e prêmios"
          valor={v.obras}
          max={2000}
          linhas={3}
        />
      </section>

      {!falecido ? (
        <section className={cartao}>
          <h2 className={subtitulo}>Em minhas palavras</h2>
          <p className={ajuda}>Três perguntas iguais para todos, até 600 letras cada.</p>
          <Texto nome="quemSou" label="Quem sou eu" valor={v.quemSou} max={600} linhas={4} />
          <Texto
            nome="gestaoDeixou"
            label="O que a minha Gestão deixou"
            valor={v.gestaoDeixou}
            max={600}
            linhas={4}
          />
          <Texto
            nome="palavraFutura"
            label="Uma palavra para quem vem depois"
            valor={v.palavraFutura}
            max={600}
            linhas={4}
          />
        </section>
      ) : null}

      {modo === 'administracao' ? (
        <section className={cartao}>
          <h2 className={subtitulo}>
            Memória {falecido ? 'da família' : '(para quando ele partir)'}
          </h2>
          <p className={ajuda}>
            A família pode escrever pelo link abaixo, ou a Administração escreve aqui. Sem nome de
            quem escreveu, o site assina como &quot;Texto da Loja&quot;.
          </p>
          <Texto
            nome="memoriaTexto"
            label="Biografia"
            valor={v.memoriaTexto}
            max={5000}
            linhas={6}
          />
          <Texto
            nome="memoriaFrase"
            label="Uma frase que ele dizia"
            valor={v.memoriaFrase}
            max={200}
            linhas={1}
          />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Texto
              nome="memoriaAutor"
              label="Quem escreveu"
              valor={v.memoriaAutor}
              max={200}
              linhas={1}
            />
            <Texto
              nome="memoriaParentesco"
              label="Parentesco"
              valor={v.memoriaParentesco}
              max={200}
              linhas={1}
            />
          </div>
          <Texto
            nome="memoriaNomes"
            label="Nomes de familiares que podem aparecer"
            valor={v.memoriaNomes}
            max={400}
            linhas={1}
          />
        </section>
      ) : null}

      <section className={cartao}>
        <h2 className={subtitulo}>Fontes</h2>
        <p className={ajuda}>
          De onde veio cada informação. Aparece em letra pequena no fim da página.
        </p>
        <Texto
          nome="fontes"
          label="Fontes"
          valor={v.fontes}
          max={2000}
          linhas={2}
          placeholder="Ex.: Ata de 12/03/2015; jornal O Popular; depoimento da família"
        />
      </section>

      <section className={cartao}>
        <p className="m-0 text-[15px] text-[#43536b]">
          {v.publicada
            ? 'Situação: Publicado no site.'
            : v.textoDaLoja
              ? 'Situação: no site está só o texto da Loja, acima. Ao salvar aqui, vale o que for salvo; em rascunho, o texto sai do site.'
              : falecido
                ? 'Situação: Rascunho. Os textos não aparecem no site; a trajetória do cadastro, sim.'
                : 'Situação: Rascunho, ainda não aparece no site.'}
          {v.atualizadaEm ? ` Última mudança em ${v.atualizadaEm}, registrada na Auditoria.` : ''}
        </p>
        {v.slug && v.publicada ? (
          <p className="m-0 mt-1 text-sm text-[#43536b]">
            Endereço:{' '}
            <a
              href={enderecoPublico}
              target="_blank"
              rel="noreferrer"
              className="font-bold text-[#8a6d12] underline [overflow-wrap:anywhere]"
            >
              {enderecoPublico.replace('https://', '')}
            </a>
          </p>
        ) : null}
        <div className="mt-4">
          <Botoes
            publicar={
              modo === 'irmao'
                ? 'Autorizar e publicar'
                : falecido
                  ? 'Salvar e publicar'
                  : 'Publicar, com a autorização do Irmão'
            }
          />
        </div>
        {state.error ? (
          <p className="m-0 mt-3 text-sm font-bold text-red-700">{state.error}</p>
        ) : null}
        {state.success ? (
          <p className="m-0 mt-3 text-sm font-bold text-[#2f6b3a]">{state.success}</p>
        ) : null}
      </section>
    </form>
  );
}
