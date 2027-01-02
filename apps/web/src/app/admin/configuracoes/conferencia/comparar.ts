import {
  contatoParaGravar,
  DADOS_DE_CONTATO,
  DADO_EMPRESA,
  DADO_GRAU_FILOSOFICO,
  grauDaSecretaria,
  ladosDaEmpresa,
  ladosDoContato,
  mesmoContato,
  type ArchiveItem,
  type DadoDeContato,
  type FamilyPerson,
  type FamilyRelationship,
  type FileAsset,
  type GalleryAlbum,
  type LibraryItem,
  type Member,
  type MemberCentralProfile,
  type ParamasonicEntityMember,
  type PhilosophicalJourney,
} from '@vl6/domain';

/**
 * Compara os dados que ainda moram em mais de um lugar (documento 41,
 * unificação aprovada por Luís em 01/01/2027). Só lê: nada aqui grava.
 */
export const ASSUNTOS = [
  { chave: 'contatos', rotulo: 'Contatos e redes' },
  { chave: 'grau', rotulo: 'Grau filosófico' },
  { chave: 'acervo', rotulo: 'Fotos e documentos' },
  { chave: 'trabalho', rotulo: 'Trabalho e empresas' },
  { chave: 'familia', rotulo: 'Cunhada e filhos' },
] as const;
export type Assunto = (typeof ASSUNTOS)[number]['chave'];

/** `decidir`: discordam. `unir`: só no registro antigo. `igual`: já conferem. */
export type Resultado = 'decidir' | 'unir' | 'igual';

export interface Linha {
  id: string;
  assunto: Assunto;
  resultado: Resultado;
  /** Nome do Irmão, do álbum ou do documento. */
  titulo: string;
  dado: string;
  lados: { onde: string; valor: string }[];
  href: string | null;
  /** Cunhada da Fraternidade que pode ser ligada ao Irmão, com nome único nos dois lados. */
  ligacao?: { integranteId: string; memberId: string };
  /** Dado do Irmão que ainda não passou para o registro único. */
  uniao?: {
    memberId: string;
    dado: DadoDaUniao;
    /** Valor antigo que não serve como endereço: corrigir na ficha antes de unir. */
    invalido: boolean;
  };
}

export type DadoDaUniao = DadoDeContato | typeof DADO_GRAU_FILOSOFICO | typeof DADO_EMPRESA;

const ROTULO_DO_CONTATO: Record<DadoDeContato, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  whatsapp: 'WhatsApp',
  apresentacao: 'Texto de apresentação',
};

export interface DadosDaConferencia {
  irmaos: Member[];
  perfis: MemberCentralProfile[];
  jornadas: PhilosophicalJourney[];
  pessoas: FamilyPerson[];
  relacoes: FamilyRelationship[];
  integrantesDaFraternidade: ParamasonicEntityMember[];
  albuns: GalleryAlbum[];
  arquivos: FileAsset[];
  livros: LibraryItem[];
  itensDaMemoria: ArchiveItem[];
}

