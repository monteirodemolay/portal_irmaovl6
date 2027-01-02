import { normalizeNameForSearch } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { err, NotFoundError, ok, type Result } from '../../../shared/result';
import type { Member, MemberChild } from '../../membership/entities/member.entity';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { FamilyPerson } from '../entities/family-person.entity';
import type { IFamilyPersonRepository } from '../repositories/family-person.repository';
import type { IFamilyRelationshipRepository } from '../repositories/family-relationship.repository';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';

export interface SincronizarFamiliaDoIrmaoDeps {
  memberRepository: IMemberRepository;
  familyPersonRepository: IFamilyPersonRepository;
  familyRelationshipRepository: IFamilyRelationshipRepository;
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  clock: IClock;
}

export interface SincronizarFamiliaInput {
  memberId: string;
  /** Lado que acabou de ser editado e por isso vale. Sem edição, `cadastro`. */
  vale: 'cadastro' | 'ficha';
  /**
   * Com `vale: 'ficha'`, a pessoa editada, a única que muda. Sem ela, um lado só
   * completa o que falta no outro, e o que discorda é contado, não trocado.
   */
  personId?: string;
}

const CONJUGAIS = ['spouse_of', 'partner_of'];
const FILIAIS = ['parent_of', 'adoptive_parent_of'];
const ESTADOS_SEM_CUNHADA = ['solteiro', 'divorciado', 'viuvo'];

const dia = (data: Date) => data.getUTCDate();
const mes = (data: Date) => data.getUTCMonth() + 1;
/** Só o dia conta: um formulário grava meia-noite e o outro, meio-dia. */
const mesmaData = (a: Date | null, b: Date | null) =>
  (a?.toISOString().slice(0, 10) ?? '') === (b?.toISOString().slice(0, 10) ?? '');
const mesmoNome = (a: string, b: string) => normalizeNameForSearch(a) === normalizeNameForSearch(b);

/**
 * A cunhada e os filhos têm um só registro: o cadastro do Irmão, de onde leem
 * aniversários, perfil, relatórios e biografia (documento 41). A ficha da
 * pessoa em Família e Legado guarda só o que é dela (foto, história, laços) e
 * repete nome e nascimento. Este caso de uso faz a repetição andar junto: quem
 * edita um lado atualiza o outro, e a integrante da Fraternidade ligada ao
 * Irmão acompanha.
 *
 * Pessoas se ligam pelo laço de família, nunca só pelo nome. O nome igual só
 * vale entre os filhos do mesmo Irmão. Ficha privada não leva dado novo ao
 * cadastro, porque ele aparece aos Irmãos.
 */
export class SincronizarFamiliaDoIrmaoUseCase {
  constructor(private readonly deps: SincronizarFamiliaDoIrmaoDeps) {}

