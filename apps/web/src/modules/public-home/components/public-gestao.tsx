import Link from 'next/link';
import type {
  PublicAgendaItem,
  PublicBoardSeat,
  PublicCommittee,
  PublicEditorialItem,
} from '../lib/public-home';
import { formatPublicDate } from './public-shell';

/**
 * Peças da Gestão no padrão que já estava bom (referência de Luís,
 * vl6.com.br/cópia-a-loja): Luzes e cargos em cartões com foto oficial,
 * demais funções só quando cadastradas. Nada aqui inventa cargo,
 * comissão ou nome: seção sem cadastro simplesmente não aparece.
 */

export function PublicSeatCard({
  seat,
  destaque = false,
}: {
  seat: PublicBoardSeat;
  destaque?: boolean;
}) {
  return (
    <li className="vl6-card vl6-lift min-w-0 overflow-hidden">
      {seat.fotoUrl ? (
        <img
          src={seat.fotoUrl}
          alt={`Foto oficial de ${seat.nome}`}
          loading="lazy"
          className="vl6-retrato"
        />
      ) : (
        <span className="flex aspect-[3/4] items-center justify-center bg-[#ece6d6] p-10">
          <img
            src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png"
            alt=""
            width={120}
            height={120}
            style={{ width: 120, height: 'auto' }}
          />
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

/** Comissões cadastradas da Gestão, com seus membros. Sem cadastro, nada. */
export function PublicComissoes({ comissoes }: { comissoes: PublicCommittee[] }) {
  if (comissoes.length === 0) return null;
  return (
    <>
      <h2 className="vl6-h2" style={{ marginTop: 64, marginBottom: 12 }}>
        Comissões da Gestão
      </h2>
      <p className="vl6-lead" style={{ marginBottom: 32 }}>
        As comissões cadastradas desta Gestão e os Irmãos que as compõem.
      </p>
      <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        {comissoes.map((comissao) => (
          <li key={comissao.id} className="vl6-card min-w-0 p-7">
            <span className="vl6-meta block">Comissão</span>
            <span className="vl6-h3 mt-2 block">{comissao.nome}</span>
            {comissao.descricao && (
              <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
                {comissao.descricao}
              </span>
            )}
            <span className="mt-4 block border-t border-[#ece6d6] pt-4 text-[15px] leading-relaxed">
              {comissao.membros.join(' · ')}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * Caminho natural para as Gestões anteriores: linha de memória com
 * filete dourado, no ritmo editorial da página, sem botão artificial.
 */
export function PublicGestoesPassadasLink() {
  return (
    <div className="vl6-memoria-link">
      <img src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png" alt="" width={54} height={54} />
      <div>
        <p className="vl6-eyebrow">Memória da Oficina</p>
        <p className="vl6-memoria-texto">
          Cada Gestão guarda sua página, com cargos, comissões e o que ocorreu no seu tempo.{' '}
          <Link href="/inicio/gestoes">Conhecer as Gestões anteriores →</Link>
        </p>
      </div>
    </div>
  );
}

/** Lista natural de matérias de uma Gestão, por data, sem cara de painel. */
export function PublicGestaoMaterias({
  titulo,
  items,
}: {
  titulo: string;
  items: PublicEditorialItem[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="vl6-sec" style={{ paddingTop: 64, paddingBottom: 0 }}>
      <div className="vl6-wrap" style={{ maxWidth: 980 }}>
        <div className="vl6-sec-head">
          <div>
            <p className="vl6-eyebrow">Nesta Gestão</p>
            <h2 className="vl6-h2">{titulo}</h2>
          </div>
        </div>
        <div>
          {items.map((item) => (
            <article key={item.slug} className="vl6-materia-linha">
              <p className="vl6-meta">{formatPublicDate(item.dataPublicacao)}</p>
              <h3 className="vl6-h3" style={{ marginTop: 6 }}>
                <Link href={item.href}>{item.titulo}</Link>
              </h3>
              {item.excerpt && (
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4c5c]">{item.excerpt}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Eventos públicos que ocorreram no período da Gestão. */
export function PublicGestaoEventos({ eventos }: { eventos: PublicAgendaItem[] }) {
  if (eventos.length === 0) return null;
  return (
    <section className="vl6-sec" style={{ paddingTop: 64, paddingBottom: 0 }}>
      <div className="vl6-wrap" style={{ maxWidth: 980 }}>
        <div className="vl6-sec-head">
          <div>
            <p className="vl6-eyebrow">Nesta Gestão</p>
            <h2 className="vl6-h2">Eventos públicos</h2>
          </div>
        </div>
        <div>
          {eventos.map((evento) => (
            <article
              key={`${evento.dataInicio}-${evento.titulo}`}
              className="vl6-materia-linha"
            >
              <p className="vl6-meta">{formatPublicDate(evento.dataInicio)}</p>
              <h3 className="vl6-h3" style={{ marginTop: 6 }}>
                {evento.titulo}
              </h3>
              {evento.local && (
                <p className="mt-2 text-[15px] leading-relaxed text-[#4a4c5c]">{evento.local}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
