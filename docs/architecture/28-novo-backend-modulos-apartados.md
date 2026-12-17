# Arquitetura do novo back-end VL6

## Decisão

O back-end novo organiza somente o que já existe hoje. O núcleo atual continua isolado e estável. O que faltar depois entra como módulo apartado, interligado apenas pelo banco de dados, sem alterar fluxo, tela, permissão ou coleção do núcleo.

## Mapa

```text
Site público www.vl6.com.br
Portal privado portal.vl6.com.br
          |
          v
Núcleo atual isolado
Publicar · Sessão e agenda · Irmãos e Gestões
Memória e acervo · Comunicação · Portal e Sistema
          |
          | leitura mínima de chaves estáveis
          v
Banco de dados existente
tenantId · memberId · boardTermId · eventId
          ^
          | escrita somente em coleção própria
          |
Módulo apartado futuro
coleção própria · permissão própria · auditoria própria
```

## Regras de fronteira

1. Módulo futuro não importa tela, ação ou regra interna do núcleo.
2. Módulo futuro não escreve em coleção do núcleo.
3. Módulo futuro grava somente em coleção própria, com prefixo do módulo.
4. Toda coleção própria carrega `tenantId`. Ligação com pessoa usa `memberId`; com Gestão usa `boardTermId`; com sessão ou acontecimento usa `eventId`.
5. Leitura do núcleo é mínima: identificador, tenant e campo necessário para exibir ou conferir. Nome, foto e situação continuam tendo dono no cadastro atual.
6. Permissão do módulo futuro é própria. Entrar no módulo não concede permissão no núcleo.
7. Auditoria do módulo futuro é própria e registra quem lançou, alterou, aprovou e baixou.
8. Exclusão é reversível, com trilha. Nada some do núcleo por causa de módulo apartado.
9. Se o módulo apartado cair, Portal público, Portal privado e Administração atual continuam funcionando.
10. Virada de qualquer módulo exige teste em paralelo, conferência de Luís no celular e plano de volta.

## Contrato mínimo do banco

| Dado                      | Coleções atuais principais                                                                                                                          | Dono            | Quem lê                                                   | Quem escreve            | Ligação permitida                                          |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | --------------------------------------------------------- | ----------------------- | ---------------------------------------------------------- |
| Loja e tenant             | `tenants`, `tenantBranding`, `tenantSettings`                                                                                                       | Núcleo          | Núcleo e módulo apartado autorizado                       | Somente núcleo          | `tenantId`                                                 |
| Irmão                     | `members`, `memberSituationHistory`, `memberTitles`, `memberCentralProfiles`                                                                        | Núcleo          | Núcleo; módulo futuro lê o mínimo                         | Somente núcleo          | `tenantId`, `memberId`                                     |
| Acesso e permissão        | `users`, `roles`                                                                                                                                    | Núcleo          | Núcleo                                                    | Somente núcleo          | `tenantId`, `userId`, `memberId`                           |
| Gestão e cargo            | `boardTerms`, `boardPositionAssignments`, `memberPositionHistory`                                                                                   | Núcleo          | Núcleo; módulo futuro lê Gestão e cargo quando necessário | Somente núcleo          | `tenantId`, `boardTermId`, `memberId`                      |
| Sessão e acontecimento    | `events`, `eventAttendance`                                                                                                                         | Núcleo          | Núcleo; módulo futuro lê sessão quando necessário         | Somente núcleo          | `tenantId`, `eventId`, `memberId`                          |
| Publicação                | `news`, `announcements`, `inspirationalQuotes`, `links`, `notifications`                                                                            | Núcleo          | Público somente o publicado; privado conforme permissão   | Somente núcleo          | `tenantId`, `eventId` quando houver                        |
| Documento e mídia         | `files`, `fileCategories`, `galleryAlbums`, `galleryMedia`, `mediaAssets`                                                                           | Núcleo          | Conforme permissão atual                                  | Somente núcleo          | `tenantId`, `eventId` quando houver                        |
| Acervo e Biblioteca       | `archiveItems`, `archiveMedia`, `archiveCollections`, `archiveExhibitions`, `archiveContributions`, `libraryItems`, `libraryCopies`, `libraryLoans` | Núcleo          | Conforme permissão atual                                  | Somente núcleo          | `tenantId`, `memberId`, `eventId` quando houver            |
| Conhecimento              | `knowledgeCourses`, `knowledgeVersions`, `knowledgeProgress`, `knowledgeAttempts`, `knowledgeAssets`                                                | Núcleo          | Conforme grau e permissão atuais                          | Somente núcleo          | `tenantId`, `memberId` ou `userId` conforme registro atual |
| Honrarias e paramaçônicas | `honors`, `paramasonicEntities`, `paramasonicEntityMembers`, `paramasonicEntityPositions`                                                           | Núcleo          | Conforme permissão atual                                  | Somente núcleo          | `tenantId`, `memberId`                                     |
| Auditoria do núcleo       | `auditLogs`                                                                                                                                         | Núcleo          | Quem já tem `auditLog:read`                               | Somente núcleo          | `tenantId`, entidade e identificador do registro           |
| Cripta                    | coleções próprias `cripta*V1`                                                                                                                       | Núcleo restrito | Somente fluxo autorizado atual                            | Somente núcleo restrito | Sem leitura por módulo futuro                              |

