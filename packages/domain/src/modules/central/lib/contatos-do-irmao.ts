import {
  normalizeInstagram,
  normalizeWhatsapp,
  validateFacebookUrl,
  validateLinkedInUrl,
} from '@vl6/shared';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';

/** Dados de contato que existiam em dois lugares (união aprovada em 01/01/2027, documento 41). */
export const DADOS_DE_CONTATO = [
  'instagram',
  'facebook',
  'linkedin',
  'whatsapp',
  'apresentacao',
] as const;
export type DadoDeContato = (typeof DADOS_DE_CONTATO)[number];

type IrmaoComContatos = Pick<
  Member,
  'whatsapp' | 'biografia' | 'redesSociais' | 'dadosUnificados'
>;
type PerfilComContatos = Pick<MemberCentralProfile, 'apresentacao' | 'externalLinks'>;

const limpo = (valor: string | null | undefined) => valor?.trim() || null;

/**
 * Os dois lados de um dado. O registro que vale é o perfil, menos no
 * WhatsApp, em que vale o contato do cadastro.
 */
export function ladosDoContato(
  dado: DadoDeContato,
  member: IrmaoComContatos,
  profile: PerfilComContatos | null | undefined,
): { atual: string | null; antigo: string | null } {
  if (dado === 'whatsapp') {
    return { atual: limpo(member.whatsapp), antigo: limpo(profile?.externalLinks?.whatsapp) };
  }
  if (dado === 'apresentacao') {
    return { atual: limpo(profile?.apresentacao), antigo: limpo(member.biografia) };
  }
  return {
    atual: limpo(profile?.externalLinks?.[dado]),
    antigo: limpo(member.redesSociais?.[dado]),
  };
}

/**
 * Contatos do Irmão como valem hoje: toda tela lê daqui. O registro antigo só
 * serve de reserva enquanto o dado não foi unificado; depois, apagar o dado
 * no perfil apaga de verdade.
 */
export function contatosDoIrmao(
  member: IrmaoComContatos,
  profile: PerfilComContatos | null | undefined,
): Record<DadoDeContato, string | null> {
  const ler = (dado: DadoDeContato) => {
    const { atual, antigo } = ladosDoContato(dado, member, profile);
    return atual ?? (member.dadosUnificados?.includes(dado) ? null : antigo);
  };
  return {
    instagram: ler('instagram'),
    facebook: ler('facebook'),
    linkedin: ler('linkedin'),
    whatsapp: ler('whatsapp'),
    apresentacao: ler('apresentacao'),
  };
}

const DOMINIO = /^(https?:\/\/)?((www|m|br|pt-br|web)\.)?/i;

/** Forma comparável: `@usuario` e o endereço completo são o mesmo dado. */
function comparavel(dado: DadoDeContato, valor: string): string {
  if (dado === 'whatsapp') return normalizeWhatsapp(valor) ?? valor.replace(/\D/g, '');
  const texto = valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  if (dado === 'apresentacao') return texto;
  return texto
    .replace(DOMINIO, '')
    .replace(/^(instagram\.com|facebook\.com|fb\.com|linkedin\.com\/in)\//, '')
    .replace(/[#?].*$/, '')
    .replace(/^@/, '')
    .replace(/\/+$/, '');
}

export function mesmoContato(dado: DadoDeContato, a: string, b: string): boolean {
  return comparavel(dado, a) === comparavel(dado, b);
}

/** O valor antigo no formato do registro único, ou `null` se não der para aproveitar. */
export function contatoParaGravar(dado: DadoDeContato, valor: string): string | null {
  const v = valor.trim();
  if (dado === 'apresentacao') return v.length <= 4000 ? v : null;
  if (dado === 'whatsapp') return normalizeWhatsapp(v) ? v : null;
  const semDominio = v.replace(DOMINIO, '');
  if (dado === 'instagram') {
    return normalizeInstagram(
      /^instagram\.com\//i.test(semDominio) ? `https://${semDominio}` : v.replace(/\s/g, ''),
    );
  }
  const validar = dado === 'facebook' ? validateFacebookUrl : validateLinkedInUrl;
  const pelaUrl = validar(/^https?:/i.test(v) ? v : `https://${semDominio}`);
  if (pelaUrl) return pelaUrl;
  const usuario = v.replace(/^@/, '');
  if (!/^[\w.-]{2,100}$/.test(usuario)) return null;
  return `https://${dado === 'facebook' ? 'facebook.com' : 'linkedin.com/in'}/${usuario}`;
}
