# 29. Gestão VL6: uma casca, dez módulos e a entrada

> **Desde 01/01/2027 valem os dez módulos do documento 41**, os mesmos no menu do Irmão e na Gestão. Onde este documento fala em seis áreas, leia módulos. Ver "Atualização de 01/01/2027", no fim.

Data: 19/12/2026. Pedido de Luís: juntar toda a antiga Administração dentro da Gestão VL6, no padrão institucional do Site Novo, sem resquícios da Central antiga. **Em vigor.** Substitui o documento 20 no que toca a menu, abas, página inicial e organização das telas. As normas de publicação do documento 20 (itens 3 a 7) continuam valendo.

## O que mudou

- **Uma casca só** (`app/admin/novo/casca-gestao.tsx`), aplicada pelo `app/admin/layout.tsx` a toda tela de `/admin`, inclusive à página inicial e às áreas. Topo e rodapé do Site Novo, fontes Cormorant Garamond e Manrope, creme, azul-marinho e dourado. Os tokens antigos (`--color-primary`, `--font-display`, `--font-body` e afins) são redefinidos dentro da casca, então as telas antigas passam a usar as mesmas fontes e cores sem reescrever cada uma. Números de títulos usam algarismos alinhados.
- **Página Hoje** (`/admin/novo`): busca de telas, "Precisa de atenção", "Próximos", oito atalhos (Publicar Evento, Publicar a Palavra, Avisos, Agenda e presença, Irmãos, Acervo, Aviso do topo do Site e Ver o Site) e as áreas. Cada item aparece só para quem tem a permissão.
- **Seis áreas** (`/admin/novo/<área>`): Publicar, Sessão e agenda, Irmãos e Gestões, Memória e acervo, Comunicação, Portal e Sistema. Cada página mostra Principais (no máximo cinco), Mais nesta área e Uso eventual (fechado, no fim).
- **Publicar pelo Evento** ganhou endereço próprio, `/admin/novo/evento`. Desde 31/12/2026 foi substituído pela porta única (ver o fim deste documento).
- **Caminho no topo** de toda tela: Gestão VL6 › Área › Tela, calculado pelo registro.
- **Menu**: desde 28/12/2026 é o menu único do Site, com os módulos liberados no grupo Gestão e a busca na lupa (documento 40). Até então, a Gestão tinha um menu próprio (`menu-gestao.tsx`).

## O que saiu

| Saiu                                                                                                                                      | No lugar                                                                                                                          |
| ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Central de Controle (`/admin`, `AdminControlCenter`)                                                                                      | Redireciona para a página Hoje                                                                                                    |
| Administração avançada (`/admin/avancado`)                                                                                                | Uso eventual no fim de cada área; o endereço redireciona para Portal e Sistema                                                    |
| Administração VL6 (`/admin/novo/administracao`)                                                                                           | Página Hoje e áreas; a conta teste do Irmão comum segue em `/admin/novo/administracao/usuario-teste`, listada em Portal e Sistema |
| Página inicial longa da Gestão (`NewBackendHome`, 960 linhas)                                                                             | Página Hoje                                                                                                                       |
| Abas e menu lateral das áreas (`AdminAreaWorkspace`, `AdminWorkspaceShell`, `area-tabs`, `area-tab-nav`, `redirect-to-first-visible-tab`) | Páginas de área e caminho no topo                                                                                                 |
| Menu lateral da Central e paleta de comandos (`admin-navigation`, `AdminCommandPalette`)                                                  | Menu da Gestão e busca da página Hoje                                                                                             |
| Mapa de áreas paralelo (`new-backend-intentions`) e painel de superfícies sem uso (`portal-surfaces`)                                     | Campo `area` do registro                                                                                                          |
| Pílulas "← Administração · Gestão VL6 · Portal do Irmão"                                                                                  | Caminho no topo e menu                                                                                                            |

Nenhuma tela de trabalho foi apagada: as 63 telas do registro continuam nos mesmos endereços, com as mesmas permissões, agora dentro das áreas. Os filtros "Em andamento" e "Concluídos" das listas continuam, porque filtram a lista e não navegam.

## Normas permanentes

