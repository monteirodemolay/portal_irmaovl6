import type { ReactNode } from 'react';
import {
  ACTIVITY_ROLE_LABELS,
  type BusinessActivity,
  type BusinessPage,
  type CentralCertificateEntry,
  type CentralEducationEntry,
  type CentralEmploymentEntry,
} from '@vl6/domain';
import { EDUCATION_LEVEL_LABELS } from '@vl6/shared';
import { Award, Briefcase, GraduationCap } from '@vl6/ui';
import Link from '@/components/link';
import { paginaDaEmpresa } from '@/lib/membership/curriculo-unico';
import {
  mesAnoPorExtenso,
  ordenarFormacoes,
  paraMesAno,
  periodoPorExtenso,
} from '@/lib/membership/periodo-do-curriculo';

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">{titulo}</p>
      <ul className="m-0 mt-2 list-none rounded-2xl border border-[#e4dcc6] bg-white p-0 px-4">
        {children}
      </ul>
    </div>
  );
}

function Item({
  icone,
  titulo,
  subtitulo,
  quando,
  children,
}: {
  icone: ReactNode;
  titulo: ReactNode;
  subtitulo?: ReactNode;
  quando?: string | null;
  children?: ReactNode;
}) {
  return (
    <li className="flex min-w-0 gap-3 border-b border-[#f0e8d4] py-4 last:border-b-0">
      <span
        aria-hidden
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0b1f3a] text-[#f3d98b]"
      >
        {icone}
      </span>
      <div className="min-w-0 flex-1 text-[15px] leading-relaxed text-[#43536b]">
        <p className="m-0 break-words font-bold leading-snug text-[#0b1f3a]">{titulo}</p>
        {subtitulo ? <p className="m-0 break-words">{subtitulo}</p> : null}
        {quando ? <p className="m-0 text-[13px] text-[#687386]">{quando}</p> : null}
        {children}
      </div>
    </li>
  );
}

/**
 * "Onde trabalhou", no mesmo modelo. A empresa com página no VL6 Business vira
 * link; a atividade do Business da mesma empresa entra aqui, sem repetir.
 */
export function EmpregosDoPerfil({
  empregos,
  paginas,
  atividades,
}: {
  empregos: CentralEmploymentEntry[];
  paginas: BusinessPage[];
  atividades: BusinessActivity[];
}) {
  if (empregos.length === 0) return null;
  return (
    <Bloco titulo="ONDE TRABALHOU">
      {ordenarFormacoes(empregos).map((h) => {
        const pagina = paginaDaEmpresa(paginas, h.empresa, h.pageId);
        const atividade =
          pagina && h.atual ? atividades.find((a) => a.pageId === pagina.id) : undefined;
        const empresa = pagina ? (
          <Link href={`/business/${pagina.id}`} className="font-bold text-[#8a6a1f] underline">
            {h.empresa}
          </Link>
        ) : (
          h.empresa
        );
        return (
          <Item
            key={h.id}
            icone={<Briefcase size={20} />}
            titulo={h.cargo || empresa}
            subtitulo={h.cargo ? empresa : null}
            quando={
              [
                periodoPorExtenso(
                  paraMesAno(h.dataInicio, h.inicioSemMes),
                  paraMesAno(h.dataFim, h.fimSemMes),
                  h.atual,
                  'atual',
                ),
                atividade ? ACTIVITY_ROLE_LABELS[atividade.como] : null,
              ]
                .filter(Boolean)
                .join(' · ') || null
            }
          >
            {h.descricao ? (
              <p className="m-0 mt-1 whitespace-pre-line break-words text-sm">{h.descricao}</p>
            ) : null}
          </Item>
        );
      })}
    </Bloco>
  );
}

/** Formações e certificados do Irmão, no modelo do LinkedIn (30/12/2026). */
export function FormacoesDoPerfil({
  formacoes,
  certificados,
}: {
  formacoes: CentralEducationEntry[];
  certificados: CentralCertificateEntry[];
}) {
  return (
    <>
      {formacoes.length > 0 ? (
        <Bloco titulo="FORMAÇÕES">
          {ordenarFormacoes(formacoes).map((f) => (
            <Item
              key={f.id}
              icone={<GraduationCap size={20} />}
              titulo={f.instituicao}
              subtitulo={[f.nivel ? EDUCATION_LEVEL_LABELS[f.nivel] : null, f.curso]
                .filter(Boolean)
                .join(', ')}
              quando={periodoPorExtenso(
                paraMesAno(f.dataInicio, f.inicioSemMes),
                paraMesAno(f.dataFim, f.fimSemMes),
                f.atual,
              )}
            >
              {f.nota ? <p className="m-0 mt-1 text-sm">Nota: {f.nota}</p> : null}
              {f.atividades ? (
                <p className="m-0 mt-1 break-words text-sm">Atividades e grupos: {f.atividades}</p>
              ) : null}
              {f.descricao ? (
                <p className="m-0 mt-1 whitespace-pre-line break-words text-sm">{f.descricao}</p>
              ) : null}
            </Item>
          ))}
        </Bloco>
      ) : null}
      {certificados.length > 0 ? (
        <Bloco titulo="LICENÇAS E CERTIFICADOS">
          {certificados.map((c) => {
            const emissao = mesAnoPorExtenso(paraMesAno(c.dataEmissao, c.emissaoSemMes));
            const validade = mesAnoPorExtenso(paraMesAno(c.dataValidade, c.validadeSemMes));
            return (
              <Item
                key={c.id}
                icone={<Award size={20} />}
                titulo={c.nome}
                subtitulo={c.organizacao}
                quando={
                  [
                    emissao ? `emitido em ${emissao}` : null,
                    validade ? `vale até ${validade}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || null
                }
              >
                {c.cargaHoraria ? (
                  <p className="m-0 mt-1 text-sm">Carga horária: {c.cargaHoraria}</p>
                ) : null}
                {c.credencialId ? (
                  <p className="m-0 mt-1 break-words text-sm">Código: {c.credencialId}</p>
                ) : null}
                {c.credencialUrl ? (
                  <a
                    href={c.credencialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-9 items-center rounded-full border border-[#c9a227] px-4 text-[13px] font-extrabold text-[#0b1f3a]"
                  >
                    Ver credencial
                  </a>
                ) : null}
              </Item>
            );
          })}
        </Bloco>
      ) : null}
    </>
  );
}
