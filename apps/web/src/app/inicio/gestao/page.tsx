import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { GESTAO_LEMA } from '@/modules/public-home/lib/institutional-content';
import type { PublicBoardSeat } from '@/modules/public-home/lib/public-home';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import {
  PublicComissoes,
  PublicGestoesPassadasLink,
} from '@/modules/public-home/components/public-gestao';

export const metadata: Metadata = { title: 'Gestão 2026/2027 · Verdadeira Luz nº 06' };

function SeatCard({ seat, destaque = false }: { seat: PublicBoardSeat; destaque?: boolean }) {
  return (
    <li className="vl6-card vl6-lift min-w-0 overflow-hidden">
      {seat.fotoUrl ? (
        <img src={seat.fotoUrl} alt={`Foto oficial de ${seat.nome}`} loading="lazy" className="vl6-retrato" />
      ) : (
        <span className="flex aspect-[3/4] items-center justify-center bg-[#ece6d6] p-10">
          <img src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png" alt="" width={120} height={120} style={{ width: 120, height: 'auto' }} />
        </span>
      )}
      <span className="block p-6 text-center">
        <span className="vl6-meta block">{seat.cargoLabel}</span>
        <span className="vl6-h3 mt-2 block" style={destaque ? { fontSize: 27 } : undefined}>
          {seat.nome}
        </span>
      </span>
    </li>
  );
}

/**
 * Gestão 2026/2027 no modelo: lema, as Luzes da Loja com foto oficial
 * quando já pública no CDN do Wix e todos os cargos da administração,
 * direto do cadastro existente, só nome, cargo e foto oficial.
 * Cargos reais do banco mandam na ordem: Venerável, 1º e 2º Vigilantes.
 */
export default async function PublicGestaoPage() {
  const data = await loadPublicHome();
  const gestao = data.gestaoVigente;
  const diretoria = gestao?.diretoria ?? [];
  const luzes = diretoria.filter(
    (seat) => seat.cargo === 'veneravel_mestre' || seat.cargo.includes('vigilante'),
  );
  const demais = diretoria.filter((seat) => !luzes.includes(seat));

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Gestão 26/27"
        eyebrow="Gestão 2026/2027"
        titulo={`${GESTAO_LEMA}.`}
        resumo="Fortalecer os laços entre os Irmãos e suas famílias, construindo o futuro da Verdadeira Luz nº 06."
      />

      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap vl6-c2" style={{ alignItems: 'center' }}>
          <div className="text-center">
            <img
              src="https://static.wixstatic.com/media/fda302_15544acbec2b47c19f56ef7d91d738db~mv2.png/v1/fill/w_760,h_760,al_c,q_90,enc_avif,quality_auto/fda302_15544acbec2b47c19f56ef7d91d738db~mv2.png"
              alt="Selo da Gestão 2026/2027, Fortalecendo Laços, Construindo o Futuro"
              width={440}
              height={447}
              style={{ width: '100%', maxWidth: 360, height: 'auto', margin: '0 auto' }}
            />
          </div>
          <div>
            <p className="vl6-eyebrow">O lema</p>
            <h2 className="vl6-h2">Fortalecer os laços entre os Irmãos e suas famílias</h2>
            <p className="vl6-lead" style={{ marginTop: 20 }}>
              A Gestão 2026/2027 conduz a Oficina com fraternidade, presença da família e
              compromisso com a comunidade de Rio Verde, sob a jurisdição da Grande Loja
              Maçônica do Estado de Goiás.
            </p>
            <Link href="/inicio/palavra-do-veneravel" className="vl6-btn" style={{ marginTop: 26 }}>
              Leia a Palavra do Venerável →
            </Link>
          </div>
        </div>
      </section>

      <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 64 }}>
        <div className="vl6-wrap">
          <p className="vl6-eyebrow">Administração</p>
          <h2 className="vl6-h2" style={{ marginBottom: 36 }}>
            As Luzes da Loja
          </h2>
          {luzes.length > 0 ? (
            <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {luzes.map((seat) => (
                <SeatCard key={`${seat.cargo}-${seat.nome}`} seat={seat} destaque={seat.cargo === 'veneravel_mestre'} />
              ))}
            </ul>
          ) : (
            <p className="vl6-lead">
              A diretoria da Gestão vigente aparece aqui assim que o cadastro estiver disponível
              neste endereço.
            </p>
          )}

          {demais.length > 0 && (
            <>
              <h2 className="vl6-h2" style={{ marginTop: 64, marginBottom: 12 }}>
                Demais cargos da administração
              </h2>
              <p className="vl6-lead" style={{ marginBottom: 32 }}>
                Todos os cargos da Gestão 2026/2027, como constam no cadastro da Loja.
              </p>
              <ul className="vl6-c4" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {demais.map((seat) => (
                  <SeatCard key={`${seat.cargo}-${seat.nome}`} seat={seat} />
                ))}
              </ul>
            </>
          )}

          {/* Só comissão cadastrada e com membro aparece (Luís, 16/12/2026). */}
          <PublicComissoes comissoes={gestao?.comissoes ?? []} />

          <PublicGestoesPassadasLink />
        </div>
      </section>

      <section className="vl6-sec" style={{ paddingTop: 64 }}>
        <div className="vl6-wrap">
          <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {[
              { href: '/inicio/ex-veneraveis', titulo: 'Ex-Veneráveis', texto: 'Quem conduziu a Oficina nas Gestões anteriores.' },
              { href: '/inicio/gestoes', titulo: 'Gestões anteriores', texto: 'Cada Gestão cadastrada, com sua diretoria.' },
              { href: '/inicio/noticias', titulo: 'Notícias da Gestão', texto: 'Acontecimentos e registros da Oficina.' },
            ].map((item) => (
              <li key={item.href} className="min-w-0">
                <Link href={item.href} className="vl6-card vl6-lift block h-full p-7">
                  <span className="vl6-h3 block">{item.titulo}</span>
                  <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">{item.texto}</span>
                  <span className="mt-5 block font-bold text-[#9a7424]">Ler →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}
