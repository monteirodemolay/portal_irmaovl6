# 19. Auditoria Administração × Portal (12/10/2026)

## Pergunta

A Administração está alinhada ao que o Portal apresenta? Dá para navegar, incluir dados e pesquisar, e fica claro o que está sendo feito?

## Método

1. Listadas todas as seções de `(member)` (o que o Irmão vê) e todas as telas de `/admin`.
2. Cruzado o registro único (`admin-tool-directory.ts`) com as rotas reais e com os cadastros que alimentam cada seção.
3. Lido o que a Central de Controle informa e como a busca funciona.

## Achados

| #   | Achado                                                                                                                                                                                                                              | Situação                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| 1   | Toda tela de `/admin` tem entrada no registro; o teste `admin-tool-directory.test.ts` impede órfãs. A estrutura de navegação já é sólida.                                                                                           | Ok                                                                |
| 2   | Não havia ligação entre **o que o Irmão vê** e **onde se alimenta**. Quem abria a Central de Controle via contadores de módulos, não de seções do Portal; não dava para saber o que está publicado, o que aguarda e qual tela usar. | **Corrigido** (painel "O que o Portal mostra e onde alimentar")   |
| 3   | A busca da Central encontrava só _ferramentas_ e só dentro da Central. Nenhuma busca de registros (Irmão, acontecimento, notícia) a partir de qualquer tela.                                                                        | **Corrigido** (janela Ctrl+K em toda a Administração)             |
| 4   | **Galeria de Honra** (`/irmaos/galeria-de-honra`) não tem tela, métrica ou menção na Administração; honrarias só são lançadas dentro da ficha do Irmão.                                                                             | Lacuna **sinalizada** no painel; sem tela própria ainda           |
| 5   | Parte do Portal é derivada (Início, linha do tempo, Constelação, aniversários) e nada diz isso na Administração, o que faz parecer que falta cadastro.                                                                              | **Corrigido**: cada seção traz o modo Manual / Automático / Misto |
| 6   | O bloco "Um fato, uma cadeia de memória" da Central era texto explicativo estático, sem dados.                                                                                                                                      | Substituído pelo painel com números                               |
| 7   | Ficam fora do mapa, por decisão registrada em `PORTAL_NOT_ADMIN_FED`: preferências pessoais, favoritos, endereços antigos e telas de ensaio da Cripta.                                                                              | Ok                                                                |

## O que foi entregue

- `modules/admin/lib/portal-surfaces.ts`: mapa tipado seção do Portal → tela que alimenta, modo, contagens e lacunas.
- `portal-surfaces.test.ts`: **guarda de alinhamento**. Reprova se surgir uma pasta nova em `(member)` sem entrada no mapa ou sem justificativa, se a rota pública não existir ou se a tela de alimentação não estiver em `ADMIN_TOOLS`.
- `PortalSurfacesPanel` na Central de Controle: por seção, quanto está **no Portal**, quanto **aguarda publicação**, botões **Ver no Portal** e **Alimentar**, filtro por texto e filtro "só o que precisa de atenção". Reutiliza as métricas já carregadas: nenhuma consulta nova ao banco.
- `AdminCommandPalette` (Ctrl+K / ⌘K, botão na barra superior): janela dinâmica com navegação por teclado. Acha ferramentas e seções do Portal na hora; Irmãos (nome, em todo o cadastro), Acontecimentos e Notícias (histórico, até 3.000 mais recentes de cada tipo, com cache de 1 minuto) vêm de `/api/admin/search`, filtrados pela permissão e pelo caminho administrativo de cada fonte.

## Limites conhecidos

- Contagens "No Portal" refletem as métricas da Central (ex.: notícias publicadas, avisos publicados); não medem visibilidade por perfil de acesso. Seções sem métrica confiável mostram só os botões.
- A busca de acontecimentos e notícias varre até 3.000 registros mais recentes de cada tipo (cache de 1 minuto por instância do servidor); acima disso a janela avisa que cortou. Não é um índice de texto do Firestore: cada instância nova refaz a leitura.
- Não foi possível validar visualmente em produção nem contra o Firestore real; a validação foi por tipos e testes unitários.
- Os 5 testes de `publication-center.test.ts` estavam desatualizados em relação à tela redesenhada (Painel/Lista/Calendário) e barravam o push; foram reescritos para o modelo atual de fichas por acontecimento. O cenário de "agendamento editorial" não existe mais na tela e foi trocado por um teste de separação entre futuros e realizados.

## Segunda etapa (12/10/2026)

- **Honrarias** (`/admin/pessoas/honrarias`, permissão `honor:read`): lista exatamente o que a Galeria de Honra exibe, com busca sem acento, filtros por tipo, ano e pendência (sem data, sem número do ato, sem diploma), totais e atalho "Editar na ficha" (exige `honor:manage`). Entra na Central de Controle como métrica "Honrarias na Galeria" e no painel Portal × Administração, que deixou de apontar lacuna.
- **Preenchimento automático no cadastro de acontecimento** (`suggestEventDefaults`): ao escolher o tipo e digitar o título, a tela oferece repetir local, traje, chegada sugerida, capacidade e confirmação de presença do acontecimento anterior mais parecido (mesmo título sem números > título parecido do mesmo tipo > último do mesmo tipo). Só age ao clicar em **Preencher**; traje, chegada e capacidade não sobrescrevem o que já foi digitado; data e título nunca mudam. A gestão já era preenchida pela data (`FindBoardTermForDateUseCase`). Recesso e aniversário não recebem sugestão. Usa os 300 acontecimentos mais recentes.

