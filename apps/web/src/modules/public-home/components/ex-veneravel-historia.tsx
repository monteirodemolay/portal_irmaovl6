import type { ReactNode } from 'react';
import Link from '@/components/link';
import type { PublicBiographyView, PublicMarco } from '../lib/public-biography-view';

/** Frase de contexto do título, aprovada por Luís no mock-up (20/12/2026). */
const MESTRE_INSTALADO_EXPLICACAO =
  'Título vitalício do Irmão que foi eleito e empossado Venerável Mestre de uma Loja, numa cerimônia própria chamada Instalação.';

function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="vl6-bio-sec">
      <h2>{titulo}</h2>
      {children}
    </section>
  );
}

function Lista({ titulo, itens }: { titulo: string; itens: string[] }) {
  if (!itens.length) return null;
  return (
    <Secao titulo={titulo}>
      <ul>
        {itens.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Secao>
  );
}

function Marcos({ itens }: { itens: PublicMarco[] }) {
  if (!itens.length) return null;
  return (
    <ul className="vl6-marcos">
      {itens.map((item) => (
        <li key={`${item.titulo}-${item.quando}`}>
          {item.href ? <Link href={item.href}>{item.titulo}</Link> : <strong>{item.titulo}</strong>}
          {item.quando ? <span>{item.quando}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/**
 * A biografia do Venerável, na ordem do desenho aprovado por Luís em
 * 31/12/2026: quem é, marcos, trajetória, e o que veio do perfil. Só
 * aparece bloco autorizado e com conteúdo.
 */
export function ExVeneravelHistoria({ bio }: { bio: PublicBiographyView }) {
  const { loja, maconica, vida } = bio;
  return (
    <>
      {bio.abertura.length ? (
        <Secao titulo={bio.inMemoriam ? 'Quem foi' : 'Quem é'}>
          {bio.abertura.map((paragrafo) => (
            <p key={paragrafo}>{paragrafo}</p>
          ))}
        </Secao>
      ) : null}

      {loja || bio.marcos.length ? (
        <Secao titulo={bio.gestoes.length > 1 ? 'Marcos das Gestões' : 'Marcos da Gestão'}>
          {loja?.lema ? (
            <p>
              <strong>Lema:</strong> {loja.lema}
            </p>
          ) : null}
          {loja?.marco ? <p>{loja.marco}</p> : null}
          {loja?.realizacoes.length ? (
            <ul>
              {loja.realizacoes.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          <Marcos itens={bio.marcos} />
          {bio.atual ? (
            <p>
              <Link href="/inicio/gestao" className="vl6-bio-liga">
                Conhecer a Gestão {bio.atual.nome} e as notícias dela
              </Link>
            </p>
          ) : null}
        </Secao>
      ) : null}

      {bio.caminho.length ? (
        <Secao titulo="Trajetória maçônica">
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
        </Secao>
      ) : null}

      {maconica ? (
        <Secao titulo="Títulos e honrarias">
          <dl className="vl6-bio-kv">
            <dt>Títulos</dt>
            <dd>
              {[
                'Mestre Instalado',
                ...maconica.titulos.filter((titulo) => titulo !== 'Mestre Instalado'),
              ].join(', ')}
              <details className="vl6-bio-explica">
                <summary>O que é Mestre Instalado?</summary>
                <p>{MESTRE_INSTALADO_EXPLICACAO}</p>
              </details>
            </dd>
            {maconica.honrarias.length ? (
              <>
                <dt>Honrarias</dt>
                <dd>{maconica.honrarias.join('; ')}</dd>
              </>
            ) : null}
          </dl>
        </Secao>
      ) : null}

      {bio.homenagens.length ? (
        <Secao titulo="Homenagem da Loja">
          <Marcos itens={bio.homenagens} />
        </Secao>
      ) : null}

      <Lista titulo="Formação" itens={bio.formacao} />
      <Lista titulo="Vida profissional" itens={bio.trabalho} />

      {vida ? (
        <Secao titulo="Vida profana">
          <dl className="vl6-bio-kv">
            {vida.profissao ? (
              <>
                <dt>Profissão</dt>
                <dd>{vida.profissao}</dd>
              </>
            ) : null}
            {vida.servicos ? (
              <>
                <dt>Comunidade</dt>
                <dd className="vl6-bio-pre">{vida.servicos}</dd>
              </>
            ) : null}
            {vida.obras ? (
              <>
                <dt>Obras</dt>
                <dd className="vl6-bio-pre">{vida.obras}</dd>
              </>
            ) : null}
          </dl>
        </Secao>
      ) : null}

      {bio.lattes ? (
        <Secao titulo="Currículo Lattes">
          <a href={bio.lattes} target="_blank" rel="noreferrer" className="vl6-btn">
            Abrir o currículo no CNPq
          </a>
        </Secao>
      ) : null}

      {bio.publicacoes?.length ? (
        <Secao titulo="Publicações">
          <Marcos
            itens={bio.publicacoes.map((p) => ({
              titulo: p.titulo,
              quando: p.rotulo,
              href: `/inicio/publicacoes/${p.slug}`,
            }))}
          />
        </Secao>
      ) : null}

      <Lista
        titulo={bio.inMemoriam ? 'Instituições de que participou' : 'Instituições de que participa'}
        itens={bio.instituicoes}
      />

      {bio.palavras ? (
        <Secao titulo="Em suas palavras">
          {bio.palavras.map((item) => (
            <div key={item.pergunta} className="vl6-bio-q">
              <strong>{item.pergunta}</strong>
              <p>{item.resposta}</p>
            </div>
          ))}
          <p className="vl6-bio-note">Texto do próprio Irmão.</p>
        </Secao>
      ) : null}

      {bio.familia ? (
        <Secao titulo="Família">
          <p>{bio.familia}</p>
        </Secao>
      ) : null}

      {bio.memoria ? (
        <Secao titulo="Memória da família">
          {bio.memoria.texto ? <p className="vl6-bio-pre">{bio.memoria.texto}</p> : null}
          {bio.memoria.frase ? (
            <div className="vl6-bio-q">
              <p>{bio.memoria.frase}</p>
            </div>
          ) : null}
          {bio.memoria.assinatura ? <p className="vl6-bio-note">{bio.memoria.assinatura}</p> : null}
        </Secao>
      ) : null}
    </>
  );
}
