import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { ContactForm } from '@/modules/public-site/components/contact-form';
import { Eyebrow, PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Contato',
  description: 'Contato institucional com a Loja Maçônica Verdadeira Luz nº 06, em Rio Verde (GO).',
};

export default async function SiteContatoPage() {
  const conteudo = await loadSiteConteudo();
  const c = conteudo.contato;
  const mapa = `https://www.google.com/maps?q=${encodeURIComponent(c.endereco)}&output=embed`;
  const cartoes = [
    c.whatsapp
      ? { t: 'WhatsApp', v: c.telefone, l: 'Abrir conversa', h: `https://wa.me/${c.whatsapp}` }
      : null,
    c.email ? { t: 'E-mail', v: c.email, l: 'Escrever', h: `mailto:${c.email}` } : null,
    { t: 'Reuniões', v: c.reunioes, l: 'Ver próxima sessão', h: '/inicio' },
    { t: 'Endereço', v: c.endereco, l: 'Como chegar', h: c.mapaUrl || mapa },
  ].filter((x): x is NonNullable<typeof x> => x !== null);
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Contato"
        etiqueta="Fale conosco"
        titulo="Contato"
        resumo={c.aviso.split('. Solicitações')[0] + '.'}
      />
      <section className="wrap sec">
        <div className="g4" style={{ marginBottom: 40 }}>
          {cartoes.map((x) => (
            <div key={x.t} className="info">
              <Eyebrow>{x.t}</Eyebrow>
              <strong>{x.v}</strong>
              {x.h.startsWith('/') ? (
                <Link href={x.h} className="more" style={{ fontSize: 14 }}>
                  {x.l} →
                </Link>
              ) : (
                <a
                  href={x.h}
                  className="more"
                  style={{ fontSize: 14 }}
                  rel="noopener"
                  target="_blank"
                >
                  {x.l} →
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="g2" style={{ alignItems: 'start' }}>
          <ContactForm whatsapp={c.whatsapp} email={c.email} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18, minWidth: 0 }}>
            <iframe
              title={`Mapa: ${c.endereco}`}
              src={mapa}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              style={{
                width: '100%',
                aspectRatio: '4 / 3',
                border: 0,
                borderRadius: 16,
                background: 'var(--sand)',
              }}
            />
            <div
              style={{
                padding: 22,
                background: 'var(--navy)',
                color: '#efe6cf',
                borderRadius: 14,
                lineHeight: 1.6,
              }}
            >
              <strong style={{ color: 'var(--gold-l)' }}>Atenção.</strong> Solicitações de admissão
              à Ordem não são tratadas por este canal.
            </div>
            {c.cnpj ? (
              <span style={{ fontSize: 13, color: 'var(--soft)' }}>
                {c.nomeOficial} · CNPJ {c.cnpj}
              </span>
            ) : null}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