  async execute(
    ctx: AuthContext,
    input: SincronizarFamiliaInput,
  ): Promise<Result<{ cadastro: boolean; fichas: number; discordam: number }>> {
    const { memberRepository, familyRelationshipRepository, familyPersonRepository } = this.deps;
    const member = await memberRepository.findById(input.memberId);
    if (
      !member ||
      member.tenantId !== ctx.tenantId ||
      member.deletedAt ||
      (member.userId !== ctx.uid && !hasPermission(ctx, 'member:update'))
    ) {
      return err(new NotFoundError('Member', input.memberId));
    }

    const lacos = (
      await familyRelationshipRepository.listByEndpoint(ctx.tenantId, 'member', member.id)
    ).filter((r) => !r.deletedAt);
    const idsConjugais = new Set(
      lacos
        .filter((r) => CONJUGAIS.includes(r.relationKind))
        .map((r) =>
          r.toKind === 'familyPerson' ? r.toId : r.fromKind === 'familyPerson' ? r.fromId : null,
        ),
    );
    const idsDosFilhos = new Set(
      lacos
        .filter(
          (r) =>
            FILIAIS.includes(r.relationKind) &&
            r.fromKind === 'member' &&
            r.fromId === member.id &&
            r.toKind === 'familyPerson',
        )
        .map((r) => r.toId),
    );
    const ids = [...new Set([...idsConjugais, ...idsDosFilhos])].filter((id) => id !== null);
    const pessoas: FamilyPerson[] = [];
    for (let i = 0; i < ids.length; i += 30) {
      pessoas.push(...(await familyPersonRepository.listByIds(ctx.tenantId, ids.slice(i, i + 30))));
    }
    const daFamilia = pessoas.filter(
      (p) => !p.deletedAt && p.lifeStatus !== 'deceased' && p.managedByMemberId === member.id,
    );
    const podeAparecer = (p: FamilyPerson) =>
      member.familiaVisivelIrmaos === false || p.visibility === 'members';
    const soCompletar = input.vale === 'ficha' && !input.personId;
    let discordam = 0;
    const fichaVale = (p: FamilyPerson) => input.vale === 'ficha' && p.id === input.personId;
    const podeCompletar = (p: FamilyPerson) => podeAparecer(p) && input.vale === 'ficha';

    const cadastro: Partial<Member> = {};
    const fichas: FamilyPerson[] = [];
    const gravarNaFicha = (p: FamilyPerson, nome: string | null, nascimento: Date | null) => {
      const novoNome = nome && nome.trim().length >= 3 ? nome.trim() : p.nomeCompleto;
      const novaData = nascimento ?? p.dataNascimento;
      if (novoNome === p.nomeCompleto && mesmaData(novaData, p.dataNascimento)) return;
      if (soCompletar && (!mesmoNome(novoNome, p.nomeCompleto) || p.dataNascimento)) {
        if (!mesmoNome(novoNome, p.nomeCompleto) || !mesmaData(novaData, p.dataNascimento)) {
          discordam += 1;
        }
        return;
      }
      fichas.push({
        ...p,
        nomeCompleto: novoNome,
        nomeBusca: normalizeNameForSearch(novoNome),
        dataNascimento: novaData,
      });
    };

    const cunhadas = daFamilia.filter((p) => idsConjugais.has(p.id));
    // Com dois laços conjugais não há como saber qual é a do cadastro.
    const cunhada = cunhadas.length === 1 ? cunhadas[0]! : null;
    const editada = (p: FamilyPerson) =>
      input.vale === 'cadastro' || !input.personId || p.id === input.personId;
    if (cunhada && editada(cunhada) && !ESTADOS_SEM_CUNHADA.includes(member.estadoCivil ?? '')) {
      const nome = member.conjugeNome?.trim() || null;
      if (fichaVale(cunhada) && nome) {
        cadastro.conjugeNome = cunhada.nomeCompleto;
        if (cunhada.dataNascimento) cadastro.conjugeDataNascimento = cunhada.dataNascimento;
      } else {
        if (!nome && podeCompletar(cunhada)) cadastro.conjugeNome = cunhada.nomeCompleto;
        if (!member.conjugeDataNascimento && cunhada.dataNascimento && podeCompletar(cunhada)) {
          cadastro.conjugeDataNascimento = cunhada.dataNascimento;
        }
        gravarNaFicha(cunhada, nome, member.conjugeDataNascimento);
      }
    }

    const filhos = [...(member.filhos ?? [])];
    for (const pessoa of daFamilia.filter((p) => idsDosFilhos.has(p.id) && editada(p))) {
      const ligado = filhos.findIndex((f) => f.familyPersonId === pessoa.id);
      const iguais = filhos.filter(
        (f) => !f.familyPersonId && mesmoNome(f.nome, pessoa.nomeCompleto),
      );
      const i = ligado >= 0 ? ligado : iguais.length === 1 ? filhos.indexOf(iguais[0]!) : -1;
      const nascimento = pessoa.dataNascimento;
      const sexoDaFicha =
        pessoa.sexo === 'masculino' ? 'M' : pessoa.sexo === 'feminino' ? 'F' : null;
      if (i >= 0) {
        const filho = filhos[i]!;
        const novo: MemberChild = { ...filho, familyPersonId: pessoa.id };
        if (!novo.sexo && sexoDaFicha) novo.sexo = sexoDaFicha;
        if (fichaVale(pessoa)) {
          novo.nome = pessoa.nomeCompleto;
          if (nascimento) {
            novo.aniversarioDia = dia(nascimento);
            novo.aniversarioMes = mes(nascimento);
          }
        } else {
          // O cadastro não guarda o ano do filho: a ficha mantém o dela.
          const corrigida = nascimento
            ? new Date(
                Date.UTC(
                  nascimento.getUTCFullYear(),
                  filho.aniversarioMes - 1,
                  filho.aniversarioDia,
                  12,
                ),
              )
            : null;
          const mudou =
            nascimento &&
            (dia(nascimento) !== filho.aniversarioDia || mes(nascimento) !== filho.aniversarioMes);
          gravarNaFicha(pessoa, filho.nome, mudou ? corrigida : null);
        }
        filhos[i] = novo;
      } else if (nascimento && iguais.length === 0 && podeCompletar(pessoa)) {
        filhos.push({
          id: pessoa.id,
          nome: pessoa.nomeCompleto,
          aniversarioDia: dia(nascimento),
          aniversarioMes: mes(nascimento),
          sexo: sexoDaFicha,
          familyPersonId: pessoa.id,
        });
      }
    }
    if (JSON.stringify(filhos) !== JSON.stringify(member.filhos ?? [])) cadastro.filhos = filhos;

    const carimbo = { updatedAt: this.deps.clock.now(), updatedBy: ctx.uid };
    const mudouCadastro = (Object.keys(cadastro) as (keyof Member)[]).some((campo) =>
      campo === 'conjugeDataNascimento'
        ? !mesmaData(cadastro.conjugeDataNascimento ?? null, member.conjugeDataNascimento)
        : cadastro[campo] !== member[campo],
    );
    if (mudouCadastro) await memberRepository.update({ ...member, ...cadastro, ...carimbo });
    for (const ficha of fichas) await familyPersonRepository.update({ ...ficha, ...carimbo });

    const nomeFinal = (cadastro.conjugeNome ?? member.conjugeNome)?.trim();
    if (nomeFinal) {
      const integrantes = this.deps.paramasonicEntityMemberRepository;
      for (const i of await integrantes.listByConjuge(ctx.tenantId, member.id)) {
        if (i.nomeCompleto === nomeFinal) continue;
        await integrantes.update({ ...i, nomeCompleto: nomeFinal, ...carimbo });
      }
    }
    return ok({ cadastro: mudouCadastro, fichas: fichas.length, discordam });
  }
}
