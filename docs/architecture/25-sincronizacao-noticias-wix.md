# Sincronização de notícias entre o Portal do Irmão e o site VL6 (Wix)

O Portal fechado (portal.vl6.com.br) é a fonte; o site público (vl6.com.br, Wix) é a vitrine. Publicar uma vez só no Portal pode sair automaticamente no Wix, com portão editorial. O sentido inverso continua existindo para matéria criada direto no Wix, com anti-laço.

## Portal → Wix (publicação automática controlada)

Na ficha/formulário da notícia há o destino **Portal público (vl6.com.br)**, desligado por padrão. Só sai notícia que cumprir tudo ao mesmo tempo:

1. marcada no destino público (ato editorial de quem publica);
2. publicada no Portal;
3. categoria **Notícias** ou **Palavra do Venerável** (qualquer outra categoria não sai, mesmo marcada).

Nada de Irmãos, cartas, conhecimento, administração ou avisos internos: o sincronizador só conhece `News` e o serializador é de lista branca (título, subtítulo, texto, categoria, capa e data). Autor interno, vínculo com evento, metadados e EXIF nunca atravessam. No Wix, o autor é o membro **Redação** e a categoria é a mesma da notícia.

Texto: o campo opcional "Texto para o Portal público" é o que sai quando preenchido. Vazio, sai o texto da notícia exatamente como está, e a tela avisa isso. Use o texto separado quando a matéria interna tiver detalhe que não pode ir para a internet.

Como funciona no servidor (`apps/web/src/lib/content/wix-public-sync.ts`, puro em `wix-public-publish.ts`):

- Ao publicar, editar notícia publicada, despublicar, desmarcar ou excluir, a ação editorial grava primeiro no Portal e depois chama o sincronizador. Publicar no Portal nunca falha porque o Wix caiu.
- APIs oficiais do Wix: Blog Draft Posts (criar com `publish: true`, atualizar com `UPDATE_PUBLISH`, retirar com `UPDATE_REVERT_TO_DRAFT`), Categories (resolve o ID pelo nome, ou usa o ID configurado) e Media import (capa e imagens do conteúdo/galeria são importadas para a mídia do Wix; imagem que falhar fica de fora sem derrubar a matéria).
- HTML vira Ricos com parágrafos espaçados, intertítulos h2/h3, negrito/itálico/link, citação, listas, imagem e galeria.
- Idempotência: a notícia guarda `wixPostId`, `wixPostUrl`, estado, erro, hash do conteúdo e data da sincronização. Editar atualiza o mesmo post; hash igual não reenvia; desmarcar/despublicar/excluir volta o post a rascunho no Wix.
- Sem configuração, nada é enviado: a notícia fica `aguardando_configuracao` com aviso em linguagem humana na ficha. Erro do Wix vira estado `erro` com o motivo, sem desfazer a publicação interna. Salvar/publicar de novo tenta outra vez.
- A ficha mostra o estado real do destino público e o link quando está no ar. Nunca presumir publicação.

### Configuração única (passo de Luís)

1. No Wix, logado como dono da conta, abrir `manage.wix.com/account/api-keys` e gerar uma chave de API chamada, por exemplo, "Portal do Irmão VL6".
2. Restringir a chave ao site vl6.com.br e marcar só as permissões mínimas: **Manage Blog**, **Read Blog** e **Manage Media Manager**.
3. Na Vercel, no projeto do Portal, colar direto nas variáveis de ambiente de produção (sem passar por chat nem pelo repositório):
   - `WIX_API_KEY`: a chave gerada;
   - `WIX_SITE_ID`: código que aparece depois de `/dashboard/` no endereço do painel do site no Wix;
   - `WIX_BLOG_AUTHOR_MEMBER_ID`: ID do membro autor "Redação" do site (o Blog exige um membro do site como autor; se não existir, criar o membro Redação no Wix antes);
   - opcionais: `WIX_CATEGORY_NOTICIAS_ID`, `WIX_CATEGORY_PALAVRA_VENERAVEL_ID` (sem eles, resolve pelo nome da categoria) e `WIX_MEDIA_FOLDER_ID` (pasta da mídia importada; sem ele, vai para a raiz da mídia).
4. Fazer redeploy na Vercel para as variáveis valerem. Depois disso, publicar no Portal com o destino marcado sai sozinho no vl6.com.br.

A integração GitHub do Wix não é usada: ela cria repositório novo só para código Velo, deixa o editor somente leitura para código e não sincroniza conteúdo nem liga o repositório do Portal.

