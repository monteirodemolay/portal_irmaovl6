import Link from '@/components/link';
import type { Member } from '@vl6/domain';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import { MARITAL_STATUS_LABELS } from '@/lib/membership/marital-status-label';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function data(valor: Date | null | undefined): string | null {
  if (!valor) return null;
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(valor));
}

function diaMes(dia?: number | null, mes?: number | null): string | null {
  if (!dia || !mes) return null;
  return `${String(dia).padStart(2, '0')}/${MESES[mes - 1] ?? mes}`;
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs font-semibold uppercase tracking-wide text-[#5b687d]">{rotulo}</dt>
      <dd className="m-0 text-sm text-[#0b1f3a]">{valor && valor.trim() ? valor : '—'}</dd>
    </div>
  );
}

/**
 * Todos os dados do cadastro, para a Administração consultar no Perfil do
 * Irmão sem abrir a ficha. Só aparece para quem pode editar Irmãos
 * (`member:update`), independente do que o Irmão autorizou mostrar aos outros.
 */
export function DadosDaAdministracao({
  member,
  podeEditar = true,
}: {
  member: Member;
  /** Tesoureiro consulta o bloco, mas não abre a ficha para editar. */
  podeEditar?: boolean;
}) {
  const e = member.endereco;
  const endereco = e
    ? [
        [e.logradouro, e.numero].filter(Boolean).join(', '),
        e.bairro,
        [e.cidade, e.estado].filter(Boolean).join(' - '),
        e.cep,
      ]
        .filter((parte) => parte && parte.trim())
        .join(' · ')
    : null;
  const nascimento =
    data(member.dataNascimento) ?? diaMes(member.aniversarioDia, member.aniversarioMes);
  const conjugeAniversario =
    data(member.conjugeDataNascimento) ??
    diaMes(member.conjugeAniversarioDia, member.conjugeAniversarioMes);

  return (
    <section className="rounded-3xl border border-[#e7dfca] bg-white/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="inline-flex items-center rounded-full bg-[#0b1f3a] px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">
            Só Venerável, Secretário, Tesoureiro e Administração veem
          </span>
          <h2 className="font-display mt-2 text-xl font-semibold text-[#0b1f3a]">
            Dados do cadastro
          </h2>
        </div>
        {podeEditar ? (
          <Link
            href={`/admin/pessoas/irmaos/${member.id}`}
            className="rounded-full border border-[#0b1f3a] px-3 py-1.5 text-sm font-semibold text-[#0b1f3a] hover:bg-[#0b1f3a] hover:text-white"
          >
            Abrir a ficha
          </Link>
        ) : null}
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
        <Linha rotulo="CIM" valor={member.cim} />
        <Linha rotulo="Grau" valor={MEMBER_DEGREE_LABELS[member.grau]} />
        <Linha rotulo="Situação" valor={MEMBER_SITUATION_STATUS_LABELS[member.situacao]} />
        <Linha rotulo="Nascimento" valor={nascimento} />
        <Linha rotulo="Iniciação" valor={data(member.dataIniciacao)} />
        <Linha rotulo="Elevação" valor={data(member.dataElevacao)} />
        <Linha rotulo="Exaltação" valor={data(member.dataExaltacao)} />
        <Linha rotulo="WhatsApp" valor={member.whatsapp} />
        <Linha rotulo="Telefone" valor={member.telefone} />
        <Linha rotulo="E-mail" valor={member.email} />
        <Linha rotulo="Endereço" valor={endereco} />
        <Linha rotulo="Profissão" valor={member.profissao} />
        <Linha rotulo="Empresa" valor={member.empresa} />
        <Linha
          rotulo="Estado civil"
          valor={member.estadoCivil ? MARITAL_STATUS_LABELS[member.estadoCivil] : null}
        />
        <Linha rotulo="Cônjuge" valor={member.conjugeNome} />
        <Linha rotulo="Aniversário da cônjuge" valor={conjugeAniversario} />
        <Linha rotulo="WhatsApp da cônjuge" valor={member.conjugeWhatsapp} />
        <Linha rotulo="Casamento" valor={data(member.dataCasamento)} />
        <Linha
          rotulo="Família no perfil"
          valor={
            member.familiaVisivelIrmaos === false
              ? 'O Irmão escolheu não mostrar'
              : 'Mostrada aos Irmãos'
          }
        />
      </dl>

      {member.filhos.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5b687d]">Filhos</p>
          <ul className="m-0 mt-1 flex list-none flex-col gap-1 p-0 text-sm text-[#0b1f3a]">
            {member.filhos.map((filho) => (
              <li key={filho.id}>
                {filho.nome}
                {filho.sexo === 'F' ? ' (filha)' : filho.sexo === 'M' ? ' (filho)' : ''}
                {' · '}
                {diaMes(filho.aniversarioDia, filho.aniversarioMes) ?? 'sem aniversário'}
                {filho.whatsapp ? ` · WhatsApp ${filho.whatsapp}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
