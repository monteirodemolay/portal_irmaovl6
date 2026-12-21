# 38. Economia de CPU na Vercel

Em 21/12/2026 a Vercel avisou que o time (plano Hobby) tinha usado 75% das 4 horas grátis de CPU ativa (Fluid Active CPU) do ciclo. Passando de 100%, os projetos são pausados até a virada do ciclo, e o Portal e o Site saem do ar. No plano Hobby a Vercel não mostra o gasto por função, então as mudanças abaixo saíram da leitura do código.

## Regras

1. Links internos usam `@/components/link`, não `next/link` direto. Esse componente desliga o pré-carregamento automático (`prefetch={false}`). Como todas as páginas são dinâmicas (o layout raiz lê `headers()` e `cookies()`), cada link visível pré-carregado rodava o servidor (layout raiz, sessão, Firestore) sem clique. Só passe `prefetch` num link quando houver motivo claro.
2. O middleware não roda para imagens, fontes, vídeos e PDFs da pasta `public` (ver `config.matcher` em `src/middleware.ts`). `sw.js`, `manifest.webmanifest`, `robots.txt` e `sitemap.xml` continuam passando, porque o domínio público trata esses endereços no middleware.
3. Não há envio de Web Vitals do navegador para `/api/v1/web-vitals`. Eram até 5 chamadas por página só para gerar log. O Sentry mede desempenho por amostragem.
4. Antes de criar consulta periódica no navegador (`setInterval` chamando o servidor) ou cron novo, pese o gasto de CPU e prefira intervalos longos.

## Ciclo

O ciclo do plano Hobby vira por volta do dia 5 de cada mês (o time foi criado em 05/08/2026). Os avisos da Vercel chegam em 75% e 90%.
