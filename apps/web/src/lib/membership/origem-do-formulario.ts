import type { Member } from '@vl6/domain';
import { MEMBER_DEGREES, type MemberDegree } from '@vl6/shared';

export type OrigemDoCadastro = Pick<
  Member,
  | 'lojaIniciacao'
  | 'lojaIniciacaoOriente'
  | 'lojaIniciacaoPotencia'
  | 'dataIngressoLoja'
  | 'grauIngresso'
>;

const VAZIA: OrigemDoCadastro = {
  lojaIniciacao: null,
  lojaIniciacaoOriente: null,
  lojaIniciacaoPotencia: null,
  dataIngressoLoja: null,
  grauIngresso: null,
};

/**
 * Lê a pergunta "Iniciou na nossa Loja?" (30/12/2026). Sem a pergunta no
 * formulário, mantém o que já está gravado: salvar outra parte do cadastro
 * nunca apaga a origem.
 */
export function origemDoFormulario(
  formData: FormData,
  atual: Partial<OrigemDoCadastro> | null,
): { origem: OrigemDoCadastro; erro: string | null } {
  const resposta = formData.get('iniciouNaNossaLoja');
  if (resposta === null) return { origem: { ...VAZIA, ...soOrigem(atual) }, erro: null };
  if (resposta !== 'nao') return { origem: VAZIA, erro: null };
  const texto = (chave: string) => String(formData.get(chave) ?? '').trim() || null;
  const lojaIniciacao = texto('lojaIniciacao');
  if (!lojaIniciacao) return { origem: VAZIA, erro: 'Informe a Loja em que o Irmão iniciou.' };
  const grau = texto('grauIngresso');
  const data = texto('dataIngressoLoja');
  const dataIngressoLoja = data ? new Date(`${data}T00:00:00Z`) : null;
  if (dataIngressoLoja && Number.isNaN(dataIngressoLoja.getTime()))
    return { origem: VAZIA, erro: 'Data de ingresso inválida.' };
  return {
    origem: {
      lojaIniciacao,
      lojaIniciacaoOriente: texto('lojaIniciacaoOriente'),
      lojaIniciacaoPotencia: texto('lojaIniciacaoPotencia'),
      dataIngressoLoja,
      grauIngresso: (MEMBER_DEGREES as readonly string[]).includes(grau ?? '')
        ? (grau as MemberDegree)
        : null,
    },
    erro: null,
  };
}

function soOrigem(m: Partial<OrigemDoCadastro> | null): Partial<OrigemDoCadastro> {
  return {
    lojaIniciacao: m?.lojaIniciacao ?? null,
    lojaIniciacaoOriente: m?.lojaIniciacaoOriente ?? null,
    lojaIniciacaoPotencia: m?.lojaIniciacaoPotencia ?? null,
    dataIngressoLoja: m?.dataIngressoLoja ?? null,
    grauIngresso: m?.grauIngresso ?? null,
  };
}
