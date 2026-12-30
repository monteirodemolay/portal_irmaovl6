import Link from '@/components/link';
import type { CurriculoCompleto } from '@/lib/business/curriculo-completo';
import { editarMeuPerfil } from '@/lib/membership/portal-paths';
import { linkAcao } from './ui';

/** No editor do currículo: o que vem do perfil, com a porta de edição única. */
export function ResumoDoPerfil({ dados }: { dados: CurriculoCompleto }) {
  const linhas: Array<[string, string[]]> = [
    ['Resumo', dados.resumoProfissional ? [dados.resumoProfissional] : []],
    [
      'Onde trabalhou',
      dados.historicoProfissional.map((h) => [h.cargo, h.empresa].filter(Boolean).join(', ')),
    ],
    [
      'Formações',
      dados.formacaoAcademica.map((f) => [f.curso, f.instituicao].filter(Boolean).join(', ')),
    ],
    ['Licenças e certificados', dados.certificados.map((c) => c.nome)],
    ['Competências', dados.competencias.length ? [dados.competencias.join(', ')] : []],
    ['Lattes', dados.lattes ? [dados.lattes] : []],
  ];
  const preenchidas = linhas.filter(([, itens]) => itens.length > 0);
  return (
    <>
      {preenchidas.length === 0 ? (
        <p className="m-0 text-sm text-[#43536b]">
          Seu perfil ainda não tem formações nem empregos. Preencha uma vez e o currículo usa.
        </p>
      ) : (
        <dl className="m-0 grid min-w-0 gap-3 text-sm">
          {preenchidas.map(([rotulo, itens]) => (
            <div key={rotulo} className="min-w-0">
              <dt className="font-extrabold text-[#0b1f3a]">{rotulo}</dt>
              {itens.map((item, i) => (
                <dd key={i} className="m-0 line-clamp-3 break-words text-[#43536b]">
                  {item}
                </dd>
              ))}
            </div>
          ))}
        </dl>
      )}
      <Link href={editarMeuPerfil('trabalho')} className={linkAcao}>
        Editar no meu perfil
      </Link>
    </>
  );
}
