# 36. Constelação refeita e com família

Data: 21/12/2026. Prévia aprovada por Luís em 21/12/2026 ("Construir"). **Em vigor.** Fase 3 do plano dos documentos 34 e 35.

## O que mudou

- **Entrada** (`/portal/memoria/constelacao`): números da Constelação, busca por nome, "Começar por mim" e três caminhos.
- **Ligações** (`/constelacao/ligacoes?centro=member:<id>`): o Irmão no centro e as ligações em volta, em quatro tipos: família, padrinhos e afilhados, gestões e cargos, cerimônias. Em tela grande, até 12 ligações em órbita; em todas as telas, a lista completa por grupo. Tocar em um Irmão ou parente o coloca no centro; gestão abre a página da gestão; cerimônia abre o álbum. A trilha mostra os últimos cinco centros.
- **Como nos ligamos** (`/constelacao/caminho`): caminho mais curto (busca em largura) entre duas pessoas, com cada passo e o tipo de ligação.
- **Lembranças** (`/constelacao/lembrancas`): a Constelação antiga, mesmo carregador, mesmo componente e mesma permissão (`archiveRelation:read`).
- `/acervo/constelacao` abre a entrada nova (`next.config.ts`, lista `ACERVO_PARA_MEMORIA`). A porta Constelação da Memória deixa de ser "em breve".

## Regras

- O grafo (`modules/constelacao/lib/load-grafo-constelacao.ts`) só traz o que a sessão já vê: Irmãos pelo caso de uso da Comunidade (`memberDirectory:read`), laços do Legado não recusados e visíveis aos Irmãos, de Irmãos que mostram a família (`familiaVisivelIrmaos`), sem menores de idade; padrinhos só entre Irmãos; gestões, cargos e cerimônias com `boardTerm:read`.
- O grafo é memoizado por requisição. Funções puras (agrupar ligações, caminho mais curto, busca) ficam em `grafo-constelacao.ts`, com testes.
- Sem dado novo, finalidade nova nem mudança de quem acessa dado pessoal; `docs/legal/` não precisou mudar. O componente antigo `interactive-constellation-explorer.tsx`, sem uso, continua no código.