1. **Dez módulos e nada de abas.** Toda tela de `/admin` pertence a um módulo da Gestão VL6 pelo campo `area` de `ADMIN_TOOLS`. Não se criam abas, menu lateral nem segunda barra de navegação dentro da página, e a Gestão não tem menu próprio: o topo é o do Site (`SiteHeader`, documento 40).
2. **Toda tela entra pelo registro único.** Tela nova vai em `ADMIN_TOOLS` com área, classe (`rotina` ou `avancado`), permissões e, se for das principais, `destaque: true`. No máximo cinco principais por área; tela avançada nunca é principal. Criação aberta pela tela-mãe vai em `ADMIN_CHILD_ROUTES`; redirecionamento em `ADMIN_REDIRECT_ROUTES`. Teste: `admin-tool-directory.test.ts`.
3. **Padrão institucional.** Telas novas usam as classes de `components/gestao-ui.ts`. Nada de cores ou fontes fora do padrão do Site Novo.
4. **Navegação não concede permissão.** Página Hoje, áreas e menu só mostram o que a sessão pode usar; cada página e ação mantém a verificação no servidor (`requireAdminAreaPage` e as permissões de cada ação).
5. **Antes de concluir**, rodar `npx tsc --noEmit -p .`, `npx eslint` nos arquivos mexidos e `TZ=UTC npx vitest run` em `apps/web`, atualizar este documento se uma norma mudar e dizer se `docs/legal/` precisou de atualização.

## Termos de Uso e Política de Privacidade

Sem impacto. A mudança é de navegação e apresentação. Não há novo dado pessoal, finalidade, terceiro, retenção nem mudança de quem acessa dado pessoal. `docs/legal/` não foi alterado e não exige novo aceite.

## Atualização de 19/12/2026 (tarde): módulos, perfis e acompanhamentos

Decisões de Luís, já em vigor, que substituem as "seis áreas" acima:

- **Entrada em cartões** (`/admin/novo`): um cartão colorido por módulo (Publicar, Irmãos, Agenda, Comunicação, Biblioteca, Acervo, Conhecimento, Auditoria, Acessos, Sistema), com contador de pendências. O Venerável vê o cartão dourado da Palavra no topo. Registro em `modules/admin/lib/admin-tool-directory.ts` (`AdminWorkspaceArea`) e `modules/admin/lib/modulos-gestao.ts`.
- **Painel por módulo** (`/admin/novo/<módulo>`): números, "Pede atenção", acompanhamento do módulo, tarefas e "Uso eventual". Chaves antigas (`sessao`, `memoria`, `portal-sistema`) redirecionam.
- **Perfis da Gestão** (`packages/shared/src/enums/perfis-gestao.ts`): Venerável, Secretário, Tesoureiro, Comunicação, Bibliotecário, Acervo, Administração. Somam permissões ao papel do usuário (`lib/auth/perfis-efetivos.ts`). Os três primeiros vêm do cargo na Gestão vigente; os outros são dados em `/admin/pessoas/perfis`.
- **Porta única de publicar** (`/admin/novo/publicar`); a Palavra do Venerável mantém link próprio. Quem tem perfil publica sem aprovação.
- **Ficha única em seções** (`membership/components/member-edit-panel.tsx`, `secao-ficha.tsx`). Alteração direta, sem justificativa obrigatória, registrada na Auditoria (`/admin/configuracoes/auditoria`, visível a Administração, Venerável, Secretário e Tesoureiro). O Irmão não altera CIM, grau, situação, cargo nem datas maçônicas.
- **Acompanhamentos** (`modules/admin/lib/acompanhamentos.ts`): Novo Irmão (Irmãos), tabelas Vem aí e Já passou (Agenda), Empréstimo (Biblioteca).
- **Sessão sem "vou / não vou"**: só eventos com vaga limitada pedem confirmação. Presença fica no portal da GLEG.
- **Contribuições sem moderação**: `/admin/novo/teste-irmao/contribuir`. A foto vai direto para o álbum do evento no Portal do Irmão; o autor corrige a legenda ou apaga (`archive/actions/minhas-contribuicoes-actions.ts`).
- **Filhos com sexo** (`memberChildSchema.sexo`), usado pelo Chanceler; conferência em `/admin/pessoas/familia`.
- Manual para os Irmãos: documento "Manual da Gestão VL6" (Claude Doc).

## Atualização de 19/12/2026 (noite): Métricas e Auditoria

