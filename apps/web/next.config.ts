import type { NextConfig } from 'next';
import { withSentryConfig } from '@sentry/nextjs';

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
    // Teste de paralelismo do build na Vercel (worker de 2 cores e 8 GB):
    // usa os 2 cores e compilações/traces em paralelo, mantendo a
    // otimização de memória do webpack como proteção contra pico de RAM.
    webpackMemoryOptimizations: true,
    webpackBuildWorker: true,
    parallelServerCompiles: true,
    parallelServerBuildTraces: true,
    cpus: 2,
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
      // Endereços públicos atuais do Wix (vl6.com.br), vinculados à página
      // pública nova do Portal para não quebrar links no corte futuro de
      // domínio (docs/architecture/26). O Wix continua no ar como reserva;
      // estes redirecionamentos só valem neste app. Posts antigos caem na
      // leitura pública, que separa Notícia e Palavra pelo slug.
      { source: '/post/:slug', destination: '/inicio/noticias/:slug', permanent: false },
      { source: '/blog', destination: '/inicio/noticias', permanent: false },
      {
        source: '/blog/categories/palavra-do-veneravel',
        destination: '/inicio/palavra-do-veneravel',
        permanent: false,
      },
      {
        source: '/blog/categories/notícias',
        destination: '/inicio/noticias',
        permanent: false,
      },
      { source: '/amaconaria', destination: '/inicio/a-maconaria', permanent: false },
      { source: '/historia', destination: '/inicio/historia', permanent: false },
      { source: '/exveneraveis', destination: '/inicio/ex-veneraveis', permanent: false },
      { source: '/linhadotempo', destination: '/inicio/linha-do-tempo', permanent: false },
      { source: '/contact-5', destination: '/inicio/contato', permanent: false },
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
      { source: '/admin/galeria', destination: '/admin/acervo/galeria', permanent: false },
      {
        source: '/admin/galeria/novo',
        destination: '/admin/acervo/galeria/novo',
        permanent: false,
      },
      {
        source: '/admin/galeria/:albumId',
        destination: '/admin/acervo/galeria/:albumId',
        permanent: false,
      },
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
export default withSentryConfig(nextConfig, {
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
});
