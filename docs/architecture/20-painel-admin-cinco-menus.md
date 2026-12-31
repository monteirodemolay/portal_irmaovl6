# 20. Painel administrativo em cinco menus

> **Nota de 31/12/2026:** a criação e a publicação passaram para a porta única (`/admin/novo/publicar`) e para a ficha do acontecimento. `/admin/publicacoes/novo`, `/admin/novo/evento` e `/admin/acervo/publicar` só redirecionam. Vale o documento [29](./29-gestao-vl6-areas.md).

Data: 06/12/2026. Refação do painel `/admin`, pedida para concentrar a publicação e acabar com telas repetidas. **Substituído em 19/12/2026 pelo documento 29 (Gestão VL6)** no que toca a menu, abas e página inicial; as normas 3 a 7 continuam valendo. Registro histórico abaixo. Substitui, no que toca ao menu lateral, às abas das áreas e ao botão "Enviar arquivos", o que o documento 16 (seção 16.15) descrevia em 11/10/2026.

## Normas permanentes do painel

Toda mudança no `/admin` deve respeitar estas normas. Elas valem também para quem continuar o trabalho depois, e os testes citados barram o descumprimento.

1. **Cinco menus e nada de abas.** O menu lateral tem Início, Publicar, Irmãos, Acervo, Portal e Sistema, mais o botão Nova publicação. As telas de cada área aparecem no menu, abertas só na área atual. Não se criam abas nem uma segunda barra de navegação dentro da página. O caminho (migalhas) no topo mostra Área, Tela e Ação, no máximo três níveis. Teste: `admin-navigation.test.ts`, `app-shell.test.ts`, `breadcrumbs.test.ts`.
2. **Toda tela entra pelo registro único.** Nova tela se declara em `ADMIN_TOOLS` (`admin-tool-directory.ts`) com área, classe, permissões e, se for só porta de entrada de criação, `entry: true`. Tela de criação aberta pela tela-mãe vai em `ADMIN_CHILD_ROUTES`, redirecionamento em `ADMIN_REDIRECT_ROUTES`. No máximo 5 telas em destaque por área; o restante fica em "Mais". Teste: `admin-tool-directory.test.ts`.
3. **Criar é sempre por Nova publicação.** Todo tipo de conteúdo que se cria (acontecimento, aviso, notícia, fotos e vídeos, documento, frase, link) tem um cartão em `publish-types.ts` dizendo o que é, onde aparece no Portal e como publica, e aponta para a tela que grava na origem. Tipo novo exige cartão novo. Teste: `publish-types.test.ts`.
4. **Cadastrar uma vez, relacionar sempre.** Continua valendo a regra do documento 16: o acontecimento é a origem, notícia e aviso se ligam a ele, e nenhum atalho cria cópia do mesmo dado.
5. **Mesmo vocabulário de situação.** As listas mostram Rascunho (não aparece no Portal), Publicado e Encerrado (prazo vencido ou desativado), por `publication-status.ts` e `PublicationStatusBadge`. Não se inventam rótulos novos como "ativa", "publicada" ou "cadastrado".
6. **Publicar em um passo onde há rascunho.** Formulários de conteúdo que têm rascunho oferecem Salvar e publicar e Salvar como rascunho. Publicar em lote, na lista ou na ficha, sempre reutiliza a ação de publicar existente, com a mesma permissão e a mesma regra de notificação. A escolha de notificar os Irmãos é feita item a item e nunca é decidida em lote.
7. **Rascunho pendente é visível.** A Central lista as notícias e os avisos em rascunho aguardando publicação.
8. **Segurança não muda com a navegação.** O menu só esconde o que o perfil não pode usar. Cada página e ação mantém a própria verificação de permissão no servidor.
9. **Termos e Privacidade.** Mudança só de navegação e apresentação não altera `docs/legal/`, mas a resposta de cada tarefa deve dizer isso. Se a mudança tocar dado pessoal, finalidade, terceiro, retenção ou quem acessa, a regra do `CLAUDE.md` exige atualizar os três documentos legais na mesma tarefa.

## Problema

O painel tinha 60 ferramentas e 104 rotas, navegação empilhada (menu lateral, abas da área e uma segunda barra em Publicações), quatro sentidos diferentes para "publicado" e três caminhos para enviar fotos e documentos. Quem chegava não sabia como publicar, onde o conteúdo aparecia e o que faltava para valer.

## Decisões

- Menu lateral com cinco entradas fixas, iguais para todos, filtradas por permissão: **Publicar, Irmãos, Acervo, Portal, Sistema**, mais Início e o botão **Nova publicação**.
- Publicar reúne acontecimentos, avisos, notícias, comunicação e a lista única de publicações. Acervo passou a incluir Conhecimento. Portal reúne frases, links úteis, modelos de arte e a Cripta. Sistema é a antiga Administração avançada.
- **Nova publicação** (`/admin/publicar`) é a porta única de criação. Cada tipo mostra o que é, onde aparece no Portal e como publicar, e leva à tela que já grava na origem. Nada é copiado, em respeito à regra do documento 16 (cadastrar uma vez, relacionar sempre).
- `/admin/enviar` virou redirecionamento para `/admin/publicar`. A barra `EditorialNav` e os componentes `admin-start-center`, `dashboard-overview`, `archive-admin-nav`, `people-admin-nav` e `classified-admin-nav` foram removidos por não terem mais uso.
- A Central de Controle mantém três atalhos: Nova publicação, Cadastrar ou atualizar Irmão e Ver publicações.
- Sem mudança de dados nem de permissões. Rascunho de acontecimento fica para outra etapa. Paramaçônicas permanece em Irmãos.

