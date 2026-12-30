import type { Member } from '@vl6/domain';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import { MARITAL_STATUS_LABELS } from '@/lib/membership/marital-status-label';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';

function formatDate(date: Date | null | undefined): string {
  return date ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(date)) : '—';
}

export interface MemberReportColumnDef {
  key: string;
  label: string;
  defaultSelected: boolean;
  getValue: (member: Member) => string;
}

function diaMes(dia?: number | null, mes?: number | null): string | null {
  return dia && mes ? `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}` : null;
}

/** Coluna que existe na lista, mas não vem marcada. */
function opcional(
  key: string,
  label: string,
  valor: (member: Member) => string | null | undefined,
): MemberReportColumnDef {
  return { key, label, defaultSelected: false, getValue: (m) => valor(m)?.trim() || '—' };
}

/**
 * Fonte única de colunas do relatório de Irmãos — usada tanto pelo checkbox
 * picker (client, só `key`/`label`/`defaultSelected`) quanto pela Server
 * Action de prévia e pela rota de export (server, usam `getValue` também).
 * Nenhum campo aqui depende de outra entidade (cargo atual, papel de
 * acesso) — só o que já está direto no `Member`.
 */
export const MEMBER_REPORT_COLUMNS: MemberReportColumnDef[] = [
  { key: 'nome', label: 'Nome', defaultSelected: true, getValue: (m) => m.nomeCompleto },
  { key: 'cim', label: 'CIM', defaultSelected: true, getValue: (m) => m.cim ?? '—' },
  {
    key: 'grau',
    label: 'Grau',
    defaultSelected: true,
    getValue: (m) => MEMBER_DEGREE_LABELS[m.grau],
  },
  {
    key: 'situacao',
    label: 'Situação',
    defaultSelected: true,
    getValue: (m) => MEMBER_SITUATION_STATUS_LABELS[m.situacao],
  },
  { key: 'email', label: 'E-mail', defaultSelected: true, getValue: (m) => m.email ?? '—' },
  {
    key: 'telefone',
    label: 'Telefone',
    defaultSelected: false,
    getValue: (m) => m.telefone ?? '—',
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    defaultSelected: false,
    getValue: (m) => m.whatsapp ?? '—',
  },
  {
    key: 'cidade',
    label: 'Cidade',
    defaultSelected: true,
    getValue: (m) => m.endereco?.cidade ?? '—',
  },
  {
    key: 'profissao',
    label: 'Profissão',
    defaultSelected: false,
    getValue: (m) => m.profissao ?? '—',
  },
  { key: 'empresa', label: 'Empresa', defaultSelected: false, getValue: (m) => m.empresa ?? '—' },
  {
    key: 'estadoCivil',
    label: 'Estado civil',
    defaultSelected: false,
    getValue: (m) => (m.estadoCivil ? MARITAL_STATUS_LABELS[m.estadoCivil] : '—'),
  },
  {
    key: 'dataNascimento',
    label: 'Data de nascimento',
    defaultSelected: false,
    getValue: (m) => formatDate(m.dataNascimento),
  },
  {
    key: 'dataIniciacao',
    label: 'Data de iniciação',
    defaultSelected: false,
    getValue: (m) => formatDate(m.dataIniciacao),
  },
  {
    key: 'dataElevacao',
    label: 'Data de elevação',
    defaultSelected: false,
    getValue: (m) => formatDate(m.dataElevacao),
  },
  {
    key: 'dataExaltacao',
    label: 'Data de exaltação',
    defaultSelected: false,
    getValue: (m) => formatDate(m.dataExaltacao),
  },
  opcional('lojaIniciacao', 'Loja em que iniciou', (m) => m.lojaIniciacao || 'Nossa Loja'),
  opcional('lojaIniciacaoOriente', 'Oriente de origem', (m) => m.lojaIniciacaoOriente),
  opcional('lojaIniciacaoPotencia', 'Potência de origem', (m) => m.lojaIniciacaoPotencia),
  opcional('dataIngressoLoja', 'Ingresso na nossa Loja', (m) => formatDate(m.dataIngressoLoja)),
  opcional('grauIngresso', 'Grau no ingresso', (m) =>
    m.grauIngresso ? MEMBER_DEGREE_LABELS[m.grauIngresso] : null,
  ),
  opcional('potencia', 'Potência', (m) => m.potencia),
  opcional('endereco', 'Endereço', (m) =>
    [m.endereco?.logradouro, m.endereco?.numero, m.endereco?.bairro].filter(Boolean).join(', '),
  ),
  opcional('estado', 'Estado', (m) => m.endereco?.estado),
  opcional('cep', 'CEP', (m) => m.endereco?.cep),
  opcional('pais', 'País', (m) => m.endereco?.pais),
  opcional('situacaoProfissional', 'Situação profissional', (m) =>
    m.situacaoProfissional
      ? { ativo: 'Em atividade', aposentado: 'Aposentado', estudante: 'Estudante' }[
          m.situacaoProfissional
        ]
      : null,
  ),
  opcional('conjugeNome', 'Cunhada', (m) => m.conjugeNome),
  opcional('conjugeNascimento', 'Aniversário da cunhada', (m) =>
    m.conjugeDataNascimento
      ? formatDate(m.conjugeDataNascimento)
      : diaMes(m.conjugeAniversarioDia, m.conjugeAniversarioMes),
  ),
  opcional('dataCasamento', 'Data de casamento', (m) => formatDate(m.dataCasamento)),
  opcional('filhos', 'Filhos', (m) =>
    (m.filhos ?? [])
      .map((f) => [f.nome, diaMes(f.aniversarioDia, f.aniversarioMes)].filter(Boolean).join(' '))
      .join('; '),
  ),
  opcional('dataFalecimento', 'Data de falecimento', (m) => formatDate(m.dataFalecimento)),
];

export const MEMBER_REPORT_DEFAULT_COLUMN_KEYS = MEMBER_REPORT_COLUMNS.filter(
  (c) => c.defaultSelected,
).map((c) => c.key);

/** Mesmo teto que a rota de export já usava — reaproveitado pela prévia também, pra prévia e download baterem exatamente. */
export const MEMBER_REPORT_MAX_ROWS = 1000;

export function resolveMemberReportColumns(keys: string[]): MemberReportColumnDef[] {
  const selected = MEMBER_REPORT_COLUMNS.filter((c) => keys.includes(c.key));
  return selected.length > 0 ? selected : MEMBER_REPORT_COLUMNS.filter((c) => c.defaultSelected);
}
