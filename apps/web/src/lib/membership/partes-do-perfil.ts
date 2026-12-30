import type { Member } from '@vl6/domain';
import { MEMBER_SITUATION_STATUS_LABELS } from '@vl6/shared';
import { MARITAL_STATUS_LABELS } from './marital-status-label';
import { MEMBER_DEGREE_LABELS } from './member-degree-label';

/**
 * Partes do Perfil do Irmão que abrem para edição na própria tela, pela
 * canetinha (pedido de Luís, 30/12/2026: "que edite dentro da própria tela de
 * cadastro, com uma canetinha"). Cada parte mora em um só lugar do perfil.
 */
export const PARTES_DO_PERFIL = [
  'identificacao',
  'apresentacao',
  'contatos',
  'maconaria',
  'paramaconicas',
  'familia',
  'trabalho',
  'pessoais',
  'endereco',
  'privacidade',
  'administracao',
  'biografia',
] as const;
export type ParteDoPerfil = (typeof PARTES_DO_PERFIL)[number];

/** Aba do celular em que cada parte aparece; a identificação fica no topo. */
export const ABA_DA_PARTE: Record<ParteDoPerfil, string> = {
  identificacao: 'sobre',
  apresentacao: 'sobre',
  contatos: 'sobre',
  maconaria: 'caminho',
  paramaconicas: 'caminho',
  familia: 'familia',
  trabalho: 'trabalho',
  pessoais: 'cadastro',
  endereco: 'cadastro',
  privacidade: 'cadastro',
  administracao: 'cadastro',
  biografia: 'cadastro',
};

export function lerParte(valor: string | string[] | undefined): ParteDoPerfil | null {
  return typeof valor === 'string' && (PARTES_DO_PERFIL as readonly string[]).includes(valor)
    ? (valor as ParteDoPerfil)
    : null;
}

/** Âncoras dos links antigos do Editar perfil (ex.: avisos já enviados no sino). */
const ANCORA_ANTIGA: Record<string, ParteDoPerfil> = {
  foto: 'identificacao',
  'foto-e-identificacao': 'identificacao',
  'dados-pessoais': 'pessoais',
  'contatos-e-redes': 'contatos',
  endereco: 'endereco',
  familia: 'familia',
  'legado-da-familia': 'familia',
  maconaria: 'maconaria',
  'trabalho-e-formacao': 'trabalho',
  apresentacao: 'apresentacao',
  privacidade: 'privacidade',
  'privacidade-e-avisos': 'privacidade',
};

export function parteDaAncora(hash: string): ParteDoPerfil | null {
  return ANCORA_ANTIGA[hash.replace(/^#/, '')] ?? null;
}

export interface LinhaDoCadastro {
  rotulo: string;
  valor: string | null;
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function data(valor: Date | null | undefined): string | null {
  if (!valor) return null;
  return new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(valor));
}

function diaMes(dia?: number | null, mes?: number | null): string | null {
  if (!dia || !mes) return null;
  return `${dia} de ${MESES[mes - 1] ?? mes}`;
}

/**
 * Dados do cadastro que só a Gestão e o próprio Irmão veem, separados pela
 * parte do perfil a que pertencem. `null` significa "não informado": a tela
 * junta esses nomes numa linha só, em vez de uma lista de traços.
 */
export function dadosDoCadastro(member: Member): Partial<Record<ParteDoPerfil, LinhaDoCadastro[]>> {
  const e = member.endereco;
  const limpo = (v: string | null | undefined) => v?.trim() || null;
  const endereco = e
    ? [
        [e.logradouro, e.numero].filter(Boolean).join(', '),
        e.bairro,
        [e.cidade, e.estado].filter(Boolean).join(', '),
        e.cep ? `CEP ${e.cep}` : null,
      ]
        .filter((p) => p?.trim())
        .join(' · ')
    : null;
  const temConjuge = Boolean(limpo(member.conjugeNome));
  return {
    contatos: [
      { rotulo: 'WhatsApp', valor: limpo(member.whatsapp) },
      { rotulo: 'Telefone', valor: limpo(member.telefone) },
      { rotulo: 'E-mail', valor: limpo(member.email) },
    ],
    maconaria: [
      { rotulo: 'CIM', valor: limpo(member.cim) },
      { rotulo: 'Situação', valor: MEMBER_SITUATION_STATUS_LABELS[member.situacao] ?? null },
      { rotulo: 'Grau', valor: MEMBER_DEGREE_LABELS[member.grau] },
      { rotulo: 'Iniciação', valor: data(member.dataIniciacao) },
      ...(member.grau === 'aprendiz'
        ? []
        : [{ rotulo: 'Elevação', valor: data(member.dataElevacao) }]),
      ...(member.grau === 'mestre'
        ? [{ rotulo: 'Exaltação', valor: data(member.dataExaltacao) }]
        : []),
    ],
    familia: [
      {
        rotulo: 'Estado civil',
        valor: member.estadoCivil ? MARITAL_STATUS_LABELS[member.estadoCivil] : null,
      },
      ...(temConjuge
        ? [
            { rotulo: 'Cunhada', valor: limpo(member.conjugeNome) },
            {
              rotulo: 'Aniversário da cunhada',
              valor:
                data(member.conjugeDataNascimento) ??
                diaMes(member.conjugeAniversarioDia, member.conjugeAniversarioMes),
            },
            { rotulo: 'WhatsApp da cunhada', valor: limpo(member.conjugeWhatsapp) },
            { rotulo: 'Casamento', valor: data(member.dataCasamento) },
          ]
        : []),
      ...member.filhos.map((f) => ({
        rotulo: f.sexo === 'F' ? 'Filha' : f.sexo === 'M' ? 'Filho' : 'Filho ou filha',
        valor: [f.nome, diaMes(f.aniversarioDia, f.aniversarioMes), limpo(f.whatsapp)]
          .filter(Boolean)
          .join(' · '),
      })),
      {
        rotulo: 'Família no perfil',
        valor: member.familiaVisivelIrmaos === false ? 'Não mostrada' : 'Mostrada aos Irmãos',
      },
    ],
    trabalho: [
      { rotulo: 'Profissão', valor: limpo(member.profissao) },
      { rotulo: 'Empresa', valor: limpo(member.empresa) },
    ],
    pessoais: [
      {
        rotulo: 'Nascimento',
        valor: data(member.dataNascimento) ?? diaMes(member.aniversarioDia, member.aniversarioMes),
      },
    ],
    endereco: [{ rotulo: 'Endereço', valor: endereco || null }],
    privacidade: [
      {
        rotulo: 'Instagram e WhatsApp da Loja',
        valor: member.autorizaDivulgacaoExterna ? 'Autorizado' : 'Não autorizado',
      },
    ],
    administracao: [
      { rotulo: 'Acesso ao Portal', valor: member.userId ? 'Já tem acesso' : 'Ainda sem acesso' },
    ],
  };
}
