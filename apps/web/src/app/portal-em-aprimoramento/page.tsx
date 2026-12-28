import Link from '@/components/link';

export const metadata = { title: 'Portal do Irmão · Verdadeira Luz nº 06' };

const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

export default function PortalEmAprimoramentoPage() {
  return (
    <main className="min-h-[calc(100vh-76px)] bg-[#fffdf7] px-[max(16px,5%)] py-10 text-[#0b1f3a]">
      <section className="mx-auto max-w-2xl rounded-[2rem] border border-[#e7dfca] bg-white p-6 text-center shadow-[0_24px_60px_rgba(11,31,58,0.12)] sm:p-10">
        <img
          src={BRASAO_URL}
          alt="Brasão da Verdadeira Luz nº 06"
          className="mx-auto h-24 w-24 object-contain"
        />
        <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-[#8a6d12]">
          Loja Maçônica Verdadeira Luz nº 06
        </p>
        <h1 className="font-display mt-2 text-4xl font-bold leading-tight">
          Portal do Irmão em aprimoramento
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#43536b]">
          Estamos organizando o Portal do Irmão com cuidado, para guardar a história da Loja e
          facilitar a vida de cada Irmão. O acesso fechado volta assim que a conferência estiver
          concluída.
        </p>
        <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-[#43536b]">
          O Site da Loja continua disponível normalmente, com notícias, a Palavra do Venerável,
          Gestões, História e contato.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <a
            href="https://www.vl6.com.br/"
            className="inline-flex min-h-12 items-center rounded-full bg-[#0b1f3a] px-6 font-extrabold text-[#f3d98b]"
          >
            Visitar o Site VL6
          </a>
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center rounded-full border border-[#e7dfca] px-6 font-extrabold text-[#0b1f3a]"
          >
            Voltar ao login
          </Link>
        </div>
      </section>
    </main>
  );
}
