import Link from '@/components/link';
import { quadrosDeComissao } from '../lib/comissoes-publicas';
import type {
  FotoAjuste,
  PublicAgendaItem,
  PublicBoardSeat,
  PublicCommittee,
  PublicEditorialItem,
} from '../lib/public-home';
import { FotoPublica } from './foto-publica';
import { formatPublicDate } from './public-shell';

/**
 * Peças da Gestão, as mesmas na página da Gestão atual e na página de
 * cada Ex-Venerável (Luís, 31/12/2026). Nada aqui inventa cargo, comissão
 * ou nome: parte sem cadastro simplesmente não aparece.
 */

/** Venerável e Vigilantes, com retrato grande e inteiro. */
export function PublicLuzes({ diretoria }: { diretoria: PublicBoardSeat[] }) {
  const luzes = luzesDe(diretoria);
  if (luzes.length === 0) return null;
  return (
    <ul className="vl6-luzes">
      {luzes.map((seat) => (
        <li key={`${seat.cargo}-${seat.nome}`}>
          <FotoPublica
            nome={seat.nome}
            fotoUrl={seat.fotoUrl}
            className="vl6-foto vl6-foto-luz"
            largura={600}
          />
          <span className="vl6-pessoa-cargo">{seat.cargoLabel}</span>
          <span className="vl6-luz-nome">{seat.nome}</span>
        </li>
      ))}
    </ul>
  );
}

function luzesDe(diretoria: PublicBoardSeat[]): PublicBoardSeat[] {
  return diretoria.filter(
    (seat) => seat.cargo === 'veneravel_mestre' || seat.cargo.includes('vigilante'),
  );
}

function Pessoa({
  nome,
  fotoUrl,
  ajuste,
  rotulo,
}: {
  nome: string;
  fotoUrl: string | null;
  ajuste?: FotoAjuste | null;
  rotulo?: string | null;
}) {
  return (
    <li className="vl6-pessoa">
      <FotoPublica nome={nome} fotoUrl={fotoUrl} ajuste={ajuste} />
      {rotulo ? <span className="vl6-pessoa-cargo">{rotulo}</span> : null}
      <span className="vl6-pessoa-nome">{nome}</span>
    </li>
  );
}

/**
 * Luzes, demais cargos e Comissões de uma Gestão, nesta ordem. Na página
 * do Ex-Venerável as Luzes já estão na ficha dele: `semLuzes` evita
 * mostrar as mesmas pessoas duas vezes.
 */
export function PublicGestaoAdministracao({
  gestao,
  semLuzes = false,
}: {
  gestao: { diretoria: PublicBoardSeat[]; comissoes: PublicCommittee[] };
  semLuzes?: boolean;
}) {
  const asLuzes = luzesDe(gestao.diretoria);
  const luzes = semLuzes ? [] : asLuzes;
  const demais = gestao.diretoria.filter((seat) => !asLuzes.includes(seat));
  const quadros = quadrosDeComissao(gestao.comissoes ?? []);
  return (
    <>
      {luzes.length + demais.length > 0 && (
        <section className="vl6-sec" style={{ paddingTop: 48 }}>
          <div className="vl6-wrap vl6-gestao-partes">
            {luzes.length > 0 && (
              <div>
                <h2 className="vl6-h2">As Luzes da Loja</h2>
                <PublicLuzes diretoria={gestao.diretoria} />
              </div>
            )}
            {demais.length > 0 && (
              <div>
                <h2 className="vl6-h2">Administração</h2>
                <ul className="vl6-pessoas vl6-pessoas-cargos">
                  {demais.map((seat) => (
                    <Pessoa
                      key={`${seat.cargo}-${seat.nome}`}
                      nome={seat.nome}
                      fotoUrl={seat.fotoUrl}
                      ajuste={seat.fotoAjuste}
                      rotulo={seat.cargoLabel}
                    />
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
      {quadros.length > 0 && (
        <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 64 }}>
          <div className="vl6-wrap">
            <h2 className="vl6-h2">Comissões</h2>
            <p className="vl6-lead" style={{ marginTop: 10 }}>
              Os Irmãos que cuidam de cada área da Loja nesta Gestão.
            </p>
            <div className="vl6-comissoes">
              {quadros.map((quadro) => (
                <article key={quadro.id} className="vl6-card vl6-comissao">
                  <h3 className="vl6-h3">{quadro.nome}</h3>
                  {quadro.descricao && (
                    <p className="text-[15px] leading-relaxed text-[#4a4c5c]">{quadro.descricao}</p>
                  )}
                  <ul className="vl6-pessoas">
                    {quadro.membros.map((membro) => (
                      <Pessoa
                        key={`${membro.funcao ?? ''}-${membro.nome}`}
                        nome={membro.nome}
                        fotoUrl={membro.fotoUrl}
                        ajuste={membro.fotoAjuste}
                        rotulo={membro.funcao}
                      />
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

const MATERIAS_A_VISTA = 4;

function MateriaLinha({ item }: { item: PublicEditorialItem }) {
  return (
    <article className="vl6-materia-linha">
      <p className="vl6-meta">{formatPublicDate(item.dataPublicacao)}</p>
      <h3 className="vl6-h3" style={{ marginTop: 6 }}>
        <Link href={item.href}>{item.titulo}</Link>
      </h3>
      {item.excerpt && (
        <p className="mt-2 text-[15px] leading-relaxed text-[#4a4c5c]">{item.excerpt}</p>
      )}
    </article>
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
          {items.slice(0, MATERIAS_A_VISTA).map((item) => (
            <MateriaLinha key={item.slug} item={item} />
          ))}
          {items.length > MATERIAS_A_VISTA && (
            <details className="vl6-mais">
              <summary>Ver todas ({items.length})</summary>
              {items.slice(MATERIAS_A_VISTA).map((item) => (
                <MateriaLinha key={item.slug} item={item} />
              ))}
            </details>
          )}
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
            <article key={`${evento.dataInicio}-${evento.titulo}`} className="vl6-materia-linha">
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
