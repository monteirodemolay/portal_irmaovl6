# 20. Painel administrativo em cinco menus

Data: 06/12/2026. Etapa 1 da refação do painel `/admin`, pedida para concentrar a publicação e acabar com telas repetidas.

## Problema

O painel tinha 60 ferramentas e 104 rotas, navegação empilhada (menu lateral, abas da área e uma segunda barra em Publicações), quatro sentidos diferentes para "publicado" e três caminhos para enviar fotos e documentos. Quem chegava não sabia como publicar, onde o conteúdo aparecia e o que faltava para valer.

## Decisões

- Menu lateral com cinco entradas fixas, iguais para todos, filtradas por permissão: **Publicar, Irmãos, Acervo, Portal, Sistema**, mais Início e o botão **Nova publicação**.
- Publicar reúne acontecimentos, avisos, notícias, comunicação e a lista única de publicações. Acervo passou a incluir Conhecimento. Portal reúne frases, links úteis, modelos de arte e a Cripta. Sistema é a antiga Administração avançada.
- **Nova publicação** (`/admin/publicar`) é a porta única de criação. Cada tipo mostra o que é, onde aparece no Portal e como publicar, e leva à tela que já grava na origem. Nada é copiado, em respeito à regra do documento 16 (cadastrar uma vez, relacionar sempre).
- `/admin/enviar` virou redirecionamento para `/admin/publicar`. A barra `EditorialNav` e os componentes `admin-start-center`, `dashboard-overview`, `archive-admin-nav`, `people-admin-nav` e `classified-admin-nav` foram removidos por não terem mais uso.
- A Central de Controle mantém três atalhos: Nova publicação, Cadastrar ou atualizar Irmão e Ver publicações.
- Sem mudança de dados nem de permissões. Rascunho de acontecimento fica para outra etapa. Paramaçônicas permanece em Irmãos.

## Abas enxutas (Etapa 1.1)

Cada área tem no máximo 5 abas, só para as listas de uso diário. Nova publicação, Registrar acontecimento e Publicar no Acervo deixaram de ser abas porque o botão Nova publicação já as oferece (seguem na busca). Paramaçônicas, Negócios, Permissões, Coleções, Exposições e Contribuições passaram para "Mais nesta área". O teste `admin-tool-directory.test.ts` impede passar de 5 abas.

## Cobertura

A planilha "Cobertura do painel VL6" lista as 104 rotas e o menu de cada uma. O teste `admin-tool-directory.test.ts` continua impedindo rota sem registro, e `publish-types.test.ts` garante que todo tipo de publicação aponta para uma tela registrada.

## Termos de Uso e Política de Privacidade

Sem impacto. A etapa só muda navegação e textos de ajuda. Não há novo dado pessoal, finalidade, terceiro, retenção ou mudança de quem acessa dado pessoal. `docs/legal/` não foi alterado e não exige novo aceite.

## Pendências para a próxima etapa

Unificar o vocabulário Rascunho, Publicado e Encerrado e o campo "Quem vê" nas listas, e revisar as telas do menu Sistema.