Módulo próprio, com card na entrada da Gestão VL6 (área `auditoria`, agora
"Métricas e Auditoria"). Métricas só para a Administração (`tenant:manage`,
que o perfil Venerável não recebe); Auditoria para Administração, Venerável,
Secretário e Tesoureiro (`auditLog:read`).

- **Telas:** `/admin/metricas` (visão geral), `/admin/metricas/acessos`
  (Portal, com o último acesso e as últimas páginas de cada Irmão),
  `/admin/metricas/site` (www.vl6.com.br, sem identificar visitante),
  `/admin/metricas/falhas` (Sentry e logins que falharam),
  `/admin/configuracoes/auditoria` (filtros por pessoa, módulo, ação e
  período; antes e depois campo a campo; `?modulo=&registro=` mostra o
  histórico de um cadastro) e `/admin/acervo/metricas`.
- **Registro de acessos:** `RegistroDeAcesso` (layout raiz) envia cada
  página para `/api/metricas/acesso`. Grava o resumo do dia em
  `accessDaily/{tenant}_{dia}` (contadores) e, para Irmão logado no Portal,
  `accessLogs` (página, aparelho, hora) e `memberAccess/{uid}` (último
  acesso). Nenhuma leitura por página. Visita e "primeira vez hoje" são
  decididas no aparelho (sessionStorage/localStorage), sem identificador.
- **Desde 20/12/2026, banco no Wix:** o navegador junta as páginas da visita
  (fila no sessionStorage) e envia de uma vez ao sair da aba ou a cada 15
  páginas. O servidor grava no CMS do Wix com somas atômicas
  (`INCREMENT_FIELD`): dia em `PortalMetricasSiteDia`, Irmão por mês em
  `PortalMetricasIrmaoMes` (até 300 páginas recentes) e resumo geral em
  `PortalMetricasConfig/{tenant}_irmaos`. Chave `WIX_METRICAS_API_KEY` (só
  CMS) ou `WIX_API_KEY`. Sem chave ou com erro do Wix, grava no Firestore
  como antes. A limpeza noturna copia uma vez o histórico do Firestore,
  refaz o resumo permanente de cada mês que acabou em `PortalMetricasMes` e
  apaga o detalhe anterior aos 3 últimos meses. A Visão geral mostra o
  histórico mês a mês e quantos itens as Métricas ocupam no Wix.
- **Logins que falharam:** `loginFailures` (e-mail digitado, motivo,
  aparelho, IP; nunca a senha), via `/api/metricas/falha-login`.
- **Auditoria:** `withAudit` também registra `delete`/`hardDelete` (com o
  registro inteiro antes de apagar) e grava aparelho, IP e tela de origem
  (`setAuditRequestContextProvider`, registrado em
  `lib/audit/audit-request-context.ts`). Passaram a ser auditados eventos,
  obras da Biblioteca, links, Galeria, arquivos e membros de paramaçônicas.
- **Fora de outros lugares:** saíram "Atividade recente" do Acervo, da
  Central VL6 e das Métricas do Acervo, e o "Histórico administrativo" da
  ficha da publicação (que lia 500 registros a cada abertura); no lugar,
  links para a Auditoria filtrada.
- **Prazos de guarda:** `/api/cron/metricas-limpeza` (diário): acessos,
  resumos e falhas de login por 12 meses; Auditoria por 2 anos.
- **Avisos:** exclusões nas últimas 24 horas e 10 ou mais logins que
  falharam no dia viram número no card e "Pede atenção" no painel.
- **Sentry:** leitura com `SENTRY_READ_TOKEN` (ou `SENTRY_AUTH_TOKEN`),
  `SENTRY_ORG` e `SENTRY_PROJECT`; sem isso, a tela explica que falta a chave.

## Atualização de 20/12/2026: ficha única do Irmão

