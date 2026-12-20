import type { Metadata } from 'next';
import { CONTATO } from '@/modules/public-home/lib/institutional-content';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Contato · Verdadeira Luz nº 06' };

const MAPA_HREF =
  'https://www.google.com/maps/search/?api=1&query=Rua+Raul+Seabra%2C+71%2C+Centro%2C+Rio+Verde%2C+GO';

/**
 * Contato no modelo. WhatsApp público aprovado por Luís. O formulário
 * vai para o Venerável Mestre em exercício e para arls006@gleg.org.br,
 * sem expor e-mail pessoal: o envio abre o aplicativo de e-mail do
 * visitante, sem coletar dados no site.
 */
export default function PublicContatoPage() {
  const canais = [
    {
      titulo: 'WhatsApp',
      valor: CONTATO.telefone,
      href: CONTATO.whatsappHref,
      acao: 'Abrir conversa →',
      externo: true,
    },
    {
      titulo: 'E-mail',
      valor: CONTATO.email,
      href: `mailto:${CONTATO.email}`,
      acao: 'Escrever →',
      externo: false,
    },
    {
      titulo: 'Reuniões',
      valor: 'Segundas, às 20h',
      href: '/inicio/gestao',
      acao: 'Conheça a Gestão →',
      externo: false,
    },
    {
      titulo: 'Endereço',
      valor: 'Rua Raul Seabra, 71, Centro',
      href: MAPA_HREF,
      acao: 'Como chegar →',
      externo: true,
    },
  ];

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Contato"
        eyebrow="Fale conosco"
        titulo="Contato institucional"
        resumo="Canais oficiais da Loja Maçônica Verdadeira Luz nº 06, em Rio Verde, Goiás."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <ul className="vl6-c4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {canais.map((canal) => (
              <li key={canal.titulo} className="vl6-card vl6-lift min-w-0 p-7">
                <p className="vl6-meta">{canal.titulo}</p>
                <p className="vl6-h3 mt-3" style={{ fontSize: 21, overflowWrap: 'anywhere' }}>
                  {canal.valor}
                </p>
                <a
                  href={canal.href}
                  {...(canal.externo ? { target: '_blank', rel: 'noreferrer' } : {})}
                  className="mt-5 inline-block font-bold text-[#9a7424]"
                >
                  {canal.acao}
                </a>
              </li>
            ))}
          </ul>

          <div className="vl6-c2 mt-14" style={{ alignItems: 'start' }}>
            <form data-contato="formulario" aria-describedby="formulario-aviso" className="vl6-card p-8" action="mailto:arls006@gleg.org.br?subject=Contato%20pelo%20Portal%20VL6%20%E2%80%94%20Vener%C3%A1vel%20Mestre%20em%20exerc%C3%ADcio" method="post" encType="text/plain">
              <p className="vl6-eyebrow">Envie uma mensagem</p>
              <h2 className="vl6-h2" style={{ fontSize: 34 }}>
                Formulário de contato
              </h2>
              <p id="formulario-aviso" className="vl6-lead" style={{ marginTop: 14 }}>
                A mensagem vai para o Venerável Mestre em exercício, pelo e-mail oficial
                arls006@gleg.org.br. Ao enviar, seu aplicativo de e-mail abre com tudo
                preenchido; nada fica guardado neste site.
              </p>
              <div className="mt-8 grid gap-5">
                <div>
                  <label className="vl6-label" htmlFor="contato-nome">Nome</label>
                  <input id="contato-nome" name="nome" required className="vl6-input" autoComplete="name" />
                </div>
                <div>
                  <label className="vl6-label" htmlFor="contato-email">E-mail</label>
                  <input id="contato-email" name="email" required type="email" className="vl6-input" autoComplete="email" />
                </div>
                <div>
                  <label className="vl6-label" htmlFor="contato-assunto">Assunto</label>
                  <select id="contato-assunto" name="assunto" className="vl6-input" defaultValue="Informações institucionais">
                    <option>Informações institucionais</option>
                    <option>Eventos</option>
                    <option>Ações sociais</option>
                    <option>Imprensa</option>
                  </select>
                </div>
                <div>
                  <label className="vl6-label" htmlFor="contato-mensagem">Mensagem</label>
                  <textarea id="contato-mensagem" name="mensagem" required className="vl6-input" rows={5} />
                </div>
                <label className="flex items-start gap-3 text-sm leading-relaxed text-[#4a4c5c]">
                  <input type="checkbox" className="mt-1" />
                  Concordo que a Loja use meus dados só para responder a esta mensagem.
                </label>
                <button type="submit" className="vl6-btn">
                  Enviar mensagem
                </button>
              </div>
            </form>

            <div className="grid gap-6">
              <a
                href={MAPA_HREF}
                target="_blank"
                rel="noreferrer"
                className="vl6-card vl6-lift block p-8"
                aria-label="Como chegar: Rua Raul Seabra, 71, Centro, Rio Verde"
              >
                <p className="vl6-meta">Como chegar</p>
                <p className="vl6-h3 mt-3">Rua Raul Seabra, 71, Centro</p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4c5c]">
                  Rio Verde, GO · 75.901-300. Toque para abrir o mapa e traçar a rota até o
                  Templo Ivan Damasceno.
                </p>
                <span className="mt-5 block font-bold text-[#9a7424]">Abrir no mapa →</span>
              </a>
              <div className="vl6-azul rounded-2xl p-8">
                <p className="vl6-eyebrow">Atenção</p>
                <p className="mt-4 text-[16px] leading-relaxed text-[#efe6cf]">{CONTATO.aviso}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
