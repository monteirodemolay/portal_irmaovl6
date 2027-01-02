import { empresaAtual, grauInformadoPeloIrmao, contatosDoIrmao, ladosDoContato, type DadoDeContato,
  resolveAreaAtuacao,
  resolveEspecializacao,
  veioDeOutraLoja,
  type Member,
  type MemberCentralProfile,
} from '@vl6/domain';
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
  /** Em branco não é pendência: aparece só como "Opcional, em branco". */
  opcional?: boolean;
}

const SITUACAO_PROFISSIONAL = {
  ativo: 'Em atividade',
  aposentado: 'Aposentado',
  estudante: 'Estudante',
} as const;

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
 *
 * Todo campo guardado no cadastro e na Central tem linha aqui (pedido de
 * Luís, 30/12/2026: "sem suprimir informações"), inclusive os textos antigos
 * que nenhuma tela editava. Campo novo entra aqui junto com o formulário.
 */
export function dadosDoCadastro(
  member: Member,
  central: MemberCentralProfile | null = null,
  /** Só quem edita o cadastro lê as observações internas da Secretaria. */
  { verObservacoes = false }: { verObservacoes?: boolean } = {},
): Partial<Record<ParteDoPerfil, LinhaDoCadastro[]>> {
  const e = member.endereco;
  const limpo = (v: string | null | undefined) => v?.trim() || null;
  const endereco = e
    ? [
        [e.logradouro, e.numero].filter(Boolean).join(', '),
        e.bairro,
        [e.cidade, e.estado].filter(Boolean).join(', '),
        e.cep ? `CEP ${e.cep}` : null,
        e.pais && e.pais !== 'Brasil' ? e.pais : null,
      ]
        .filter((p) => p?.trim())
        .join(' · ')
    : null;
  const opc = (rotulo: string, valor: string | null | undefined): LinhaDoCadastro => ({
    rotulo,
    valor: limpo(valor),
    opcional: true,
  });
  /** Só quando existe: dado antigo ou que não se aplica a todos. */
  const seHouver = (rotulo: string, valor: string | null | undefined): LinhaDoCadastro[] =>
    limpo(valor) ? [{ rotulo, valor: limpo(valor) }] : [];
  /** Valor antigo do cadastro que ficou diferente do que vale hoje. */
  const antigo = (rotulo: string, velho?: string | null, atual?: string | null) =>
    limpo(velho) && limpo(atual) && limpo(velho) !== limpo(atual) ? seHouver(rotulo, velho) : [];
  const links = central?.externalLinks;
  const contatos = contatosDoIrmao(member, central);
  // Depois de unido, o grau aparece nas jornadas, não aqui.
  const informado = grauInformadoPeloIrmao(member);
  /** O registro antigo só aparece enquanto discorda e ninguém escolheu. */
  const contatoAntigo = (rotulo: string, dado: DadoDeContato) => {
    if (member.dadosUnificados?.includes(dado)) return [];
    const lados = ladosDoContato(dado, member, central);
    return antigo(rotulo, lados.antigo, lados.atual);
  };
  const deOutraLoja = veioDeOutraLoja(member);
  const temConjuge = Boolean(limpo(member.conjugeNome));
  return {
    apresentacao: [
      opc('Interesses', central?.interesses),
      opc('Lojas visitadas', central?.lojasVisitadas),
      opc('Interesses maçônicos', central?.interessesMaconicos),
      ...contatoAntigo('Texto antigo do cadastro', 'apresentacao'),
    ],
    contatos: [
      { rotulo: 'WhatsApp', valor: contatos.whatsapp },
      { rotulo: 'Telefone', valor: limpo(member.telefone) },
      { rotulo: 'E-mail', valor: limpo(member.email) },
      opc('Instagram', contatos.instagram),
      opc('Facebook', contatos.facebook),
      opc('LinkedIn', contatos.linkedin),
      opc('Currículo Lattes', links?.lattes),
      opc('Site', links?.site),
      ...contatoAntigo('WhatsApp antigo', 'whatsapp'),
      ...contatoAntigo('Instagram antigo', 'instagram'),
      ...contatoAntigo('Facebook antigo', 'facebook'),
      ...contatoAntigo('LinkedIn antigo', 'linkedin'),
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
      // Data lançada acima do grau atual também aparece, para ser conferida.
      ...(member.grau === 'aprendiz' ? seHouver('Elevação', data(member.dataElevacao)) : []),
      ...(member.grau !== 'mestre' ? seHouver('Exaltação', data(member.dataExaltacao)) : []),
      {
        rotulo: 'Loja em que iniciou',
        valor: deOutraLoja ? limpo(member.lojaIniciacao) : 'Nossa Loja',
      },
      ...(deOutraLoja
        ? [
            { rotulo: 'Oriente da Loja de iniciação', valor: limpo(member.lojaIniciacaoOriente) },
            { rotulo: 'Potência da Loja de iniciação', valor: limpo(member.lojaIniciacaoPotencia) },
            { rotulo: 'Ingresso na nossa Loja', valor: data(member.dataIngressoLoja) },
            {
              rotulo: 'Chegou como',
              valor: member.grauIngresso ? MEMBER_DEGREE_LABELS[member.grauIngresso] : null,
            },
          ]
        : []),
      ...seHouver('Potência atual', member.potencia),
      ...seHouver(
        'Grau filosófico informado pelo Irmão',
        informado.grau
          ? `${informado.grau}º, ${informado.mostrar ? 'mostrado' : 'não mostrado'} no perfil`
          : null,
      ),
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
            // Do viúvo não se cobra contato nem data que ainda faltem.
            ...(member.estadoCivil === 'viuvo'
              ? [
                  ...seHouver('WhatsApp da cunhada', member.conjugeWhatsapp),
                  ...seHouver('Casamento', data(member.dataCasamento)),
                ]
              : [
                  { rotulo: 'WhatsApp da cunhada', valor: limpo(member.conjugeWhatsapp) },
                  { rotulo: 'Casamento', valor: data(member.dataCasamento) },
                ]),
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
      { rotulo: 'Empresa atual', valor: empresaAtual(member, central) },
      opc(
        'Situação profissional',
        member.situacaoProfissional ? SITUACAO_PROFISSIONAL[member.situacaoProfissional] : null,
      ),
      ...seHouver('Código da profissão (CBO)', member.profissaoCbo),
      opc('Área de atuação', resolveAreaAtuacao(central)?.label),
      opc('Especialização', resolveEspecializacao(central)?.label),
      opc('Formação principal', central?.formacao),
      opc('Resumo profissional', central?.resumoProfissional),
      opc('Competências', central?.competencias?.join(', ')),
      opc('Serviços', central?.servicos?.join(', ')),
      opc(
        'Histórico profissional',
        central?.historicoProfissional
          ?.map((h) => [h.empresa, h.cargo].filter(Boolean).join(', '))
          .join(' · '),
      ),
      opc(
        'Formações',
        central?.formacaoAcademica
          ?.map((f) => [f.curso, f.instituicao].filter(Boolean).join(', '))
          .join(' · '),
      ),
      opc(
        'Licenças e certificados',
        central?.certificados
          ?.map((c) => [c.nome, c.organizacao].filter(Boolean).join(', '))
          .join(' · '),
      ),
      opc(
        'Instituições e associações',
        central?.afiliacoes
          ?.map((a) => [a.nomeInstituicao, a.papel].filter(Boolean).join(', '))
          .join(' · '),
      ),
      ...seHouver(
        'Empresas do cadastro antigo',
        central?.negocios?.map((n) => n.nomeEmpresa).join(' · '),
      ),
    ],
    pessoais: [
      {
        rotulo: 'Nascimento',
        valor: data(member.dataNascimento) ?? diaMes(member.aniversarioDia, member.aniversarioMes),
      },
    ],
    endereco: [
      { rotulo: 'Endereço', valor: endereco || null },
      opc('Cidade mostrada no perfil', central?.cidadeExibicao),
    ],
    privacidade: [
      {
        rotulo: 'Instagram e WhatsApp da Loja',
        valor: member.autorizaDivulgacaoExterna ? 'Autorizado' : 'Não autorizado',
      },
    ],
    administracao: [
      { rotulo: 'Acesso ao Portal', valor: member.userId ? 'Já tem acesso' : 'Ainda sem acesso' },
      ...(member.situacao === 'falecido'
        ? [
            { rotulo: 'Falecimento', valor: data(member.dataFalecimento) },
            opc('Mensagem de homenagem', member.mensagemHomenagem),
          ]
        : []),
      ...(verObservacoes ? [opc('Observações', member.observacoes)] : []),
    ],
  };
}