- O cadastro do Irmão tem uma ficha só (`modules/membership/components/member-edit-panel.tsx`), aberta pela lista (painel lateral), pelo link direto `/admin/pessoas/irmaos/[id]` e pelo botão "Abrir a ficha" do perfil. A antiga página cheia (`AssistedMemberEditor`) saiu.
- As dez seções, na mesma ordem do Editar perfil do Irmão: Foto e identificação, Dados pessoais, Contatos e redes, Endereço, Família, Maçonaria, Trabalho e formação, Apresentação, Privacidade, Só a Administração. Para o Irmão, CIM, situação, grau, datas maçônicas, cargo e honrarias aparecem travados.
- Norma: campo novo do cadastro entra nas duas telas, na mesma seção. Dado que já existe em outro lugar não ganha segundo campo; campos com opções fixas usam lista suspensa.
- Fontes únicas: WhatsApp no cadastro; família em Família e Legado com a escolha `familiaVisivelIrmaos`; grau filosófico pelas Jornadas da Secretaria; empresas e atividades no VL6 Business. Telas antigas (`/irmaos`, `/irmaos/[id]`, `/irmaos/meu-espaco`, `/configuracoes`) redirecionam para o Portal novo (`lib/membership/portal-paths.ts`).
- Ajustes (20/12/2026): `familiaVisivelIrmaos` sem valor parte da visibilidade da cunhada em Família e Legado; o Tesoureiro (`member:export` sem `member:update`) abre a ficha só para leitura. Os negócios antigos da Central (`MemberCentralProfile.negocios`) saíram: o DTO do perfil devolve `negocios: null`, os casos de uso `SearchBusinessDirectory` e `GetBusinessDirectoryEntry` foram removidos, e `/irmaos/negocios`, `/irmaos/negocios/[id]` e `/admin/novo/teste-irmao/negocios` levam ao VL6 Business (`/business`). A exclusão é pela tela "Negócios antigos" (`/admin/pessoas/negocios`, `memberCentral:manage`), que pede a palavra APAGAR e grava `negocios: []` com Auditoria.
- Linha do tempo do Irmão (20/12/2026, pedido de Luís): todo nome de cargo passa por `getBoardPositionLabel` (`packages/shared/src/enums/governance.ts`), único mapa de nomes; código do banco fora do mapa é escrito por extenso. No "Caminho" do perfil (`lib/membership/perfil-publico.ts`), registros repetidos do mesmo cargo na mesma Gestão são unidos só na exibição; cerimônias mostram a data completa e cargos mostram a Gestão e o período (início e fim).
- Cargos repetidos (20/12/2026, aprovação de Luís): `memberPositionHistory` passa a ser auditado (`withAudit`, com `findById`), e a tela `/admin/pessoas/gestoes/cargos-repetidos` (`boardTerm:manage`) lista os grupos do mesmo Irmão, cargo e Gestão e roda `DedupeMemberPositionHistoryUseCase`, que deixa um registro por grupo com o período da Gestão.

## Atualização de 20/12/2026: biografia pública dos Ex-Veneráveis

- Nova tela `/admin/pessoas/biografias` (área Irmãos e Gestões, `member:update`, em `ADMIN_TOOLS`, sem destaque): textos da família para aprovar e a lista de Ex-Veneráveis com a situação da biografia e do cadastro (só leitura). Sem botão de cadastro mínimo: Luís pediu em 20/12/2026 que tarefas pontuais sejam feitas direto e conferidas por ele, sem botões que acumulam no sistema.
- A ficha única ganhou a seção 11, "Biografia pública" (`modules/public-biography/components/member-public-biography-section.tsx`), com o mesmo formulário do Irmão, a memória da família e o link da família (gerar, aprovar, recusar, cancelar). O Editar perfil do Mestre Instalado leva a `/admin/novo/teste-irmao/biografia-publica`.
- Salvar segue a norma 6: "Salvar e publicar" e "Salvar como rascunho", com as situações Rascunho e Publicado.
- Desde 01/01/2027 as chaves nascem ligadas e seguem o perfil (formação, trabalho, Lattes, publicações, instituições, graus filosóficos), o botão do Irmão é "Autorizar e publicar" e o relato da notícia traz a pergunta "Entra em alguma biografia?", com "Não" já marcado. Regras em 26.
- Site: desde 31/12/2026 cada Ex-Venerável tem página própria em `/ex-veneraveis/<nome>`, aberta pela Galeria de Honra em Gestões (documento 26); a família escreve em `/ex-veneraveis/memoria/<código>` (fora do Google). Cache próprio com a etiqueta `public-home:biografias`.

## Atualização de 30/12/2026: a ficha mora no perfil

