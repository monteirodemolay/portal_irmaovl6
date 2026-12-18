import type { Metadata } from 'next';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { readWixPublicConfig } from '@/lib/content/wix-public-sync';
import { SecaoEditor, type Campo } from '@/modules/public-site/components/secao-editor';
import { AtualizarSiteButton } from '@/modules/public-site/components/atualizar-site-button';
import {
  parseSecao,
  SECAO_CHAVES,
  SECAO_TITULOS,
  SITE_PADRAO,
  type SecaoChave,
} from '@/modules/public-site/lib/site-content';
import { lerSecoes } from '@/modules/public-site/lib/wix-site-api';

export const metadata: Metadata = { title: 'Site público · Painel' };
export const dynamic = 'force-dynamic';

const DIAS = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

const CAMPOS: Record<SecaoChave, { descricao: string; campos: Campo[] }> = {
  inicio: {
    descricao:
      'Faixa de aviso, abertura, próxima sessão, números, chamada da Palavra e fotos do Instagram.',
    campos: [
      {
        tipo: 'checkbox',
        chave: 'aviso.ativo',
        rotulo: 'Mostrar a faixa de aviso no topo',
        ajuda: 'Ex.: recesso, sessão especial, evento aberto.',
      },
      { tipo: 'texto', chave: 'aviso.texto', rotulo: 'Texto da faixa' },
      {
        tipo: 'url',
        chave: 'aviso.link',
        rotulo: 'Link da faixa (opcional)',
        ajuda: 'https://… ou um caminho do site, como /inicio/noticias',
      },
      { tipo: 'texto', chave: 'heroEtiqueta', rotulo: 'Etiqueta acima do título' },
      { tipo: 'texto', chave: 'heroTitulo', rotulo: 'Título principal' },
      { tipo: 'textarea', chave: 'heroTexto', rotulo: 'Texto de apresentação' },
      {
        tipo: 'url',
        chave: 'heroImagemUrl',
        rotulo: 'Foto de abertura',
        ajuda: 'Endereço da foto no Wix Media (https://static.wixstatic.com/…)',
      },
      {
        tipo: 'select',
        chave: 'sessao.diaSemana',
        rotulo: 'Dia das sessões',
        opcoes: DIAS.map((d, i) => ({ valor: i, rotulo: d })),
      },
      { tipo: 'hora', chave: 'sessao.hora', rotulo: 'Horário' },
      {
        tipo: 'data',
        chave: 'sessao.recessoAte',
        rotulo: 'Recesso até (último dia)',
        ajuda:
          'Deixe vazio fora do recesso. A contagem de dias usa a primeira sessão depois desta data.',
      },
      {
        tipo: 'lista',
        chave: 'numeros',
        rotulo: 'Números da Loja (até 4)',
        item: 'Número',
        campos: [
          { tipo: 'texto', chave: 'valor', rotulo: 'Valor' },
          { tipo: 'texto', chave: 'rotulo', rotulo: 'Legenda' },
        ],
      },
      { tipo: 'textarea', chave: 'palavraChamada', rotulo: 'Chamada da Palavra do Venerável' },
      { tipo: 'texto', chave: 'instagram.usuario', rotulo: 'Perfil do Instagram (sem @)' },
      {
        tipo: 'lista',
        chave: 'instagram.posts',
        rotulo: 'Fotos da faixa do Instagram',
        item: 'Foto',
        ajuda: 'Escolha as fotos que passam na faixa. O link pode apontar para o post.',
        campos: [
          { tipo: 'url', chave: 'imagemUrl', rotulo: 'Foto (endereço)' },
          { tipo: 'url', chave: 'link', rotulo: 'Link do post' },
          { tipo: 'texto', chave: 'legenda', rotulo: 'Descrição da foto' },
        ],
      },
    ],
  },
  gestao: {
    descricao: 'Nome, lema e cargos publicados. Só nome, cargo e retrato oficial.',
    campos: [
      { tipo: 'texto', chave: 'nome', rotulo: 'Nome da Gestão' },
      { tipo: 'texto', chave: 'lema', rotulo: 'Lema (sem aspas)' },
      { tipo: 'textarea', chave: 'texto', rotulo: 'Apresentação' },
      {
        tipo: 'lista',
        chave: 'cargos',
        rotulo: 'Cargos',
        item: 'Cargo',
        campos: [
          { tipo: 'texto', chave: 'cargo', rotulo: 'Cargo' },
          { tipo: 'texto', chave: 'nome', rotulo: 'Nome' },
          { tipo: 'url', chave: 'fotoUrl', rotulo: 'Retrato oficial (endereço)' },
        ],
      },
    ],
  },
  historia: {
    descricao: 'Texto integral da História da Loja.',
    campos: [
      { tipo: 'texto', chave: 'etiqueta', rotulo: 'Etiqueta' },
      { tipo: 'texto', chave: 'titulo', rotulo: 'Título' },
      { tipo: 'textarea', chave: 'resumo', rotulo: 'Resumo' },
      { tipo: 'blocos', chave: 'blocos', rotulo: 'Texto' },
    ],
  },
  'a-maconaria': {
    descricao:
      'Texto integral de A Maçonaria. Cada título vira um item do sumário e um link direto.',
    campos: [
      { tipo: 'texto', chave: 'etiqueta', rotulo: 'Etiqueta' },
      { tipo: 'texto', chave: 'titulo', rotulo: 'Título' },
      { tipo: 'textarea', chave: 'resumo', rotulo: 'Resumo (vazio usa o primeiro parágrafo)' },
      { tipo: 'blocos', chave: 'blocos', rotulo: 'Texto' },
    ],
  },
  'ex-veneraveis': {
    descricao: 'Galeria de honra, da gestão mais recente para a mais antiga.',
    campos: [
      {
        tipo: 'lista',
        chave: 'itens',
        rotulo: 'Ex-Veneráveis',
        item: 'Ex-Venerável',
        campos: [
          { tipo: 'texto', chave: 'gestao', rotulo: 'Gestão (ex.: 2025/2026)' },
          { tipo: 'texto', chave: 'nome', rotulo: 'Nome' },
          { tipo: 'url', chave: 'fotoUrl', rotulo: 'Retrato (endereço)' },
          {
            tipo: 'texto',
            chave: 'observacao',
            rotulo: 'Observação',
            ajuda: 'Ex.: "Iniciou o mandato" / "Concluiu o mandato" quando houve substituição.',
          },
        ],
      },
      { tipo: 'texto', chave: 'nota', rotulo: 'Nota ao fim da galeria' },
    ],
  },
  'linha-do-tempo': {
    descricao: 'Marcos da Loja, do mais antigo ao mais recente.',
    campos: [
      {
        tipo: 'lista',
        chave: 'itens',
        rotulo: 'Marcos',
        item: 'Marco',
        campos: [
          { tipo: 'texto', chave: 'data', rotulo: 'Data (ex.: 31/07/1947 ou 2007)' },
          { tipo: 'texto', chave: 'titulo', rotulo: 'Título curto' },
          { tipo: 'textarea', chave: 'texto', rotulo: 'Texto' },
          {
            tipo: 'url',
            chave: 'link',
            rotulo: 'Link (opcional)',
            ajuda: 'Ex.: a notícia do marco',
          },
        ],
      },
    ],
  },
  entidades: {
    descricao: 'Fraternidade Feminina, DeMolay, Filhas de Jó e outras entidades ligadas à Loja.',
    campos: [
      { tipo: 'textarea', chave: 'resumo', rotulo: 'Apresentação da página' },
      {
        tipo: 'lista',
        chave: 'itens',
        rotulo: 'Entidades',
        item: 'Entidade',
        campos: [
          { tipo: 'texto', chave: 'nome', rotulo: 'Nome' },
          { tipo: 'texto', chave: 'tipo', rotulo: 'Tipo (ex.: Ordem DeMolay)' },
          { tipo: 'textarea', chave: 'descricao', rotulo: 'Descrição' },
          { tipo: 'url', chave: 'logoUrl', rotulo: 'Logo (endereço)' },
          { tipo: 'url', chave: 'instagram', rotulo: 'Instagram' },
          { tipo: 'url', chave: 'link', rotulo: 'Site ou outro link' },
        ],
      },
    ],
  },
  contato: {
    descricao: 'Dados institucionais públicos. Não coloque contato pessoal de Irmão.',
    campos: [
      { tipo: 'texto', chave: 'nomeOficial', rotulo: 'Nome oficial' },
      { tipo: 'texto', chave: 'cnpj', rotulo: 'CNPJ' },
      { tipo: 'texto', chave: 'endereco', rotulo: 'Endereço' },
      { tipo: 'url', chave: 'mapaUrl', rotulo: 'Link do mapa (Como chegar)' },
      { tipo: 'texto', chave: 'telefone', rotulo: 'Telefone (como aparece no site)' },
      {
        tipo: 'texto',
        chave: 'whatsapp',
        rotulo: 'WhatsApp do formulário (só números, com 55 e DDD)',
        ajuda: 'Ex.: 5564992840747. Vazio esconde o botão.',
      },
      { tipo: 'texto', chave: 'email', rotulo: 'E-mail público' },
      { tipo: 'texto', chave: 'reunioes', rotulo: 'Reuniões' },
      { tipo: 'textarea', chave: 'aviso', rotulo: 'Aviso da página de contato' },
      { tipo: 'url', chave: 'instagram', rotulo: 'Instagram' },
      { tipo: 'url', chave: 'facebook', rotulo: 'Facebook' },
      { tipo: 'url', chave: 'youtube', rotulo: 'YouTube' },
    ],
  },
};

