# Painel de Métricas (especificação aprovada)

Aprovado por Luís em 20/12/2026 ("pode ir fazendo", seguindo as 14 sugestões, e "Aprovo" para a prévia). Prévia com dados de exemplo: artefato "Prévia do Painel de Métricas" no claude.ai.

## Perguntas que o Painel responde

1. Os Irmãos estão usando o Portal? Indicador principal: adesão do mês (Irmãos com conta que entraram ÷ contas ativas), meta de 50%, revista após 3 meses.
2. O Site traz gente nova? Visitas do público, origem e páginas de entrada.
3. Quantos buscaram contato? Cliques no WhatsApp, no e-mail e no telefone da Loja e envios do formulário de Contato, sem identificar ninguém.
4. A comunicação chega? Leitura e ciência dos Avisos e confirmações de presença do período (lidas só ao abrir o Painel).
5. O sistema está saudável e seguro? Erros (Sentry), logins que falharam, exclusões e espaço no CMS do Wix.

## Decisões

- Quem vê: só a Administração (`tenant:manage`).
- Onde: o Painel toma o lugar da Visão geral em `/admin/metricas`; Acessos, Site, Auditoria e Falhas ficam como telas de detalhe.
- Irmão afastado: 60 dias ou mais sem entrar. Frequência: "4 dias ou mais no mês" em vez de média.
- Leituras: frases por regras fixas, sem IA.
- Períodos: 7, 30 e 90 dias, mês fechado e intervalo livre dentro dos últimos 3 meses; comparação com o período anterior do mesmo tamanho.
- Porcentagem só quando o período anterior tiver 20 ou mais; abaixo disso, número puro; sem período anterior, "sem base".
- Gráficos desenhados no próprio Portal, sem biblioteca nova: linha por dia com o período anterior tracejado, mapa de calor dia da semana × hora, barras de origem, aparelho e páginas, barra de meta.
- Relatórios: mensal (pronto no dia 1, aviso nas Notificações do Portal para a Administração) e do período escolhido; PDF no timbrado só com números; Excel com dados tratados e nomes. Sem e-mail (exigiria serviço novo).
- Visual: identidade da Gestão VL6, celular primeiro; versão escura opcional.

## Fase 1: medições (20/12/2026)

- Blocos do dia no Wix: `site` (público anônimo), `siteIrmaos` (Irmão logado no Site), `portal` (sem `/admin`), `gestao` (`/admin`). Dias anteriores a 20/12/2026 só têm `site` e `portal`, com a mistura antiga.
- Marca de origem: `?origem=` ou `utm_source` no primeiro acesso da visita, limpa por `nomeDaMarca` (`modules/metricas/lib/canais.ts`). Links divulgados pela Loja devem levar a marca, por exemplo `https://www.vl6.com.br/?origem=instagram`.
- Contatos: `canalDoLink` conta WhatsApp com número (o botão de compartilhar não conta), `mailto:` e `tel:`; formulário com `data-contato="formulario"` conta no envio. Teto de 5 por canal por envio.
- Contagem de Irmãos nas telas atuais junta os três blocos com conta (`irmaosDosDias`).

## Fase 2: Painel e relatórios (21/12/2026)

- Tela: `/admin/metricas` (substitui a Visão geral; as abas continuam). Contas em `modules/metricas/lib/painel.ts` (puras, testadas); leitura em `lib/carregar-painel.ts` (Wix, Firestore só para Avisos, presença, contas e Auditoria).
- Período no endereço: `?dias=7|30|90`, `?mes=AAAA-MM` ou `?de=AAAA-MM-DD&ate=AAAA-MM-DD` (limitado ao detalhe guardado). Mês sem detalhe usa o resumo permanente.
- Relatórios: `GET /api/admin/metricas/relatorio?formato=pdf|xlsx&<período>` (só `tenant:manage`). PDF em `modules/metricas/reports/relatorio-pdf.tsx` (só números, brasão lido de `/branding/brasao.png`); Excel em `reports/relatorio-xlsx.ts` (abas Resumo, Dias, Irmãos, Páginas, Origens e contatos, Horários, Avisos, Presenças).
- Aviso mensal: a limpeza diária das Métricas, no dia 1 (horário de Brasília), notifica quem tem `tenant:manage` com o link `/admin/metricas?mes=AAAA-MM` (`lib/aviso-mensal.ts`, chave `metricas-relatorio:<mês>:<uid>`).
- Nova contagem: `entradas` (página em que a visita começou), desde 21/12/2026.
- Gráficos sem biblioteca (`components/graficos.tsx`): linha comparada com toque e mapa de calor. Cores validadas: Portal `#2d5aa8`, Site `#b8872a`, anterior `#a9b1bf`.