- Pedido de Luís: "Edição deve ter tela única de edição". O cadastro do Irmão se edita no próprio perfil (`/comunidade/[memberId]` para a Gestão, `/meu-perfil` para o Irmão), com uma canetinha em cada parte (`?editar=<parte>`). O painel lateral e o bloco "Dados do cadastro" saíram.
- As partes ficam em `lib/membership/partes-do-perfil.ts`. Campo novo do cadastro entra numa parte, nas duas telas: `secoes-da-ficha.tsx` (Gestão) e `editar-perfil-form.tsx` (Irmão). O formulário só é carregado quando a parte está aberta, para poupar leituras do Firestore.
- `/admin/pessoas/irmaos/[id]` leva ao perfil. A página de reserva (`member-edit-panel.tsx`) abre só para cadastro sem perfil.
- O Tesoureiro vê os dados no perfil, sem canetinha. `?ver=irmaos` mostra o perfil como os outros Irmãos veem.
- Todo conteúdo do perfil mora dentro de uma aba. Nada fica solto depois delas, porque no celular apareceria embaixo de todas.

## Atualização de 30/12/2026: formações no modelo do LinkedIn

- Pedido de Luís: "copie o modelo do LinkedIn" nas formações, para o Irmão "acrescentar quantas ele tiver", dentro de Trabalho e formação.
- Cada item fica fechado, com resumo e canetinha (`curriculo-item.tsx`). O botão de adicionar abre um item novo no topo. O teto de 50 é só técnico. O mesmo editor serve ao Irmão e à Gestão.
- Formação pede só a instituição. Certificado pede só o nome. Quem não lembra o mês escolhe só o ano (`inicioSemMes`, `fimSemMes`).
- Item incompleto não fecha nem some ao salvar: o campo obrigatório fica à vista.
- Datas do currículo são lidas em UTC (`periodo-do-curriculo.ts`). No fuso do aparelho, abrir e salvar voltava a data um mês.
- **Cadastro único do currículo:** formações, certificados, empregos, competências, resumo e Lattes moram no perfil (`memberCentralProfiles`). O currículo do VL6 Business lê de lá por `carregarCurriculoCompleto`. Não crie outra lista desses dados. O que já tinha sido digitado no currículo é somado por `unirCurriculo` (`lib/membership/curriculo-unico.ts`) e passa para o perfil quando o próprio Irmão salva Trabalho e formação.
- **Empresa do perfil e VL6 Business:** cada emprego pode guardar `pageId`. O botão "+" cria a página ao salvar; empresa com página de mesmo nome é ligada, nunca duplicada. A caixa "Incluir" põe o Irmão na página da empresa com a mesma atividade do Business (`lib/business/ligar-perfil.ts`). Quem está ligado à página pode editá-la, regra que já valia no Business.
- "Formação principal, em uma linha" continua no cadastro, porque alimenta a biografia pública dos Ex-Veneráveis.

## Atualização de 30/12/2026: Loja de iniciação e nada suprimido

- Pedido de Luís: registrar em qual Loja o Irmão iniciou, "sem inventar demais", e "todos os dados que tivermos na tabela atual, deixe um campo".
- Uma pergunta só, na parte Maçonaria e no cadastro novo: "Iniciou na nossa Loja?". Se não, abrem Loja, Oriente, Potência, data de ingresso e grau em que chegou. Outras Lojas por onde passou ficam em "Paramaçônicas e outras Lojas".
- Regra em `packages/domain/src/modules/membership/lib/loja-de-origem.ts`: o grau de chegada diz quais cerimônias foram fora; sem ele, vale a data de ingresso. Cerimônia de outra Loja não cria sessão no Acervo, não liga colegas de cerimônia e tira o Irmão da sessão criada antes. A sessão em si nunca é apagada sozinha.
- Quem veio de outra Loja conta os anos de Loja pelo ingresso; sem a data, o perfil mostra anos de Maçonaria.
- `dadosDoCadastro` tem linha para todo campo guardado. Opcional em branco não é pendência. Texto ou rede antiga diferente do atual aparece como "antigo".
- Salvar uma parte nunca apaga outra: estado civil não informado deixou de apagar a cunhada.
- O viúvo conserva os dados da cunhada (`MARITAL_STATUSES_KEEPING_SPOUSE`), em respeito à memória dela. Ela sai dos aniversários e da sincronização da Fraternidade Feminina, e o perfil não cobra dela contato nem data. Solteiro e divorciado continuam limpando os dados.

## Atualização de 30/12/2026: nada do perfil espera aprovação

