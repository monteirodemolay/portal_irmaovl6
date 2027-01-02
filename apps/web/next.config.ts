import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

const MEMORIA = '/admin/novo/teste-irmao/memoria';
const TELAS_UNIFICADAS: Array<[string, string]> = [
  ['/acervo', MEMORIA],
  ['/acervo/fotografias', `${MEMORIA}/fotos`],
  ['/acervo/audiovisual', `${MEMORIA}/fotos?tipo=videos`],
  ['/acervo/documentos', `${MEMORIA}/documentos`],
  ['/acervo/linha-do-tempo', `${MEMORIA}/linha-do-tempo`],
  ['/acervo/gestoes', `${MEMORIA}/linha-do-tempo?ver=gestoes`],
  ['/acervo/gestoes/:gestaoId', `${MEMORIA}/gestoes/:gestaoId`],
  ['/acervo/pessoas', `${MEMORIA}/pessoas`],
  ['/acervo/constelacao', `${MEMORIA}/constelacao`],
  ['/acervo/exposicoes', `${MEMORIA}/colecoes`],
  ['/acervo/exposicoes/:slug', `${MEMORIA}/colecoes/exposicao/:slug`],
  ['/acervo/colecoes', `${MEMORIA}/colecoes`],
  ['/acervo/colecoes/:slug', `${MEMORIA}/colecoes/colecao/:slug`],
  ['/acervo/contribuir', '/admin/novo/teste-irmao/contribuir'],
  ['/acervo/descobrir', MEMORIA],
  ['/acervo/pesquisar', MEMORIA],
  ['/acervo/pessoas/:memberId', '/admin/novo/teste-irmao/comunidade/:memberId'],
  // Um só padrão (31/12/2026): telas repetidas levam à tela que ficou.
  ['/acervo/biblioteca', '/admin/novo/teste-irmao/biblioteca'],
  ['/acervo/eventos', `${MEMORIA}/fotos`],
  ['/dashboard', '/admin/novo/teste-irmao'],
  ['/arquivos', `${MEMORIA}/documentos`],
  ['/irmaos/galeria-de-honra', '/admin/novo/teste-irmao/galeria-de-honra'],
  // Porta única de publicação (31/12/2026): três telas viraram uma.
  ['/admin/publicacoes/novo', '/admin/novo/publicar/registrar'],
  ['/admin/novo/evento', '/admin/novo/publicar'],
  ['/admin/acervo/publicar', '/admin/novo/publicar'],
  // Junção das telas repetidas da Gestão (01/01/2027): nove viraram três.
  ['/admin/conteudo/aviso-topo', '/admin/conteudo/avisos/novo?para=site'],
  ['/admin/conteudo/notificacoes/nova', '/admin/conteudo/avisos/novo?para=irmaos'],
  ['/admin/acervo/lixeira', '/admin/lixeira?tipo=fotos'],
  ['/admin/acervo/biblioteca/lixeira', '/admin/lixeira?tipo=livros'],
  ['/admin/cripta/manutencao', '/admin/cripta/ensaios'],
  ['/admin/cripta/demonstracao', '/admin/cripta/ensaios/demonstracao'],
  ['/admin/cripta/laboratorio', '/admin/cripta/ensaios/laboratorio'],
  ['/cripta-demonstracao', '/admin/cripta/ensaios/demonstracao'],
  ['/cripta-laboratorio', '/admin/cripta/ensaios/laboratorio'],
  ['/admin/pessoas/central', '/admin/novo/teste-irmao/comunidade?filtro=perfil-suspenso'],
];