/**
 * Painel do site público (Portal › Site público). Cada seção é gravada na
 * coleção SitePublico do Wix. Notícias e Palavra continuam sendo publicadas
 * como hoje (Nova publicação / Wix) e aparecem sozinhas no site.
 */
export default async function SitePublicoAdminPage() {
  await requirePagePermission('news:manage');
  const read = readWixPublicConfig();
  let gravadas: Awaited<ReturnType<typeof lerSecoes>> = {};
  let erro: string | null = null;
  if ('config' in read) {
    try {
      gravadas = await lerSecoes(read.config, fetch);
    } catch (e) {
      erro = `Não foi possível ler o Wix agora (${(e as Error).message}). Os textos abaixo são os de partida.`;
    }
  } else {
    erro = 'A chave do Wix (WIX_API_KEY) não está configurada.';
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Site público</h1>
        <p className="text-muted text-sm">
          O que o público vê em vl6.com.br. Tudo fica guardado no Wix (nada no banco do Portal).
          Notícias e Palavra do Venerável aparecem sozinhas quando publicadas.
        </p>
        <nav className="flex flex-wrap gap-2 text-sm">
          {SECAO_CHAVES.map((k) => (
            <a key={k} href={`#${k}`} className="border-border rounded-full border px-3 py-1">
              {SECAO_TITULOS[k]}
            </a>
          ))}
        </nav>
        <AtualizarSiteButton />
        {erro ? <p className="rounded-md bg-amber-50 p-3 text-sm text-red-800">{erro}</p> : null}
      </header>
      {SECAO_CHAVES.map((k) => (
        <SecaoEditor
          key={k}
          chave={k}
          titulo={SECAO_TITULOS[k]}
          descricao={CAMPOS[k].descricao}
          campos={CAMPOS[k].campos}
          inicial={
            (gravadas[k]
              ? parseSecao(k, gravadas[k]!.conteudo)
              : SITE_PADRAO[k]) as unknown as Record<string, unknown>
          }
          gravadoNoWix={Boolean(gravadas[k])}
        />
      ))}
    </div>
  );
}