## Terceira etapa (12/10/2026)

- **Contagens no painel Portal × Administração** para Links úteis (ativos × inativos), Coleções e Exposições (publicadas × rascunho) e Negócios (aguardando revisão), agrupadas na Central de Controle em "Complementos do Portal". Negócios não tem contagem de aprovados, só de pendentes.
- **Busca no histórico**: acontecimentos e notícias passam a ser varridos até 3.000 registros mais recentes de cada tipo, com cache de 1 minuto por instância; a janela avisa quando corta (`record-index.ts`).
- **Rascunho do aviso a partir do acontecimento** (`buildAnnouncementDraft`): ao preparar um aviso novo na Ficha, descrição (data, hora, local, chegada, traje, presença) e expiração (dia do acontecimento, fuso de São Paulo) já vêm preenchidas e editáveis. Nada é publicado sozinho; avisos já existentes não são alterados. A notícia já recebia título, data e local do acontecimento, então não mudou.

## Próximos passos sugeridos

1. Contagem de Negócios aprovados (exige método de contagem no repositório).
2. Índice de texto de verdade (Firestore não oferece) se a Loja passar de 3.000 acontecimentos ou notícias.
3. Verificação visual em ambiente real das telas novas (Painel, Ctrl+K, Honrarias, faixa de preenchimento).

## Termos e Privacidade

Esta alteração não coleta dado novo, não envia dado a terceiros e não muda quem acessa dado pessoal: a busca devolve nome e situação de Irmãos apenas a quem já tem `member:read` e acesso a `/admin/pessoas/irmaos`; a tela de Honrarias mostra a quem tem `honor:read` os mesmos dados que a Galeria de Honra já exibe a esse perfil; o preenchimento automático e o rascunho do aviso só reaproveitam dados de acontecimentos (não pessoais). `docs/legal/` não precisou de atualização e não exige novo aceite.

## Quarta etapa: simplificação da Central e do cadastro de acontecimento (06/12/2026)

Objetivo: tornar a Administração utilizável por quem não é técnico (Venerável, diretoria) sem remover nenhuma função.

- **Central de Controle (`/admin`)**: topo reduzido a título, contador de pendências, **barra de busca** (abre a janela Ctrl+K pelo evento `vl6:open-admin-search`) e **quatro tarefas** em linguagem comum: Registrar sessão ou evento, Publicar aviso ou notícia, Cadastrar ou atualizar Irmão, Enviar fotos, vídeos ou documentos. Cada botão só aparece se o perfil pode usar a tela de destino (`data.tools`; envio por `visibleUploadDestinations`). Pendências e próximos acontecimentos continuam à vista.
- **Blocos recolhidos** (HTML `<details>`, fechados por padrão): "Panorama e indicadores" (panorama, "O que o Portal mostra", áreas), "Atividade e relatórios" (auditoria, PDF/CSV) e "Todas as ferramentas" (diretório e avançadas). O conteúdo é o mesmo de antes, só fora do caminho.
- **Cadastro de acontecimento**: título, descrição, local, início, fim e "Exigir confirmação de presença" ficam à vista. Capa, capacidade, traje, chegada, observações e arquivos relacionados foram para **Mais opções**, que já abre ao editar um acontecimento que tenha algum desses dados e abre sozinho quando o preenchimento automático usa traje, chegada ou capacidade. Nenhum campo foi removido ou renomeado; só campos opcionais foram movidos (os obrigatórios continuam visíveis, para o navegador poder avisar).
- **Cadastro de notícia**: título, categoria e conteúdo (obrigatórios) ficam à vista; subtítulo, slug, URL da capa, destaques e data de publicação foram para **Mais opções**, que abre sozinho ao editar matéria que já usa algum deles.
- **Cadastro de Irmão**: Identificação e Dados maçônicos (onde está o Grau, obrigatório) seguem à vista; **Endereço** e **Perfil** (todos opcionais) viraram blocos recolhíveis. Acesso ao Portal não mudou.
- Não alterado, por já estar coerente: Início dos membros e menu (as listas de sessões e eventos já excluem o item em destaque; "Notificações" abre a "Central de Notificações").
- Código sem uso identificado: `AdminStartCenter` e `DashboardOverview` (este ainda é coberto por teste). Mantidos; remover em PR próprio.

### Termos e Privacidade

Sem dado novo, sem terceiro novo e sem mudança de quem acessa dado pessoal: só reorganização visual e de ordem de campos. `docs/legal/` não precisou de atualização e não exige novo aceite.

## Evolução posterior (06/12/2026)

A navegação e a publicação do painel foram refeitas depois desta auditoria. O estado atual e as normas permanentes estão no documento [20-painel-admin-cinco-menus.md](./20-painel-admin-cinco-menus.md).
