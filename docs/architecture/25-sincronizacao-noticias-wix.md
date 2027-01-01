# Sincronização de notícias entre o Portal do Irmão e o site VL6 (Wix)

O Portal fechado (portal.vl6.com.br) é a fonte; o site público (vl6.com.br, Wix) é a vitrine. Publicar uma vez só no Portal pode sair automaticamente no Wix, com portão editorial. O sentido inverso continua existindo para matéria criada direto no Wix, com anti-laço.

## Portal → Wix (publicação automática controlada)

**Notícias e Palavra do Venerável vão sempre para os dois lugares**, Portal do Irmão e página pública do Wix, sem marcação nem aprovação extra: nunca são conteúdo privado. Rascunho não sai; publicou no Portal, sincroniza no vl6.com.br. Qualquer outra categoria não sai.

Nada de Irmãos, cartas, conhecimento, administração ou avisos internos: o sincronizador só conhece `News` e o serializador é de lista branca (título, subtítulo, texto, categoria, capa e data). Autor interno, vínculo com evento, metadados e EXIF nunca atravessam. No Wix, o autor é o membro **Redação** e a categoria é a mesma da notícia.

Texto: o campo opcional "Texto para o Portal público" é o que sai quando preenchido. Vazio, sai o texto da notícia exatamente como está, e a tela avisa isso. Use o texto separado quando a matéria interna tiver detalhe que não pode ir para a internet.

Como funciona no servidor (`apps/web/src/lib/content/wix-public-sync.ts`, puro em `wix-public-publish.ts`):

- Ao publicar, editar notícia publicada, despublicar ou excluir, a ação editorial grava primeiro no Portal e depois chama o sincronizador. Publicar no Portal nunca falha porque o Wix caiu.
- APIs oficiais do Wix: Blog Draft Posts (criar com `publish: true`, atualizar com `UPDATE_PUBLISH`, retirar com `UPDATE_REVERT_TO_DRAFT`), Categories (resolve o ID pelo nome, ou usa o ID configurado) e Media import (capa e imagens do conteúdo/galeria são importadas para a mídia do Wix; imagem que falhar fica de fora sem derrubar a matéria).
- HTML vira Ricos com parágrafos espaçados, intertítulos h2/h3, negrito/itálico/link, citação, listas, imagem e galeria.
- Idempotência: a notícia guarda `wixPostId`, `wixPostUrl`, estado, erro, hash do conteúdo e data da sincronização. Editar atualiza o mesmo post; hash igual não reenvia; despublicar/excluir volta o post a rascunho no Wix.
- Sem configuração, nada é enviado: a notícia fica `aguardando_configuracao` com aviso em linguagem humana na ficha. Erro do Wix vira estado `erro` com o motivo, sem desfazer a publicação interna. Salvar/publicar de novo tenta outra vez.
- A ficha mostra o estado real do destino público e o link quando está no ar. Nunca presumir publicação.

### Configuração única (passo de Luís)

1. No Wix, logado como dono da conta, abrir `manage.wix.com/account/api-keys` e gerar uma chave de API chamada, por exemplo, "Portal do Irmão VL6".
2. Restringir a chave ao site vl6.com.br e marcar só as permissões mínimas: **Manage Blog**, **Read Blog** e **Manage Media Manager**.
3. Na Vercel, no projeto do Portal, colar a chave direto na variável de ambiente de produção `WIX_API_KEY` (sem passar por chat nem pelo repositório). Site, categorias Notícias/Palavra do Venerável e autor Redação já estão conferidos e são o padrão do código; `WIX_SITE_ID`, `WIX_BLOG_AUTHOR_MEMBER_ID`, `WIX_CATEGORY_NOTICIAS_ID`, `WIX_CATEGORY_PALAVRA_VENERAVEL_ID` e `WIX_MEDIA_FOLDER_ID` só servem para sobrescrever, se um dia mudarem.
4. Fazer redeploy na Vercel para a variável valer. Depois disso, publicar Notícias ou Palavra do Venerável no Portal sai sozinho no vl6.com.br.

A integração GitHub do Wix não é usada: ela cria repositório novo só para código Velo, deixa o editor somente leitura para código e não sincroniza conteúdo nem liga o repositório do Portal.

### Limites e fase seguinte

- Agenda pública, galeria/acervo público e aniversariantes não entram nesta etapa. Ficam como fase seguinte, com coleções do CMS do Wix e aprovação própria (aniversariante só com consentimento, nome e dia/mês). Sessão de Loja não é pública por padrão.
- Imagem hospedada atrás de autenticação do Portal (rota interna do Acervo) não é importável pelo Wix e fica de fora da matéria pública; capa e fotos enviadas pelo formulário da notícia têm URL pública e entram.
- O visual do site público continua montado no editor do Wix; a API cuida de conteúdo, não de desenho. Brasões e logos oficiais nunca são gerados ou substituídos pelo sincronizador.
- Edição manual feita direto no Wix é sobrescrita na próxima sincronização daquela notícia: a fonte é o Portal.

## Wix → Portal (sentido inverso, já existente)

Matéria criada direto no blog do Wix, nas categorias **Notícias** e **Palavra do Venerável**, entra no Portal já publicada, cada uma na sua editoria, pela mesma importação do botão "Importar do site VL6" e pela mesma regra do botão Publicar. A Palavra entra na categoria própria, com página própria e destaque próprio na tela principal, sem mistura com Notícias em nenhuma tela. Decisão do Administrador em 15/12/2026: publicar direto, sem revisão, e não criar cron novo.