- Pedido de Luís: "não quero que dependa da aprovação de ninguém pra aparecer no perfil do irmão. Temos que ter confiança, mas o Administrador ao ver alguma atividade suspeita em qualquer coisa, ter como modificar".
- Norma: o que o Irmão salva aparece no perfil na hora. Não crie fila de aprovação para dado do perfil. O laço de família com outro Irmão aparece logo como "Informado"; o Irmão citado confere ou exclui depois.
- Contrapartida: todo dado novo do perfil precisa de um caminho para a Administração corrigir ou remover, com Auditoria. No perfil, é a canetinha. No VL6 Business, é `/admin/pessoas/business/[memberId]` (`member:manage`), aberta por "Corrigir no VL6 Business" no perfil: atividades, páginas, currículo, indicados e vagas de um Irmão. O Irmão recebe aviso de cada mudança.
- A correção de um indicado não renova o prazo de 90 dias, e a escolha de mostrar os dados do perfil no currículo continua só do dono.
- O contador "Negócios aguardando revisão" saiu do painel, porque aqueles negócios antigos não aparecem em nenhuma tela.
- Continuam com aprovação as publicações no site público, os textos enviados pela família de um Ex-Venerável, os comentários em notícias e as fotos enviadas ao Acervo. Não são dados do perfil.

## Atualização de 31/12/2026: lista única de Irmãos

- Pedido de Luís: "ainda existe aquela tela antiga, que tanto pedi pra mudar". A tela "Cadastro de Irmãos" (`/admin/pessoas/irmaos`) repetia a Comunidade. Agora a lista é uma só, a Comunidade.
- Quem edita ou exporta cadastros (`member:update` ou `member:export`) vê na Comunidade o quadro "Só a Gestão vê": Novo Irmão, Relatório, Duplicados, filtros por situação, grau, cargo e cidade, e, em cada cartão, CIM, situação, acesso e o que falta. A busca da Gestão acha também por CIM, cidade, cunhada e filhos (`lib/membership/comunidade-gestao.ts`).
- `/admin/pessoas/irmaos` continua valendo para links e números do painel, e leva os filtros junto.
- A página de reserva da ficha (`member-edit-panel.tsx`) foi retirada. A conta de teste abre no perfil para quem edita cadastros; para os demais continua invisível.
- Não crie outra lista de Irmãos nem outra tela de edição do cadastro.

## Atualização de 31/12/2026: um só padrão

- Regra permanente de Luís: "Nunca crie um padrão e deixe o antigo. Converta sempre." O padrão visual, os módulos e as fases estão no documento 41.
- As classes comuns mudaram para `components/gestao-ui.ts`. Permissões e papéis aparecem em português, por `lib/auth/rotulos-permissao.ts`.

## Atualização de 31/12/2026: porta única de publicação

Desenho aprovado por Luís em 31/12/2026. `/admin/publicacoes/novo`, `/admin/novo/evento` e `/admin/acervo/publicar` saíram, e os endereços levam à tela nova.

- **Uma porta** (`/admin/novo/publicar`): registrar sessão ou evento, continuar um acontecimento ou publicar outra coisa.
- **Um registro** (`/admin/novo/publicar/registrar`): só o essencial, com "Salvar e publicar na Agenda" e "Salvar como rascunho".
- **Uma ficha por acontecimento** (`/admin/publicacoes/[eventId]`): Dados, Contar como foi, Fotos e arquivos, Onde sai e Conferir. No celular, uma parte por vez (`?parte=`); no computador, tudo na mesma tela. O uso eventual fica em `/admin/publicacoes/[eventId]/mais`.

Normas:

1. Todo texto, foto ou aviso de um acontecimento nasce na ficha dele. Não crie outro assistente nem outro editor de notícia de acontecimento.
2. O relato é um só. Dele saem a notícia, o Site e o texto do WhatsApp (`modules/publicacao/lib/relato.ts` e `texto-whatsapp.ts`).
3. Publicar é uma ação só, `publicarAcontecimento` (`modules/publicacao/lib/publicar-acontecimento.ts`), agora ou agendada. Lugar novo entra em `destinos.ts`.
4. Acontecimento em rascunho (`Event.rascunho`) não aparece em nenhuma tela dos Irmãos, no Site, no calendário assinado nem nas métricas. Leitura nova de eventos usa os repositórios, que já filtram.
5. Aviso e notificação começam desligados. Quem publica decide.
6. `modules/publicacao` pode usar Agenda, Conteúdo, Acervo e Gestão. O contrário não: só as páginas chamam a Publicação.

