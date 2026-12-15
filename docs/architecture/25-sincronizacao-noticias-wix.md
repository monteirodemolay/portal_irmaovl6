# Sincronização das notícias do site VL6 (Wix) com o Portal

O site institucional (vl6.com.br) é a origem das matérias. Toda matéria da categoria **Notícias** publicada no blog do Wix entra no Portal já publicada, pela mesma importação do botão "Importar do site VL6" e pela mesma regra do botão Publicar. A Palavra do Venerável fica de fora até ganhar espaço próprio no Portal.

Decisão do Administrador em 15/12/2026: publicar direto, sem revisão, e não criar cron novo.

## Como chega

| Caminho              | Quando roda                                                           | Onde está                                                                                                                             |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Aviso do Wix         | Na hora em que o post sai                                             | Automação do Wix "Post publicado" com a ação "Enviar requisição HTTP" para `POST /api/integrations/wix/blog-post-published?token=...` |
| Conferência diária   | Uma vez por dia, dentro do cron já existente `reconcile-news-archive` | `syncWixNews` roda antes da reconciliação com o Acervo                                                                                |
| Botão "Buscar agora" | Quando o Administrador quiser                                         | Publicar › Notícias, painel "Sincronização automática com o site VL6"                                                                 |

Os três caminhos usam `syncWixNews` (`apps/web/src/lib/content/sync-wix-news.ts`), que lê o feed público `https://www.vl6.com.br/blog-feed.xml`, filtra a categoria Notícias e compara o link de cada matéria com o rodapé "Fonte original" das notícias do Portal, inclusive as excluídas. Uma matéria excluída no Portal não volta. Quem tem `news:publish` recebe um aviso na Central de Avisos; os Irmãos não são notificados, como no botão Publicar.

O gatilho do Wix ("Novo post publicado") não tem filtro de categoria, então a automação avisa o Portal a cada matéria do blog, inclusive a Palavra do Venerável. Quando o feed já lista a matéria avisada, vale a categoria do feed. Quando ainda não lista, a matéria é importada na hora, exceto se o endereço segue o padrão da Palavra do Venerável (`/post/palavra-do-venerável-DD-MM-AAAA`).

## Configuração

1. Na Vercel, defina `WIX_BLOG_WEBHOOK_SECRET` com um valor longo e aleatório. `WIX_BLOG_WEBHOOK_TENANT_ID` é opcional quando há uma só Loja.
2. No Wix, em Automações, crie uma automação com o gatilho "Post publicado" do Blog, a condição "Categoria inclui Notícias" e a ação "Enviar requisição HTTP": método POST, URL `https://portal.vl6.com.br/api/integrations/wix/blog-post-published?token=<segredo>`, corpo com todos os dados da automação.
3. Envie a requisição de teste da própria automação. A resposta traz quantas matérias foram importadas e quantas já estavam no Portal.

Se a automação falhar ou ficar desligada, a conferência diária traz as matérias no dia seguinte.

## Revisão de docs/legal

Não exige atualização nem novo aceite. O fluxo só traz para o Portal matérias que já são públicas no site institucional da Loja, sem novo dado pessoal, finalidade, público ou retenção. O Portal não envia dados ao Wix; o Wix envia ao Portal apenas o aviso de publicação, protegido por segredo.
