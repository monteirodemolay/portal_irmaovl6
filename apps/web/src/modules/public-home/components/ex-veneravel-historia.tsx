import Link from '@/components/link';
import type { PublicBiographyView } from '../lib/public-biography-view';

/** Frase de contexto do título, aprovada por Luís no mock-up (20/12/2026). */
const MESTRE_INSTALADO_EXPLICACAO =
  'Título vitalício do Irmão que foi eleito e empossado Venerável Mestre de uma Loja, numa cerimônia própria chamada Instalação.';

/**
 * A história do Ex-Venerável, na ficha dele: os passos na Loja, montados
 * com as Luzes de cada Gestão, e só os blocos que o Irmão, a família ou a
 * Administração publicaram.
 */
export function ExVeneravelHistoria({ bio }: { bio: PublicBiographyView }) {
  const loja = bio.loja;
  return (
    <>
      {loja ? (
        <section className="vl6-bio-sec">
          <h2>O que fez pela Loja</h2>
          {loja.lema ? (
            <p>
              <strong>Lema:</strong> {loja.lema}
            </p>
          ) : null}
          {loja.marco ? (
            <p>
              <strong>Marco da Gestão:</strong> {loja.marco}
            </p>
          ) : null}
          {loja.realizacoes.length ? (
            <ul>
              {loja.realizacoes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {bio.maconica || bio.caminho.length ? (
        <section className="vl6-bio-sec">
          <h2>Trajetória maçônica</h2>
          {bio.caminho.length ? (
            <ol className="vl6-passos">
              {bio.caminho.map((passo) => (
                <li
                  key={`${passo.cargo}-${passo.gestao}`}
                  className={passo.veneralato ? 'vl6-passo-malhete' : undefined}
                >
                  {passo.cargo} <span>{passo.gestao}</span>
                </li>
              ))}
            </ol>
          ) : null}
          {bio.maconica ? (
            <dl className="vl6-bio-kv">
              {bio.maconica.iniciacaoAno ? (
                <>
                  <dt>Iniciação</dt>
                  <dd>{bio.maconica.iniciacaoAno}</dd>
                </>
              ) : null}
              <dt>Títulos</dt>
              <dd>
                {[
                  'Mestre Instalado',
                  ...bio.maconica.titulos.filter((t) => t !== 'Mestre Instalado'),
                ].join(', ')}
                <details className="vl6-bio-explica">
                  <summary>O que é Mestre Instalado?</summary>
                  <p>{MESTRE_INSTALADO_EXPLICACAO}</p>
                </details>
              </dd>
              {bio.maconica.honrarias.length ? (
                <>
                  <dt>Honrarias</dt>
                  <dd>{bio.maconica.honrarias.join('; ')}</dd>
                </>
              ) : null}
            </dl>
          ) : null}
        </section>
      ) : null}

      {bio.vida ? (
        <section className="vl6-bio-sec">
          <h2>Vida profana</h2>
          <dl className="vl6-bio-kv">
            {bio.datas?.cidadeNatal ? (
              <>
                <dt>Cidade natal</dt>
                <dd>{bio.datas.cidadeNatal}</dd>
              </>
            ) : null}
            {bio.vida.profissao ? (
              <>
                <dt>Profissão</dt>
                <dd>{bio.vida.profissao}</dd>
              </>
            ) : null}
            {bio.vida.formacao ? (
              <>
                <dt>Formação</dt>
                <dd>{bio.vida.formacao}</dd>
              </>
            ) : null}
            {bio.vida.servicos ? (
              <>
                <dt>Comunidade</dt>
                <dd className="vl6-bio-pre">{bio.vida.servicos}</dd>
              </>
            ) : null}
            {bio.vida.obras ? (
              <>
                <dt>Obras</dt>
                <dd className="vl6-bio-pre">{bio.vida.obras}</dd>
              </>
            ) : null}
            {bio.familia ? (
              <>
                <dt>Família</dt>
                <dd>{bio.familia}</dd>
              </>
            ) : null}
          </dl>
        </section>
      ) : null}

      {bio.palavras ? (
        <section className="vl6-bio-sec">
          <h2>Em suas palavras</h2>
          {bio.palavras.map((item) => (
            <div key={item.pergunta} className="vl6-bio-q">
              <strong>{item.pergunta}</strong>
              <p>{item.resposta}</p>
            </div>
          ))}
          <p className="vl6-bio-note">Texto do próprio Irmão.</p>
        </section>
      ) : null}

      {bio.memoria ? (
        <section className="vl6-bio-sec">
          <h2>Memória da família</h2>
          {bio.memoria.texto ? <p className="vl6-bio-pre">{bio.memoria.texto}</p> : null}
          {bio.memoria.frase ? (
            <div className="vl6-bio-q">
              <p>{bio.memoria.frase}</p>
            </div>
          ) : null}
          {bio.familia && !bio.vida ? <p className="vl6-bio-note">Família: {bio.familia}</p> : null}
          {bio.memoria.assinatura ? <p className="vl6-bio-note">{bio.memoria.assinatura}</p> : null}
        </section>
      ) : null}

      {bio.publicacoes?.length ? (
        <section className="vl6-bio-sec">
          <h2>Publicações</h2>
          <ul className="m-0 grid list-none gap-2 p-0">
            {bio.publicacoes.map((p) => (
              <li key={p.slug}>
                <Link href={`/inicio/publicacoes/${p.slug}`} className="font-bold underline">
                  {p.titulo}
                </Link>
                <span className="vl6-bio-note"> · {p.rotulo}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {bio.fontes ? <p className="vl6-bio-fontes">Fontes: {bio.fontes}</p> : null}
    </>
  );
}
