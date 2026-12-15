# Sincronização das notícias do site VL6 (Wix) com o Portal

O site institucional (vl6.com.br) é a origem das matérias. Toda matéria das categorias **Notícias** e **Palavra do Venerável** publicada no blog do Wix entra no Portal já publicada, pela mesma importação do botão "Importar do site VL6" e pela mesma regra do botão Publicar, cada uma na sua editoria: notícia em Notícias, Palavra na categoria própria, com página própria e destaque próprio na tela principal, sem mistura em nenhuma tela.

Decisão do Administrador em 15/12/2026: publicar direto, sem revisão, e não criar cron novo.

## Como chega

| Caminho              | Quando roda                                                           | Onde está                                                                                                                             |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Aviso do Wix         | Na hora em que o post sai                                             | Automação do Wix "Post publicado" com a ação "Enviar requisição HTTP" para `POST /api/integrations/wix/blog-post-published?token=...` |
| Conferência diária   | Uma vez por dia, dentro do cron já existente `reconcile-news-archive` | `syncWixNews` roda antes da reconciliação com o Acervo                                                                                |
| Botão "Buscar agora" | Quando o Administrador quiser                                         | Publicar › Notícias, painel "Sincronização automática com o site VL6"                                                                 |

Os três caminhos usam `syncWixNews` (`apps/web/src/lib/content/sync-wix-news.ts`), que lê o feed público `https://www.vl6.com.br/blog-feed.xml`, separa as categorias Notícias e Palavra do Venerável e compara o link de cada matéria com o rodapé "Fonte original" das notícias do Portal, inclusive as excluídas. Uma matéria excluída no Portal não volta. Quem tem `news:publish` recebe um aviso na Central de Avisos; os Irmãos não são notificados, como no botão Publicar.

## Configuração

1. Na Vercel, defina `WIX_BLOG_WEBHOOK_SECRET` com um valor longo e aleatório. `WIX_BLOG_WEBHOOK_TENANT_ID` é opcional quando há uma só Loja.
2. No Wix, em Automações, crie uma automação com o gatilho "Post publicado" do Blog, a condição "Categoria inclui Notícias ou Palavra do Venerável" e a ação "Enviar requisição HTTP": método POST, URL `https://portal.vl6.com.br/api/integrations/wix/blog-post-published?token=<segredo>`, corpo com todos os dados da automação.
3. Envie a requisição de teste da própria automação. A resposta traz quantas matérias foram importadas e quantas já estavam no Portal.

Se a automação falhar ou ficar desligada, a conferência diária traz as matérias no dia seguinte.

## Revisão de docs/legal

Não exige atualização nem novo aceite. O fluxo só traz para o Portal matérias que já são públicas no site institucional da Loja, sem novo dado pessoal, finalidade, público ou retenção. O Portal não envia dados ao Wix; o Wix envia ao Portal apenas o aviso de publicação, protegido por segredo.

## Palavra do Venerável no Portal

A Palavra tem página própria em `/palavra-do-veneravel`, destaque próprio na tela principal ao lado da Gestão vigente e acesso de publicação próprio em `/palavra-do-veneravel/publicar`, restrito ao Venerável Mestre da Gestão vigente, pelo cargo, ou à Administração. O formulário pede só tema, linha de apoio opcional, texto e foto opcional, com prévia, salvar rascunho e publicar; título, endereço, categoria, saudação, assinatura e formatação são automáticos, sempre no padrão de hoje. Notícia e Palavra do Venerável são sempre públicas, nos dois lugares: publicou no Portal, sai também na página pública do Wix, sem marcação nem aprovação extra. Só o rascunho aguarda. Conteúdo realmente interno de outros módulos nunca sai por este fluxo.
