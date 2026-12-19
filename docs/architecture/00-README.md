# Arquitetura — Portal do Irmão VL6

Este diretório documenta a arquitetura e a evolução do **Portal do Irmão VL6**, plataforma
oficial da Loja Maçônica Verdadeira Luz nº 06, preparada para operar em modelo
**multi-tenant** e ser futuramente disponibilizada a outras Lojas sem alteração de código.

Os documentos 01–10 registram a fundação e as decisões históricas; os documentos especializados
(11, Biblioteca, Paramaçônicas, Cripta) detalham evoluções posteriores. O documento 13 é o
**inventário do estado implementado em 28/09/2026**, com fontes concretas no código, limitações
operacionais e pontos pendentes. Consulte-o antes de tratar uma proposta antiga como implementada.

## Índice

| #   | Documento                                                                                  | Conteúdo                                                                      |
| --- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| 1   | [01-visao-geral.md](./01-visao-geral.md)                                                   | Objetivo, princípios arquiteturais, stack, decisões de alto nível             |
| 2   | [02-estrutura-diretorios.md](./02-estrutura-diretorios.md)                                 | Árvore completa de diretórios (monorepo)                                      |
| 3   | [03-modelo-dados.md](./03-modelo-dados.md)                                                 | Modelo de dados Firestore — coleções, campos, índices, regras de segurança    |
| 4   | [04-tipos-typescript.md](./04-tipos-typescript.md)                                         | Contratos TypeScript de domínio (entidades, DTOs, enums)                      |
| 5   | [05-componentes.md](./05-componentes.md)                                                   | Catálogo de componentes reutilizáveis e design system técnico                 |
| 6   | [06-regras-negocio.md](./06-regras-negocio.md)                                             | Regras de negócio por módulo                                                  |
| 7   | [07-fluxo-autenticacao.md](./07-fluxo-autenticacao.md)                                     | Autenticação, sessão, multi-tenant resolution, API/JWT                        |
| 8   | [08-permissoes-rbac.md](./08-permissoes-rbac.md)                                           | Papéis, permissões, matriz RBAC                                               |
| 9   | [09-design-system.md](./09-design-system.md)                                               | Identidade visual, tokens, temas claro/escuro                                 |
| 10  | [10-roadmap.md](./10-roadmap.md)                                                           | Roadmap de versões v1.0 → v2.x                                                |
| 11  | [11-acervo-vl6.md](./11-acervo-vl6.md)                                                     | Integração, experiência e evolução do Acervo VL6                              |
| —   | [12-biblioteca-e-circulacao.md](./12-biblioteca-e-circulacao.md)                           | Catalogação, exemplares e empréstimos                                         |
| 12  | [12-comunidade-paramaconica.md](./12-comunidade-paramaconica.md)                           | Papéis e exposição controlada de dados paramaçônicos                          |
| 13  | [13-estado-atual-e-operacao.md](./13-estado-atual-e-operacao.md)                           | Mapa do código e dos fluxos, status e procedimentos em 28/09/2026             |
| 14  | [14-conhecimento-vl6.md](./14-conhecimento-vl6.md)                                         | Formação continuada, progresso, avaliações e Biblioteca                       |
| 15  | [15-ficha-unica-administrativa.md](./15-ficha-unica-administrativa.md)                     | Ficha Única, ciclo administrativo, rotas e transição segura                   |
| 16  | [16-mapa-unificacao-backoffice.md](./16-mapa-unificacao-backoffice.md)                     | Fontes da verdade, redundâncias, classificação de rotas e plano de unificação |
| 20  | [20-painel-admin-cinco-menus.md](./20-painel-admin-cinco-menus.md)                         | Histórico dos cinco menus; normas de publicação 3 a 7 ainda valem             |
| 24  | [24-distribuicao-editorial-acontecimento.md](./24-distribuicao-editorial-acontecimento.md) | Distribuição editorial a partir do acontecimento                              |
| 25  | [25-sincronizacao-noticias-wix.md](./25-sincronizacao-noticias-wix.md)                     | Sincronização de notícias entre o Portal e o Wix                              |
| 26  | [26-pagina-publica-pelo-portal.md](./26-pagina-publica-pelo-portal.md)                     | Site público servido pelo Portal                                              |
| 27  | [27-fotos-no-wix-media.md](./27-fotos-no-wix-media.md)                                     | Fotos e arquivos do Portal no Wix Media                                       |
| 28  | [28-novo-backend-modulos-apartados.md](./28-novo-backend-modulos-apartados.md)             | Novo back-end e módulos apartados                                             |
| 29  | [29-gestao-vl6-areas.md](./29-gestao-vl6-areas.md)                                         | Gestão VL6: casca única, página Hoje, seis áreas e normas do `/admin`         |
| —   | [cripta-especificacao-funcional.md](./cripta-especificacao-funcional.md)                   | Especificação e limites da Cripta piloto                                      |
| —   | [cripta-operacao-real.md](./cripta-operacao-real.md)                                       | Segurança, guarda e condições para operação institucional                     |
| —   | [cripta-manual-operacional.md](./cripta-manual-operacional.md)                             | Procedimentos e ensaios da Cripta                                             |
| —   | [cripta-capsulas-e-entrega.md](./cripta-capsulas-e-entrega.md)                             | Portabilidade, entrega e integridade                                          |

## Como revisar

Os documentos de fundação devem ser revisados na ordem em que aparecem. Evoluções
posteriores precisam declarar expressamente quais decisões anteriores preservam, substituem
ou ampliam.

As áreas mais sensíveis continuam sendo:

1. **Modelo de dados** — alterações exigem migração e compatibilidade.
2. **RBAC** — impacta a segurança de todo o sistema.
3. **Roadmap** — separa entregas funcionais de capacidades futuras.
4. **Acervo VL6** — deve evoluir de forma integrada, sem duplicar entidades existentes.
5. **Administração** — a Ficha Única coordena módulos sem substituir suas regras de domínio.
6. **Unificação do back-office** — toda nova tela deve declarar sua fonte da verdade, relações e política de exclusão antes de criar outro cadastro.
7. **Navegação e publicação do painel** — segue as normas do documento 20: cinco menus, sem abas, toda criação por Nova publicação e situação em Rascunho, Publicado e Encerrado.

## Documentos legais relacionados

- [Inventário de dados](../legal/01-inventario-dados-lgpd.md), [Política de privacidade](../legal/02-politica-privacidade.md), [Termos de Uso](../legal/03-termos-de-uso.md) e [sistema de versões/aceite](../legal/04-sistema-de-versionamento.md).
- O inventário do documento 13 não substitui a revisão legal nem comprova por si só que uma alteração já esteja disponível em produção.