Anti-laço: a importação ignora qualquer post cuja URL conste em `wixPostUrl` de notícia do Portal, além do rodapé "Fonte original" já conhecido (inclusive de notícia excluída, que não volta). Matéria que nasceu no Portal nunca duplica ao voltar pelo feed.

O rodapé "Fonte original" fica guardado na notícia, porque o anti-laço depende dele, mas não aparece na leitura, nem no Site nem no Portal (Luís, 01/01/2027). Quem o retira da exibição é `semRodapeDeImportacao` (`apps/web/src/lib/content/rodape-importacao.ts`).

| Caminho              | Quando roda                                                           | Onde está                                                                                                                                   |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Aviso do Wix         | Na hora em que o post sai                                             | Automação do Wix "Post publicado" com a ação "Enviar requisição HTTP" para `POST /api/integrations/wix/blog-post-published?token=<segredo>` |
| Conferência diária   | Uma vez por dia, dentro do cron já existente `reconcile-news-archive` | `syncWixNews` roda antes da reconciliação com o Acervo                                                                                      |
| Botão "Buscar agora" | Quando o Administrador quiser                                         | Publicar › Notícias, painel "Sincronização automática com o site VL6"                                                                       |

Os três caminhos usam `syncWixNews` (`apps/web/src/lib/content/sync-wix-news.ts`), que lê o blog pela API oficial do Wix, com a mesma `WIX_API_KEY` do sentido Portal → Wix, separa as categorias Notícias e Palavra do Venerável e compara o link de cada matéria com o rodapé "Fonte original" e com o mapa `wixPostUrl` das notícias do Portal. Quem tem `news:publish` recebe um aviso na Central de Avisos; os Irmãos não são notificados, como no botão Publicar.

Desde 31/12/2026 a lista das matérias e o texto de cada uma (`wix-blog-post.ts`) vêm da API, e não mais do RSS e da página `/post/<slug>`: esses endereços deixaram de existir quando www.vl6.com.br passou a ser servido pelo Portal, e o aviso falhava com "Feed do site VL6 respondeu 404". São conferidas as 20 notícias mais recentes, como no RSS. O RSS e a leitura da página só são tentados sem `WIX_API_KEY`.

O gatilho do Wix ("Novo post publicado") não tem filtro de categoria, então a automação avisa o Portal a cada matéria do blog, inclusive a Palavra do Venerável. O Portal espera alguns segundos, relê o mapa `wixPostId`/`wixPostUrl` (para não trazer de volta o que ele mesmo acabou de publicar no Wix) e importa na hora. Quando a lista já traz a matéria, vale a categoria dela; quando ainda não traz, vale a editoria indicada pelo endereço: Palavra do Venerável quando segue o padrão `/post/palavra-do-venerável-DD-MM-AAAA`, Notícias nos demais casos.

Configuração do sentido inverso:

1. Na Vercel, defina `WIX_BLOG_WEBHOOK_SECRET` com um valor longo e aleatório. `WIX_BLOG_WEBHOOK_TENANT_ID` é opcional quando há uma só Loja.
2. No Wix, em Automações, a automação "Avisar o Portal do Irmão de nova matéria no blog" (criada em 15/12/2026) usa o gatilho "Novo post publicado" do Blog, sem condição de categoria (o gatilho não oferece esse filtro), e a ação "Enviar requisição HTTP": método POST, URL `https://portal.vl6.com.br/api/integrations/wix/blog-post-published?token=<segredo>`, corpo com todos os dados da automação.
3. Envie a requisição de teste da própria automação. A resposta traz quantas matérias foram importadas e quantas já estavam no Portal.

Se a automação falhar ou ficar desligada, a conferência diária traz as matérias no dia seguinte.

## Como Luís publica uma vez só

1. Criar ou abrir a notícia no Portal (Publicar agora ou ficha do acontecimento), categoria Notícias ou Palavra do Venerável. Se preciso, preencher o texto só para o público.
2. Salvar e publicar no Portal. Com a chave configurada na Vercel, a matéria sai sozinha no vl6.com.br e a ficha mostra o link. Editar depois atualiza o mesmo post; despublicar ou excluir retira do ar.

## Revisão de docs/legal

Atualizado nesta mudança (inventário, Política, Termos e registro de versão): passa a existir envio de Notícias e Palavra do Venerável ao Wix, com lista branca de campos, sempre nos dois lugares. É novo compartilhamento com terceiro já conhecido da Loja, limitado a Notícias e Palavra do Venerável publicadas, que são sempre públicas nos dois lugares; recomenda-se novo aceite quando o sistema de aceite estiver ativo, por ser nova finalidade de compartilhamento.

## Palavra do Venerável no Portal

A Palavra tem página própria em `/palavra-do-veneravel`, destaque próprio na tela principal ao lado da Gestão vigente e acesso de publicação próprio em `/palavra-do-veneravel/publicar`, restrito ao Venerável Mestre da Gestão vigente, pelo cargo, ou à Administração. O formulário pede só tema, linha de apoio opcional, texto e foto opcional, com prévia, salvar rascunho e publicar; título, endereço, categoria, saudação, assinatura e formatação são automáticos, sempre no padrão de hoje. Ao publicar, a ação chama o mesmo sincronizador Portal → Wix: a Palavra aparece no Portal do Irmão e na página pública, sempre nos dois lugares. Só o rascunho aguarda.