## Como um módulo apartado entra depois

1. Luís aprova o módulo e suas regras.
2. Cria-se coleção própria, por exemplo `moduloXRegistros`, sempre com `tenantId`.
3. O módulo lê `members`, `boardTerms` ou `events` somente para ligar `memberId`, `boardTermId` e `eventId`.
4. O módulo grava lançamento, aprovação, baixa e auditoria nas próprias coleções.
5. A tela do módulo entra como rota separada, com permissão própria.
6. O novo back-end pode mostrar um cartão para o módulo, sem o núcleo depender dele.
7. Teste em paralelo, conferência no celular, virada com aprovação e plano de volta desligando só o módulo.

## O que não foi criado agora

Não foi criado Tesouraria, Hospitaleiro financeiro, Secretaria completa, Chancelaria completa, patrimônio, compras, inscrição ou pagamento de evento, nem qualquer módulo futuro. O registro de módulos apartados nasce vazio, só como fronteira documentada e testada.

## Menu fechado do Irmão conferido

Os 13 itens do menu fechado entram no novo back-end como módulos existentes, abrindo a tela atual nesta primeira fatia:

| Item                 | Rota atual                | Subpáginas e ações                                                                                                                | Permissão ou regra                                                          | Destino           |
| -------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------- |
| Início               | `/dashboard`              | Próxima sessão, Palavra, avisos, aniversários e destaques                                                                         | Sessão do Portal                                                            | Fechado           |
| Minha Agenda         | `/agenda`                 | Detalhe do acontecimento e enviar fotos                                                                                           | Sessão; presença do próprio Irmão                                           | Fechado           |
| Notificações         | `/avisos`                 | Contador de não lidas e leitura                                                                                                   | Sessão; notificação do próprio Irmão                                        | Fechado           |
| Irmãos               | `/irmaos`                 | Comunidade, Meu Perfil, Meus Negócios, Galeria de Honra e privacidade                                                             | `memberDirectory:read`                                                      | Fechado           |
| Paramaçônicas        | `/paramaconicas`          | Detalhe da entidade                                                                                                               | `paramasonicCommunity:read`                                                 | Fechado           |
| Palavra do Venerável | `/palavra-do-veneravel`   | Palavra aberta e publicar                                                                                                         | Leitura da sessão; publicar só Venerável da Gestão vigente ou Administração | Fechado e público |
| Notícias             | `/noticias`               | Notícia aberta, todas e comentários moderados                                                                                     | Leitura da sessão; comentário moderado                                      | Fechado e público |
| Acervo VL6           | `/acervo`                 | Documentos, Biblioteca, fotos, Gestões, coleções, exposições, contribuir, linha do tempo, Constelação, pessoas, busca e favoritos | `archiveItem:read` e permissões próprias das subpáginas                     | Fechado           |
| Conhecimento VL6     | `/conhecimento`           | Jornada, formações, rápido, atividades, progresso e certificados                                                                  | `member:read` ou `knowledge:read`, com grau conferido na tela               | Fechado           |
| Links Úteis          | `/links-uteis`            | Links e sugestão                                                                                                                  | `link:read`                                                                 | Fechado           |
| Minhas cartas        | `/cripta`                 | Painel, cartas, liberadas e comprovante                                                                                           | Irmão ativo vinculado; conteúdo restrito ao autor e ao fluxo autorizado     | Fechado           |
| Configurações        | `/configuracoes`          | Perfil, privacidade, notificações e termos                                                                                        | Autoatendimento da sessão                                                   | Fechado           |
| Visitar site da Loja | `https://www.vl6.com.br/` | Palavra, Notícias, Gestões, História, Paramaçônicas e Contato                                                                     | Público                                                                     | Público           |

Dados lidos e escritos por esses módulos seguem o contrato mínimo acima. Nenhum módulo fechado ficou de fora e nenhuma funcionalidade nova foi criada.
