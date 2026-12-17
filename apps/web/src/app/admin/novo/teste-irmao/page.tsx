import Link from 'next/link';
import { requireSession } from '@/lib/auth/require-session';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Visão teste do Irmão · Verdadeira Luz nº 06' };

// Rota teste temporária, autorizada por Luís em 17/12/2026.
// Usuário fictício completo, somente para conferir o que o Irmão vê.
// Nenhum dado é gravado no banco, ninguém é notificado e nada é
// publicado. Apagar esta rota quando Luís mandar.

const card =
  'rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const selo =
  'inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]';
const titulo = 'font-display text-2xl font-bold leading-tight text-[#0b1f3a]';
const texto = 'mt-2 text-[15px] leading-relaxed text-[#43536b]';

const AGENDA = [
  ['Segunda, 25 de janeiro de 2027', 'Sessão de retorno dos trabalhos', 'Presença confirmada'],
  ['Segunda, 1º de fevereiro de 2027', 'Sessão ordinária', 'Confirmar presença'],
] as const;

const HONRARIAS = [
  'Certificado de frequência exemplar, Gestão 2025/2026',
  'Reconhecimento por apoio à Biblioteca da Loja',
  'Participação na Confraternização da família Verdadeira Luz',
] as const;

const CAMINHO = [
  ['Iniciação', 'Evento vinculado, presença e fotografias guardadas'],
  ['Elevação a Companheiro', 'Gestão da época, cargos e Irmãos presentes vinculados'],
  ['Biblioteca', 'Dois livros em leitura, devolução acompanhada'],
  ['Conhecimento', 'Materiais do grau de Companheiro, conforme permissão'],
] as const;

