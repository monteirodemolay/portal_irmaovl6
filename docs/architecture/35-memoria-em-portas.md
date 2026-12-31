# 35. Memória da Loja em portas

Data: 21/12/2026. Pedido de Luís: organizar o Acervo em módulos dentro do Portal do Irmão, sem mudar as características do site, só acrescentando. Prévia aprovada por Luís em 21/12/2026 ("Pode construir"). **Em vigor.** Fase 2 do plano iniciado no documento 34.

## O que mudou

- **Página Memória da Loja** (`/portal/memoria`, rota `app/admin/novo/teste-irmao/memoria`): sem busca, abre nas portas. Com busca ou filtro, mostra os resultados da busca única, como antes.
- **Portas novas**, todas no visual do Portal novo:
  - Fotos e vídeos (`/memoria/fotos`): álbuns por evento, agrupados por ano, filtros Todos, Só fotos, Só vídeos e por ano.
  - Álbum do evento (`/memoria/fotos/[eventId]`): mesmo carregador (`loadEventAlbum`) e mesmo visualizador (`ArchiveEventAlbum`) da tela antiga. Ajuste de capa e notícias ligadas continuam em `/acervo/eventos/[id]`, aberto por link para quem pode ajustar.
  - Documentos (`/memoria/documentos`): filtro por tipo (categoria cadastrada, ou Eventos para o que veio da Central de Publicação), por ano e busca por texto.
  - Linha do Tempo e Gestões (`/memoria/linha-do-tempo`): eventos passados e gestões por ano; `?ver=gestoes` mostra só as gestões.
  - Gestão (`/memoria/gestoes/[gestaoId]`): administração na ordem dos cargos, cada nome ligado ao Perfil, e os eventos do período.
  - Pessoas (`/memoria/pessoas`): administração atual e Irmãos de A a Z, com filtros Todos, Ativos, Ex-Veneráveis e In Memoriam.
- Constelação, Coleções e Exposições aparecem como portas tracejadas que abrem as telas atuais, até a versão nova (fases 3 e 4).
- **Endereços antigos** (`next.config.ts`, redirecionamento 307): `/acervo`, `/acervo/fotografias`, `/acervo/audiovisual`, `/acervo/documentos`, `/acervo/linha-do-tempo`, `/acervo/gestoes`, `/acervo/gestoes/[id]` e `/acervo/pessoas` abrem as páginas novas. Em 31/12/2026 as telas antigas foram retiradas do código (documento 41); a lista passou a se chamar `TELAS_UNIFICADAS`.
- O Perfil do Irmão passa a ligar cerimônias ao álbum novo e cargos e comissões à página nova da gestão.

## Regras

- Nada novo fica visível: os carregadores (`modules/archive/lib/memoria-loaders.ts`) usam as mesmas fontes e permissões das telas antigas (`gallery:read`, `file:read`, `boardTerm:read`, `event:read`, `memberDirectory:read`) e o mesmo filtro de publicação e nível de acesso.
- Funções puras de agrupamento e filtro ficam em `memoria-portas.ts`, com testes.
- Não há dado novo, finalidade nova nem mudança de quem acessa dado pessoal; `docs/legal/` não precisou mudar.