## Atualização de 31/12/2026: fotos dos perfis em lote

`/admin/pessoas/irmaos/fotos` (área Irmãos, também em Comunidade, "Só a Gestão vê") recebe várias fotos ou um `.zip`, casa cada arquivo com o Irmão pelo nome completo e só grava depois da conferência.

1. A foto do perfil continua a fonte única. A tela grava `Member.fotoUrl` pelo mesmo envio da ficha e não toca no resto do cadastro.
2. Só o nome igual e único casa sozinho (`modules/membership/lib/casar-fotos.ts`). Pai e filho, homônimo ou nome incompleto ficam para a pessoa escolher.
3. Quem já tem foto que abre fica como está. Arquivo quebrado conta como sem foto.
4. Fotos de Irmãos não entram no repositório, que é público.

## Atualização de 01/01/2027: dez módulos, os mesmos do menu do Irmão

Aprovado por Luís. Os nomes e a ordem vêm de uma lista só, `lib/modulos/modulos-do-portal.ts`, lida pela Gestão (`admin-tool-directory.ts`) e pelo menu do Irmão (`portal-menu.ts`).

| Módulo           | Endereço                    | O que recebeu                                                        |
| ---------------- | --------------------------- | -------------------------------------------------------------------- |
| Irmãos e Gestões | `/admin/novo/irmaos`        | Cadastro, Gestões, biografias, honrarias                             |
| Agenda           | `/admin/novo/agenda`        | Agenda, registrar, locais, revisão                                   |
| Comunicação      | `/admin/novo/comunicacao`   | Publicações (antes em Publicar), notícias, avisos, artes             |
| Memória          | `/admin/novo/memoria`       | O antigo Acervo                                                      |
| Biblioteca       | `/admin/novo/biblioteca`    | Sem mudança                                                          |
| Conhecimento     | `/admin/novo/conhecimento`  | Mais as Produções dos Irmãos (antes Publicações dos Irmãos)          |
| VL6 Business     | `/admin/novo/business`      | Business e Negócios antigos (antes em Irmãos)                        |
| Paramaçônicas    | `/admin/novo/paramaconicas` | Antes em Irmãos                                                      |
| Cripta           | `/admin/novo/cripta`        | Antes em Portal e Sistema                                            |
| Administração    | `/admin/novo/administracao` | Acessos e perfis, Métricas e Auditoria, configurações, termos e Loja |

- **Publicar é botão, não módulo.** A porta única continua em `/admin/novo/publicar`, com página própria, no topo da entrada e no grupo Gestão do menu.
- **Endereços antigos** (`acervo`, `auditoria`, `acessos`, `sistema`, `sessao`, `portal-sistema`) levam ao módulo de hoje (`AREA_ANTIGA`).
- **Nenhuma permissão mudou.** As telas repetidas se juntaram depois, com desenho aprovado por Luís em 01/01/2027: Avisos, Lixeira, Ensaios da Cripta e o filtro Perfil suspenso da Comunidade (documento 41).
- **Pendência conta em um módulo só**, o do prefixo mais específico (`painel-numeros.ts`).

## Atualização de 01/01/2027: página da entidade paramaçônica no Site

Aprovado por Luís, com edição só pela Administração (`paramasonicEntity:manage`).

1. A ficha em `/admin/pessoas/paramaconicas/[entityId]` é o único lugar da entidade: dados, página no Site, cargos e integrantes. Cada parte abre para edição no próprio lugar, pela canetinha.
2. `paginaSite` guarda nome no Site, chamada, texto, Instagram e situação (Rascunho, Publicado ou Encerrado). O brasão é o `crestUrl` da entidade, o mesmo do Portal.
3. A página inicial, a lista e a página da entidade leem por `loadParamaconicas`. Não escreva texto de entidade no código.
4. O endereço nasce do nome e não muda depois, para não quebrar link já compartilhado.
5. Os próximos eventos vêm da Agenda: públicos e ligados à entidade. Integrante nunca vai ao Site.
6. Entidade nova, como Castelo ou Abelhinhas, ganha página pelo botão Criar página, sem código.