export default async function VisaoTesteIrmaoPage() {
  await requireSession();

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-[2rem] bg-[#0b1f3a] p-6 text-white shadow-[0_24px_60px_rgba(11,31,58,0.28)] sm:p-10">
        <span className={selo}>Usuário teste · dados fictícios</span>
        <div className="mt-6 flex flex-wrap items-center gap-5">
          <div
            aria-hidden="true"
            className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-[#c9a227] bg-[#f7f1df] font-display text-4xl font-bold text-[#0b1f3a]"
          >
            RT
          </div>
          <div className="min-w-[220px] flex-1">
            <p className="m-0 text-sm font-bold uppercase tracking-[0.18em] text-[#f3d98b]">
              Portal do Irmão
            </p>
            <h1 className="font-display m-0 mt-1 text-4xl font-bold leading-tight sm:text-5xl">
              Ir. Rafael Teste
            </h1>
            <p className="m-0 mt-2 text-base text-[#dbe4f2]">
              Companheiro Maçom · Gestão 2026/2027 · Fortalecendo Laços,
              Construindo o Futuro
            </p>
          </div>
        </div>
        <p className="mt-6 max-w-3xl text-base leading-relaxed text-[#dbe4f2]">
          Assim o Irmão vê o Portal: perfil vivo, agenda, avisos importantes,
          Palavra do Venerável, Biblioteca, Conhecimento do seu grau, empresa,
          família, legado e memória, tudo vinculado e fácil no celular.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/palavra-do-veneravel/publicar"
            className="inline-flex min-h-12 items-center rounded-full bg-[#c9a227] px-5 font-extrabold text-[#0b1f3a]"
          >
            Palavra do Venerável
          </Link>
          <Link
            href="#agenda"
            className="inline-flex min-h-12 items-center rounded-full border border-white/40 px-5 font-extrabold text-white"
          >
            Ver agenda e avisos
          </Link>
        </div>
      </section>

      <section id="agenda" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}>Agenda</span>
          <h2 className={`${titulo} mt-3`}>Próximas sessões</h2>
          {AGENDA.map(([data, nome, estado]) => (
            <div key={data} className="mt-4 rounded-2xl bg-[#f7f1df] p-4">
              <strong className="text-[#0b1f3a]">{nome}</strong>
              <p className={texto}>{data}</p>
              <p className="mt-1 font-bold text-[#8a6d12]">{estado}</p>
            </div>
          ))}
        </article>

        <article className={card}>
          <span className={selo}>Avisos importantes</span>
          <h2 className={`${titulo} mt-3`}>Só o que importa</h2>
          <p className={texto}>
            Retorno dos trabalhos em janeiro, livro da Biblioteca com devolução
            próxima e Palavra nova do Venerável. Informativo comum fica
            silencioso, sem notificação repetida.
          </p>
          <p className={texto}>
            Cada Irmão configura o que quer receber. Pendência chama,
            informativo espera na caixa.
          </p>
        </article>
      </section>

      <section id="perfil" className="grid scroll-mt-20 gap-4 md:grid-cols-3">
        <article className={card}>
          <span className={selo}>Meu perfil</span>
          <h2 className={`${titulo} mt-3`}>Apresentação</h2>
          <p className={texto}>
            Irmão fictício criado para conferência visual. Apresentação, dados
            cadastrais, contato e redes aparecem conforme a privacidade que o
            próprio Irmão escolheu.
          </p>
        </article>
        <article className={card}>
          <span className={selo}>Honrarias</span>
          <h2 className={`${titulo} mt-3`}>Galeria de Honra</h2>
          <ul className="mt-3 grid gap-2 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {HONRARIAS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
        <article className={card}>
          <span className={selo}>Privacidade</span>
          <h2 className={`${titulo} mt-3`}>Visibilidade</h2>
          <p className={texto}>
            Contato fora da permissão não aparece, não entra na busca e não
            aparece em vínculo de empresa.
          </p>
        </article>
      </section>

      <section id="caminho" className={`${card} scroll-mt-20`}>
        <span className={selo}>Caminho na Loja</span>
        <h2 className={`${titulo} mt-3`}>Tudo vinculado ao perfil</h2>
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          {CAMINHO.map(([nome, detalhe]) => (
            <div key={nome} className="rounded-2xl border border-[#e7dfca] p-4">
              <strong className="text-[#0b1f3a]">{nome}</strong>
              <p className={texto}>{detalhe}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="negocios" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}>Meus Negócios</span>
          <h2 className={`${titulo} mt-3`}>Empresa do Irmão</h2>
          <p className={texto}>
            Rafael Teste Soluções, empresa fictícia. Mostra o que faz, o que
            vende e possibilidades de negócio entre Irmãos.
          </p>
          <p className={texto}>
            Vínculo em grande corporação também pode ser cadastrado e removido
            quando o Irmão dela sair, sem apagar a história anterior.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-[#f7f1df] px-4 py-2 font-bold text-[#0b1f3a]">Editar</span>
            <span className="rounded-full bg-[#f7f1df] px-4 py-2 font-bold text-[#0b1f3a]">Remover vínculo</span>
          </div>
        </article>

        <article id="biblioteca" className={`${card} scroll-mt-20`}>
          <span className={selo}>Biblioteca e Conhecimento</span>
          <h2 className={`${titulo} mt-3`}>Livros e formação</h2>
          <p className={texto}>
            Biblioteca física e virtual visível, empréstimos e prazos do
            próprio Irmão, busca por título e autor.
          </p>
          <p className={texto}>
            Conhecimento somente do grau do Irmão, com download quando
            autorizado. Cartas pessoais guardadas na área fechada.
          </p>
        </article>
      </section>

      <section id="familia" className="grid scroll-mt-20 gap-4 md:grid-cols-2">
        <article className={card}>
          <span className={selo}>Família e legado</span>
          <h2 className={`${titulo} mt-3`}>Vínculos que contam a história</h2>
          <p className={texto}>
            Família, Irmãos Gêmeos fictícios, padrinho, Gestão, cargo, empresa,
            eventos e fotografias ligados somente quando o vínculo estiver
            cadastrado e confirmado.
          </p>
          <p className={texto}>
            Constelação de Memórias reúne pessoas, fotos e acontecimentos sem
            transformar lembrança em cadastro frio.
          </p>
        </article>

        <article className="rounded-3xl border border-[#c9a227]/50 bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)]">
          <span className={selo}>In Memoriam · fictício</span>
          <h2 className="font-display mt-3 text-2xl font-bold leading-tight">
            Ir. Joaquim Teste, memória preservada
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
            Se um Irmão falecer, o acesso dele é convertido em In Memoriam:
            login desativado, sem área logada e sem notificação. O perfil vira
            memória respeitosa, com história, honrarias, Gestão, família,
            legado, fotos e vínculos.
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
            A empresa dele permanece ativa somente como registro histórico
            vinculado, para verificação do passado, com selo histórico quando
            aplicável. Sem login dele, sem contato ativo presumido e sem
            notificação.
          </p>
          <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f2]">
            Conversão reversível somente por Administração autorizada, com
            auditoria de quem converteu, quando e por qual registro.
          </p>
        </article>
      </section>

      <section className={card}>
        <span className={selo}>Conferência</span>
        <h2 className={`${titulo} mt-3`}>Rota teste temporária</h2>
        <p className={texto}>
          Nenhum dado desta página foi gravado no banco, ninguém foi notificado
          e nada foi publicado. Quando Luís mandar, apagamos a rota teste e o
          arquivo de conferência.
        </p>
      </section>
    </div>
  );
}