export function textoIgualavel(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const diaMes = (dia: number, mes: number) =>
  `${String(dia).padStart(2, '0')}/${String(mes).padStart(2, '0')}`;

/** Aniversário como dia e mês, e o ano quando existe nos dois lados. */
function nascimento(data: Date | null, dia?: number | null, mes?: number | null) {
  if (data) {
    return {
      diaMes: diaMes(data.getUTCDate(), data.getUTCMonth() + 1),
      ano: data.getUTCFullYear() as number | null,
    };
  }
  return dia && mes ? { diaMes: diaMes(dia, mes), ano: null } : null;
}
const escreverNascimento = (n: { diaMes: string; ano: number | null }) =>
  n.ano ? `${n.diaMes}/${n.ano}` : n.diaMes;

function agrupar<T>(itens: T[], chave: (item: T) => string | null): Map<string, T[]> {
  const mapa = new Map<string, T[]>();
  for (const item of itens) {
    const k = chave(item);
    if (k) mapa.set(k, [...(mapa.get(k) ?? []), item]);
  }
  return mapa;
}

export function compararDados(dados: DadosDaConferencia): Linha[] {
  const linhas: Linha[] = [];
  const perfis = new Map(dados.perfis.filter((p) => !p.deletedAt).map((p) => [p.memberId, p]));
  const jornadas = agrupar(dados.jornadas, (j) => j.memberId);
  const pessoas = new Map(dados.pessoas.filter((p) => !p.deletedAt).map((p) => [p.id, p]));
  const irmaos = dados.irmaos.filter((m) => !m.deletedAt && !m.contaTeste);
  const nomeDoIrmao = new Map(irmaos.map((m) => [m.id, m.nomeCompleto]));
  const relacoes = dados.relacoes.filter((r) => !r.deletedAt);
  const integrantes = dados.integrantesDaFraternidade.filter((i) => !i.deletedAt);

  const soltas = integrantes.filter((i) => !i.conjugeDeMemberId && !i.memberId && i.nomeCompleto);
  const soltasPorNome = agrupar(soltas, (i) => textoIgualavel(i.nomeCompleto!));
  const cunhadasPorNome = agrupar(irmaos, (m) =>
    m.conjugeNome ? textoIgualavel(m.conjugeNome) : null,
  );

  for (const irmao of irmaos) {
    const perfil = perfis.get(irmao.id);

    /** Uma linha por dado que existe no registro antigo. */
    const comparar = (
      assunto: Assunto,
      dado: string,
      antigo: { onde: string; valor: string | null | undefined },
      atual: { onde: string; valor: string | null | undefined },
      igualavel: (valor: string) => string,
    ) => {
      const a = antigo.valor?.trim();
      if (!a) return;
      const b = atual.valor?.trim();
      const resultado = !b ? 'unir' : igualavel(a) === igualavel(b) ? 'igual' : 'decidir';
      linhas.push({
        id: `${irmao.id}-${assunto}-${dado}`,
        assunto,
        resultado,
        titulo: irmao.nomeCompleto,
        dado,
        lados: [
          ...(b ? [{ onde: atual.onde, valor: b }] : []),
          ...(resultado === 'igual' ? [] : [{ onde: antigo.onde, valor: a }]),
        ],
        href: `/admin/pessoas/irmaos/${irmao.id}`,
      });
    };

    // Contatos e redes
    for (const dado of DADOS_DE_CONTATO) {
      const { atual, antigo } = ladosDoContato(dado, irmao, perfil);
      if (!antigo) continue;
      const unido = irmao.dadosUnificados?.includes(dado) ?? false;
      const igual = unido || (atual !== null && mesmoContato(dado, atual, antigo));
      const doZap = dado === 'whatsapp';
      const invalido = !igual && contatoParaGravar(dado, antigo) === null;
      linhas.push({
        id: `${irmao.id}-contatos-${dado}`,
        assunto: 'contatos',
        resultado: igual ? 'igual' : atual ? 'decidir' : 'unir',
        titulo: irmao.nomeCompleto,
        dado:
          ROTULO_DO_CONTATO[dado] +
          (unido
            ? ', já unido'
            : invalido && !atual
              ? ', endereço incompleto: corrigir na ficha'
              : ''),
        lados: [
          ...(atual ? [{ onde: doZap ? 'No contato' : 'No perfil', valor: atual }] : []),
          ...(igual
            ? []
            : [{ onde: doZap ? 'Nas redes do perfil' : 'No cadastro antigo', valor: antigo }]),
        ],
        href: `/admin/pessoas/irmaos/${irmao.id}`,
        uniao: unido ? undefined : { memberId: irmao.id, dado, invalido },
      });
    }

    /** Uma linha de dado que se une por Irmão: igual, só no antigo ou discordante. */
    const unir = (
      assunto: Assunto,
      dado: DadoDaUniao,
      rotulo: string,
      antigo: { onde: string; valor: string | null },
      atual: { onde: string; valor: string | null },
      mesmo: boolean,
    ) => {
      if (!antigo.valor) return;
      const unido = irmao.dadosUnificados?.includes(dado) ?? false;
      const igual = unido || mesmo;
      linhas.push({
        id: `${irmao.id}-${assunto}-${dado}`,
        assunto,
        resultado: igual ? 'igual' : atual.valor ? 'decidir' : 'unir',
        titulo: irmao.nomeCompleto,
        dado: rotulo + (unido ? ', já unido' : ''),
        lados: [
          ...(atual.valor ? [{ onde: atual.onde, valor: atual.valor }] : []),
          ...(igual ? [] : [{ onde: antigo.onde, valor: antigo.valor }]),
        ],
        href: `/admin/pessoas/irmaos/${irmao.id}`,
        uniao: unido ? undefined : { memberId: irmao.id, dado, invalido: false },
      });
    };

    // Grau filosófico
    const jornadasDele = jornadas.get(irmao.id) ?? [];
    const daSecretaria = grauDaSecretaria(jornadasDele);
    const doIrmao = jornadasDele.find((j) => j.informadoPeloIrmao && !j.deletedAt);
    unir(
      'grau',
      DADO_GRAU_FILOSOFICO,
      'Grau filosófico',
      {
        onde: 'Informado pelo Irmão',
        valor: irmao.grauFilosofico ? `Grau ${irmao.grauFilosofico}` : null,
      },
      daSecretaria
        ? { onde: 'Lançado pela Secretaria', valor: `Grau ${daSecretaria}` }
        : { onde: 'Nas jornadas', valor: doIrmao ? `Grau ${doIrmao.grau}` : null },
      daSecretaria === irmao.grauFilosofico,
    );

    // Trabalho
    const empresa = ladosDaEmpresa(irmao, perfil);
    unir(
      'trabalho',
      DADO_EMPRESA,
      'Empresa',
      { onde: 'Campo Empresa', valor: empresa.antigo },
      { onde: 'Em Onde trabalhou', valor: empresa.atual },
      empresa.igual,
    );

    // Cunhada
    const vinculadas = relacoes.flatMap((r) => {
      const daqui = r.fromKind === 'member' && r.fromId === irmao.id;
      const praCa = r.toKind === 'member' && r.toId === irmao.id;
      if (!daqui && !praCa) return [];
      const outra = daqui ? { kind: r.toKind, id: r.toId } : { kind: r.fromKind, id: r.fromId };
      return [{ relacao: r.relationKind, daqui, outra }];
    });
    const cunhada = vinculadas
      .filter((v) => v.relacao === 'spouse_of' || v.relacao === 'partner_of')
      .map((v) => (v.outra.kind === 'familyPerson' ? pessoas.get(v.outra.id) : undefined))
      .find((p) => p?.managedByMemberId === irmao.id);
    comparar(
      'familia',
      'Nome da cunhada',
      { onde: 'No cadastro do Irmão', valor: irmao.conjugeNome },
      { onde: 'Na ficha da família', valor: cunhada?.nomeCompleto },
      textoIgualavel,
    );
    const nascCadastro = nascimento(
      irmao.conjugeDataNascimento,
      irmao.conjugeAniversarioDia,
      irmao.conjugeAniversarioMes,
    );
    const nascFicha = nascimento(cunhada?.dataNascimento ?? null);
    const semAno = !nascCadastro?.ano || !nascFicha?.ano;
    comparar(
      'familia',
      'Aniversário da cunhada',
      {
        onde: 'No cadastro do Irmão',
        valor: nascCadastro && escreverNascimento(nascCadastro),
      },
      { onde: 'Na ficha da família', valor: nascFicha && escreverNascimento(nascFicha) },
      (valor) => (semAno ? valor.slice(0, 5) : valor),
    );

    // Cunhada na Fraternidade: ligada ao Irmão, ou só com o mesmo nome.
    const nomeDaCunhada = irmao.conjugeNome?.trim();
    const ligada = integrantes.find((i) => i.conjugeDeMemberId === irmao.id);
    if (nomeDaCunhada && ligada?.nomeCompleto) {
      comparar(
        'familia',
        'Cunhada na Fraternidade',
        { onde: 'Na Fraternidade', valor: ligada.nomeCompleto },
        { onde: 'No cadastro do Irmão', valor: nomeDaCunhada },
        textoIgualavel,
      );
    } else if (nomeDaCunhada) {
      // Nome igual não liga pessoas: pode ser homônima. Alguém confirma.
      const chave = textoIgualavel(nomeDaCunhada);
      const mesmoNome = soltasPorNome.get(chave)?.[0];
      if (mesmoNome) {
        const unica =
          soltasPorNome.get(chave)!.length === 1 && cunhadasPorNome.get(chave)!.length === 1;
        linhas.push({
          id: `${irmao.id}-familia-fraternidade`,
          assunto: 'familia',
          resultado: 'decidir',
          titulo: irmao.nomeCompleto,
          dado: unica
            ? 'Mesmo nome, sem ligação: confirmar se é a mesma pessoa'
            : 'Mais de uma pessoa com este nome: conferir antes de ligar',
          ligacao: unica ? { integranteId: mesmoNome.id, memberId: irmao.id } : undefined,
          lados: [
            { onde: 'No cadastro do Irmão', valor: nomeDaCunhada },
            { onde: 'Na Fraternidade', valor: mesmoNome.nomeCompleto! },
          ],
          href: `/admin/pessoas/irmaos/${irmao.id}`,
        });
      }
    }

    // Filhos
    const filhosDaFamilia = vinculadas
      .filter((v) => v.daqui && (v.relacao === 'parent_of' || v.relacao === 'adoptive_parent_of'))
      .map((v) =>
        v.outra.kind === 'member'
          ? nomeDoIrmao.get(v.outra.id)
          : pessoas.get(v.outra.id)?.nomeCompleto,
      )
      .filter((nome): nome is string => Boolean(nome));
    const primeiroNome = (nome: string) => textoIgualavel(nome).split(' ')[0];
    for (const filho of irmao.filhos ?? []) {
      const igual = filhosDaFamilia.find(
        (nome) => textoIgualavel(nome) === textoIgualavel(filho.nome),
      );
      const parecidos = filhosDaFamilia.filter(
        (nome) => primeiroNome(nome) === primeiroNome(filho.nome),
      );
      comparar(
        'familia',
        `Filho(a): ${filho.nome}`,
        { onde: 'Nos aniversários', valor: filho.nome },
        { onde: 'Na ficha da família', valor: igual ?? parecidos.join(', ') },
        textoIgualavel,
      );
      linhas[linhas.length - 1]!.id += `-${filho.id}`;
    }
  }

  // Fotos e documentos: levar para a Memória, sem os arquivos dos livros.
  const albunsLevados = new Set(dados.itensDaMemoria.map((i) => i.origemGalleryAlbumId));
  const arquivosLevados = new Set(dados.itensDaMemoria.map((i) => i.origemFileAssetId));
  const arquivosDeLivro = new Set(dados.livros.map((l) => l.fileId));
  const acervo = (id: string, titulo: string, dado: string, levado: boolean, href: string) =>
    linhas.push({
      id: `acervo-${id}`,
      assunto: 'acervo',
      resultado: levado ? 'igual' : 'unir',
      titulo,
      dado: `${dado}, ${levado ? 'já está na Memória' : 'só na tela antiga'}`,
      lados: [],
      href,
    });
  for (const album of dados.albuns) {
    if (album.deletedAt) continue;
    acervo(
      album.id,
      album.titulo,
      'Álbum da Galeria',
      albunsLevados.has(album.id),
      '/admin/acervo/galeria',
    );
  }
  for (const arquivo of dados.arquivos) {
    if (arquivo.deletedAt || arquivosDeLivro.has(arquivo.id)) continue;
    acervo(
      arquivo.id,
      arquivo.titulo,
      'Documento de Arquivos',
      arquivosLevados.has(arquivo.id),
      '/admin/acervo/arquivos',
    );
  }

  return linhas.sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