const nextConfig: NextConfig = {
  // Os pacotes do monorepo são consumidos como TypeScript-fonte (não
  // pré-compilados) — ver docs/architecture/02-estrutura-diretorios.md.
  transpilePackages: ['@vl6/ui', '@vl6/domain', '@vl6/infra', '@vl6/shared'],
  // Inlina o SHA do commit (variável de sistema da Vercel, vazia fora dela)
  // e o horário do build no bundle do cliente — usado pelas telas de erro
  // (`error.tsx`/`global-error.tsx`) e pelo `release` do Sentry pra saber
  // exatamente qual deploy está no ar quando "Algo deu errado" aparece. Ver
  // `src/lib/observability/deploy-info.ts`.
  env: {
    NEXT_PUBLIC_DEPLOY_SHA: process.env.VERCEL_GIT_COMMIT_SHA ?? '',
    NEXT_PUBLIC_DEPLOY_BUILT_AT: new Date().toISOString(),
  },
  // `pdf-parse` carrega `pdfjs-dist` (build "legacy"), que mexe em globals
  // assumindo Node "puro" ou browser real — o bundle webpack do runtime de
  // Server Actions (`action-browser`) não é nem um nem outro, e quebra com
  // "Object.defineProperty called on non-object" se esses pacotes forem
  // empacotados por ele. Marcá-los externos faz o Next usar `require()` do
  // Node direto em vez de empacotar.
  serverExternalPackages: ['pdf-parse', 'pdfjs-dist'],
  // Deploy mais rápido: o ESLint roda pelo script `pnpm lint`, fora do
  // build de produção (era parte dos ~53s de "Linting and checking validity
  // of types"). A checagem de tipos continua no build.
  eslint: { ignoreDuringBuilds: true },
  // Alinhado ao maior limite de arquivo aceito por uma Server Action no app
  // (MAX_TEMPLATE_SIZE_BYTES/MAX_ASSET_SIZE_BYTES = 15 MB, em
  // communication-actions.ts) — um limite global menor que a validação da
  // própria ação faz o Next rejeitar o corpo antes do código da aplicação
  // rodar, sem log nem tela de erro tratada (só a página de erro genérica).
  experimental: {
    // Reduz o pico de memória do build no worker de 8 GB da Vercel.
    webpackMemoryOptimizations: true,
    webpackBuildWorker: true,
    parallelServerCompiles: false,
    parallelServerBuildTraces: false,
    cpus: 1,
    serverActions: {
      bodySizeLimit: '20mb',
    },
  },
  // Hardening da API REST (docs/architecture/10-roadmap.md v1.3) — cabeçalhos
  // que não fazem sentido forçar no site/app (ex.: X-Frame-Options quebraria
  // qualquer futuro embed), mas são apropriados para respostas de API pura.
  async headers() {
    return [
      {
        // Todas as páginas (auditoria de 18/12/2026, M6): nenhuma tela do
        // Site ou do Portal pode ser emoldurada por outro site (login
        // incluído). Sem CSP de scripts por enquanto: entra depois, com
        // conferência visual, para não quebrar Wix, Instagram e fontes.
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=()' },
        ],
      },
      {
        source: '/api/v1/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
  // Reorganização da IA administrativa (docs/architecture) — cada rota antiga
  // do admin virou uma aba dentro de uma das 5 áreas consolidadas
  // (`/admin/pessoas`, `/admin/conteudo`, `/admin/acervo`,
  // `/admin/configuracoes`). `permanent: false` (307) enquanto a nova
  // estrutura estabiliza — promover pra 308 depois (ver plano).
  async redirects() {
    return [
      // Memória da Loja em portas (fase 2, aprovada por Luís em 21/12/2026):
      // as telas antigas do Acervo passam a abrir as páginas novas do Portal.
      // As telas antigas saíram do código em 31/12/2026 (um só padrão).
      ...TELAS_UNIFICADAS.map(([source, destination]) => ({
        source,
        destination,
        permanent: false,
      })),
      { source: '/admin/arquivos', destination: '/admin/acervo/arquivos', permanent: false },
      {
        source: '/admin/arquivos/novo',
        destination: '/admin/acervo/arquivos/novo',
        permanent: false,
      },
      { source: '/admin/biblioteca', destination: '/admin/acervo/biblioteca', permanent: false },
      {
        source: '/admin/biblioteca/novo',
        destination: '/admin/acervo/biblioteca/novo',
        permanent: false,
      },
      // Página de junção dos dados, retirada em 02/01/2027 a pedido de Luís.
      {
        source: '/admin/configuracoes/conferencia',
        destination: '/admin/novo/administracao',
        permanent: false,
      },
      // A Galeria antiga saiu em 02/01/2027: fotos e vídeos moram na Memória.
      ...['/admin/galeria', '/admin/acervo/galeria'].flatMap((source) =>
        [source, `${source}/:resto*`].map((origem) => ({
          source: origem,
          destination: '/admin/novo/memoria',
          permanent: false,
        })),
      ),
      { source: '/admin/avisos', destination: '/admin/conteudo/avisos', permanent: false },
      {
        source: '/admin/avisos/novo',
        destination: '/admin/conteudo/avisos/novo',
        permanent: false,
      },
      { source: '/admin/noticias', destination: '/admin/conteudo/noticias', permanent: false },
      {
        source: '/admin/noticias/nova',
        destination: '/admin/conteudo/noticias/nova',
        permanent: false,
      },
      {
        source: '/admin/noticias/:newsId',
        destination: '/admin/conteudo/noticias/:newsId',
        permanent: false,
      },
      { source: '/admin/agenda', destination: '/admin/conteudo/agenda', permanent: false },
      {
        source: '/admin/agenda/novo',
        destination: '/admin/conteudo/agenda/novo',
        permanent: false,
      },
      {
        source: '/admin/agenda/:eventId',
        destination: '/admin/conteudo/agenda/:eventId',
        permanent: false,
      },
      { source: '/admin/irmaos', destination: '/admin/pessoas/irmaos', permanent: false },
      {
        source: '/admin/irmaos/novo',
        destination: '/admin/pessoas/irmaos/novo',
        permanent: false,
      },
      {
        source: '/admin/irmaos/:memberId',
        destination: '/admin/pessoas/irmaos/:memberId',
        permanent: false,
      },
      { source: '/admin/usuarios', destination: '/admin/pessoas/usuarios', permanent: false },
      { source: '/admin/gestoes', destination: '/admin/pessoas/gestoes', permanent: false },
      {
        source: '/admin/gestoes/nova',
        destination: '/admin/pessoas/gestoes/nova',
        permanent: false,
      },
      {
        source: '/admin/gestoes/:termId',
        destination: '/admin/pessoas/gestoes/:termId',
        permanent: false,
      },
      { source: '/admin/permissoes', destination: '/admin/pessoas/permissoes', permanent: false },
      { source: '/admin/loja', destination: '/admin/pessoas/loja', permanent: false },
      {
        source: '/admin/integracoes',
        destination: '/admin/configuracoes/integracoes',
        permanent: false,
      },
      {
        source: '/admin/configuracoes',
        destination: '/admin/configuracoes/geral',
        permanent: false,
      },
      // Módulo "Irmãos" — unifica "Meu Perfil" (`/perfil`) e "Central VL6"
      // (`/central`) num único item de menu com abas Diretório/Meu Espaço.
      { source: '/perfil', destination: '/irmaos/meu-espaco', permanent: false },
      { source: '/central', destination: '/irmaos', permanent: false },
      { source: '/central/:memberId', destination: '/irmaos/:memberId', permanent: false },
    ];
  },
};

/**
 * `withSentryConfig` só faz algo em build quando `SENTRY_AUTH_TOKEN`/`org`/
 * `project` estão setados (upload de sourcemaps) — sem eles, o plugin apenas
 * pula essa etapa (docs/architecture/10-roadmap.md v1.3, "alertas de erro").
 * A instrumentação de erro em si (`src/instrumentation*.ts`) não depende
 * disso, só do DSN.
 */
// Sem token, o plugin do Sentry não entra no build. Ele só serviria
// para enviar sourcemaps e pesava na memória do build de produção,
// que estourou em 17/12/2026. Com token, o comportamento é o mesmo.
export default process.env.SENTRY_AUTH_TOKEN
  ? withSentryConfig(nextConfig, {
      org: process.env.SENTRY_ORG,
      project: process.env.SENTRY_PROJECT,
      authToken: process.env.SENTRY_AUTH_TOKEN,
      // Mesmo SHA usado em `Sentry.init({ release })` (server e client) — sem
      // isso o plugin geraria um nome de release próprio na hora do upload de
      // sourcemap, que não bateria com o release setado em runtime, e os stack
      // traces no Sentry voltariam a aparecer minificados.
      release: { name: process.env.VERCEL_GIT_COMMIT_SHA },
      silent: true,
      widenClientFileUpload: false,
      webpack: { treeshake: { removeDebugLogging: true } },
    })
  : nextConfig;