## Sem abas: menu que se expande e migalhas de pão (Etapa 1.2)

As abas das áreas foram removidas. Ao entrar numa área, o menu lateral abre embaixo dela as suas telas: até 5 em destaque e as demais em "Mais", recolhido (abre sozinho quando a tela atual está nele). No topo da página fica só o caminho, por exemplo Publicar › Avisos › Novo, com cada parte clicável e no máximo três níveis. O mesmo menu serve de gaveta no celular. A lista de telas vem do registro único `ADMIN_TOOLS`, então rotas, permissões e dados não mudaram. Nova publicação, Registrar acontecimento e Publicar no Acervo ficam só como porta de entrada (campo `entry`): estão na tela Nova publicação e na busca, sem repetir no menu.

Testes de facilidade: `admin-navigation.test.ts` garante poucas entradas de primeiro nível, nenhuma tela repetida no menu, toda tela de rotina a dois toques e no máximo 5 telas em destaque por área. `app-shell.test.ts` confirma que só a área atual abre e que a página não tem barra de abas. `breadcrumbs.test.ts` cobre o caminho.

## Publicar em menos passos (Etapa 1.3)

O formulário de novo aviso (`/admin/conteudo/avisos/novo`) passou a ter **Salvar e publicar** e **Salvar como rascunho**. Antes, todo aviso era salvo como rascunho e o Irmão precisava voltar à lista e clicar em Publicar (cinco passos); agora são três. A publicação usa a mesma ação de sempre (`toggleAnnouncementPublishedAction`), com a mesma permissão e a mesma regra de notificar os Irmãos, escolhida no próprio formulário. Se a publicação for recusada, o rascunho fica salvo e a tela abre o aviso para correção. Dentro da ficha de um acontecimento nada mudou: ali o botão Publicar continua separado.

O cartão Notícia em Nova publicação passou a levar à lista de acontecimentos, porque a notícia nasce sempre ligada a um acontecimento (a criação avulsa já redirecionava para o registro de acontecimento, o que confundia).

## Padrão profissional de publicação (Etapa 2)

Dentro da ficha do acontecimento, notícia e aviso ainda não publicados têm **Salvar e publicar** (salva com a ação de sempre e só então publica com a mesma ação do botão Publicar; se falhar, o rascunho fica salvo e a mensagem diz isso) e **Salvar como rascunho**. Frases e links já nascem no ar, então não têm rascunho.

As listas de Avisos, Notícias, Frases, Links e Publicações usam o mesmo vocabulário de situação, **Rascunho, Publicado e Encerrado**, definido em `publication-status.ts` e exibido por `PublicationStatusBadge`. É só apresentação, os campos de dados não mudaram. Aviso publicado com prazo vencido aparece como Encerrado; frase e link desativados também.

## Pendências e publicação em lote (Etapa 3)

A Central mostra, na fila "O que precisa de atenção", as notícias e os avisos em rascunho aguardando publicação, com link para a lista. Nas listas de Avisos e Notícias há uma barra para marcar vários rascunhos e **publicar os marcados** de uma vez, usando para cada item a mesma ação do botão Publicar (mesma permissão, mesma regra de notificação e mesma reconciliação com o Acervo). Aviso sem a escolha de notificar os Irmãos não entra no lote e a mensagem explica; essa escolha continua sendo pessoal, item a item. Limite de 50 por vez.

## Ficha do acontecimento como painel de publicação (Etapa 4)

No alto da ficha (`/admin/publicacoes/[eventId]`) há o painel **Situação de publicação**: lista as notícias e os avisos do acontecimento com Rascunho, Publicado ou Encerrado e o botão Publicar ou Retirar do Portal em cada linha. Com mais de um rascunho publicável aparece **Publicar todos os rascunhos**. Os botões usam `setWorkspacePublicationAction`, a mesma ação do botão dentro de cada editor, então permissões, notificações e a reconciliação com o Acervo são as mesmas. Aviso sem a escolha de notificar os Irmãos mostra "Definir notificação" e fica fora do lote.

## Cobertura

A planilha "Cobertura do painel VL6" lista as 104 rotas e o menu de cada uma. O teste `admin-tool-directory.test.ts` continua impedindo rota sem registro, e `publish-types.test.ts` garante que todo tipo de publicação aponta para uma tela registrada.

## Termos de Uso e Política de Privacidade

Sem impacto. A etapa só muda navegação e textos de ajuda. Não há novo dado pessoal, finalidade, terceiro, retenção ou mudança de quem acessa dado pessoal. `docs/legal/` não foi alterado e não exige novo aceite.

## Pendências para a próxima etapa

Unificar o vocabulário Rascunho, Publicado e Encerrado e o campo "Quem vê" nas listas, e revisar as telas do menu Sistema.