### Limites e fase seguinte

- Agenda pública, galeria/acervo público e aniversariantes não entram nesta etapa. Ficam como fase seguinte, com coleções do CMS do Wix e aprovação própria (aniversariante só com consentimento, nome e dia/mês). Sessão de Loja não é pública por padrão.
- Imagem hospedada atrás de autenticação do Portal (rota interna do Acervo) não é importável pelo Wix e fica de fora da matéria pública; capa e fotos enviadas pelo formulário da notícia têm URL pública e entram.
- O visual do site público continua montado no editor do Wix; a API cuida de conteúdo, não de desenho. Brasões e logos oficiais nunca são gerados ou substituídos pelo sincronizador.
- Edição manual feita direto no Wix é sobrescrita na próxima sincronização daquela notícia: a fonte é o Portal.

## Wix → Portal (sentido inverso, já existente)

Matéria criada direto no blog do Wix, categoria **Notícias**, entra no Portal já publicada, pela mesma importação do botão "Importar do site VL6" e pela mesma regra do botão Publicar. A Palavra do Venerável criada direto no Wix fica de fora desse sentido. Decisão do Administrador em 15/12/2026: publicar direto, sem revisão, e não criar cron novo.

Anti-laço: a importação ignora qualquer post cuja URL conste em `wixPostUrl` de notícia do Portal, além do rodapé "Fonte original" já conhecido (inclusive de notícia excluída, que não volta). Matéria que nasceu no Portal nunca duplica ao voltar pelo feed.

| Caminho              | Quando roda                                                           | Onde está                                                                                                                             |
| -------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Aviso do Wix         | Na hora em que o post sai                                             | Automação do Wix "Post publicado" com a ação "Enviar requisição HTTP" para `POST /api/integrations/wix/blog-post-published?token=<segredo>` |
| Conferência diária   | Uma vez por dia, dentro do cron já existente `reconcile-news-archive` | `syncWixNews` roda antes da reconciliação com o Acervo                                                                                |
| Botão "Buscar agora" | Quando o Administrador quiser                                         | Publicar › Notícias, painel "Sincronização automática com o site VL6"                                                                 |

Os três caminhos usam `syncWixNews` (`apps/web/src/lib/content/sync-wix-news.ts`), que lê o feed público `https://www.vl6.com.br/blog-feed.xml`, filtra a categoria Notícias e compara o link de cada matéria com o rodapé "Fonte original" e com o mapa `wixPostUrl` das notícias do Portal. Quem tem `news:publish` recebe um aviso na Central de Avisos; os Irmãos não são notificados, como no botão Publicar.

Configuração do sentido inverso:

1. Na Vercel, defina `WIX_BLOG_WEBHOOK_SECRET` com um valor longo e aleatório. `WIX_BLOG_WEBHOOK_TENANT_ID` é opcional quando há uma só Loja.
2. No Wix, em Automações, crie uma automação com o gatilho "Post publicado" do Blog, a condição "Categoria inclui Notícias" e a ação "Enviar requisição HTTP": método POST, URL `https://portal.vl6.com.br/api/integrations/wix/blog-post-published?token=<segredo>`, corpo com todos os dados da automação.
3. Envie a requisição de teste da própria automação. A resposta traz quantas matérias foram importadas e quantas já estavam no Portal.

Se a automação falhar ou ficar desligada, a conferência diária traz as matérias no dia seguinte.

## Como Luís publica uma vez só

1. Criar ou abrir a notícia no Portal (Publicar agora ou ficha do acontecimento), categoria Notícias ou Palavra do Venerável.
2. Marcar **Portal público (vl6.com.br)** e, se preciso, preencher o texto só para o público.
3. Salvar e publicar no Portal. Com a configuração da Vercel feita, a matéria sai sozinha no vl6.com.br e a ficha mostra o link. Editar depois atualiza o mesmo post; despublicar ou desmarcar retira do ar.

## Revisão de docs/legal

Atualizado nesta mudança (inventário, Política, Termos e registro de versão): passa a existir envio controlado de conteúdo editorial marcado como público ao Wix, com lista branca de campos e padrão desligado. É novo compartilhamento com terceiro já conhecido da Loja, limitado ao conteúdo que a Administração marcar para o público; recomenda-se novo aceite quando o sistema de aceite estiver ativo, por ser nova finalidade de compartilhamento.
