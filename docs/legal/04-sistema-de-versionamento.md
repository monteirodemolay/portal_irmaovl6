# Sistema de Versionamento — Termos de Uso e Política de Privacidade

> Especificação técnica de como a Política de Privacidade (`02-politica-privacidade.md`) e os Termos de Uso (`03-termos-de-uso.md`) permanecem sincronizados com o comportamento real do Portal, com histórico permanente, aceite auditável e notificação de mudanças. Complementa o mock-up funcional já validado (área "Termos e Privacidade" do perfil).
>
> Este documento segue o padrão de modelagem já usado no Portal para dados que exigem trilha imutável (`auditLogs`, `publicationConsents` — ver `docs/legal/01-inventario-dados-lgpd.md` §3.8), evitando reinventar um segundo padrão de auditoria.

## 1. Numeração de versão

Antes da semântica de versões, o sistema reconhece uma classificação histórica especial: **Marco Inicial**. Toda versão `1.0.0` publicada como primeira versão de um documento é exibida no histórico como Marco Inicial, ainda que o registro legado tenha sido persistido com a classificação técnica `mudanca_institucional`. O registro original não é alterado; apenas sua apresentação institucional é normalizada.

Semântica `MAJOR.MINOR.PATCH`, aplicada independentemente a cada documento (Política e Termos têm numeração própria):

- **MAJOR** — mudança jurídica ou de tratamento de dados que exige novo aceite dos usuários (ex.: nova finalidade, novo compartilhamento com terceiro).
- **MINOR** — nova funcionalidade do Portal que passa a ser coberta pelo documento, sem mudar direitos/obrigações existentes (ex.: lançamento de um módulo novo).
- **PATCH** — correção de redação, ajuste de clareza, correção de erro material, sem mudança de sentido.

Cada versão carrega uma classificação obrigatória (mesmo enum sugerido no pedido original): `correcao | adequacao | nova_funcionalidade | mudanca_juridica | mudanca_operacional | mudanca_seguranca | mudanca_lgpd | mudanca_institucional`.

## 2. Modelo de dados proposto

Duas coleções novas no Firestore, seguindo o padrão já usado por `auditLogs`/`publicationConsents` (append-only, sem update/delete):

```
legalDocumentVersions/{id}
  tenantId
  documento: 'politica_privacidade' | 'termos_uso'
  versao: string            // "1.2.0"
  dataPublicacao: timestamp
  autor: string             // uid de quem publicou
  responsavel: string       // nome/cargo institucional
  classificacao: enum       // ver seção 1
  motivo: string
  impacto: 'baixo' | 'medio' | 'alto'
  itensAlterados: string[]
  exigeNovoAceite: boolean
  conteudoMarkdown: string  // snapshot completo do texto publicado
  diffResumo: string        // resumo gerado para o banner/notificação
  status: 'rascunho' | 'em_aprovacao' | 'publicado'
```

```
legalDocumentAcceptances/{id}
  tenantId
  userId
  documento: 'politica_privacidade' | 'termos_uso'
  versaoAceita: string
  aceitoEm: timestamp
  ip: string
  userAgent: string
  dispositivo: string
  hashVersao: string   // hash do conteúdo da versão aceita, para prova de integridade
```

Ambas as coleções: `allow write: if false` nas Firestore Rules (escrita só via Admin SDK/Server Action), `allow read` restrito ao próprio usuário (para `legalDocumentAcceptances`) ou a quem tiver `legalDocument:read`/`legalDocument:manage`. Nunca há `update`/`delete` — cada mudança é um novo documento, exatamente como já ocorre em `publicationConsents`.

**Observação de reaproveitamento:** a coleção `legalDocumentAcceptances` é estruturalmente idêntica ao padrão já validado em `publicationConsents` (`packages/domain/src/modules/central/entities/publication-consent.entity.ts` — ver auditoria §3.3). Recomenda-se implementar seguindo o mesmo `use case`/repositório, só trocando o domínio.

## 3. Fluxo de aceite no cadastro

1. No cadastro (autorreivindicação ou convite), a tela final exige dois checkboxes independentes: "Li e concordo com os Termos de Uso" e "Li e estou ciente da Política de Privacidade", cada um linkando para a versão vigente.
2. A conta só é criada após ambos marcados — a Server Action de criação de usuário passa a exigir, como pré-condição, um registro em `legalDocumentAcceptances` para as duas versões vigentes no momento (mesma transação/lote da criação da conta).
3. O registro grava IP e User-Agent capturados na própria requisição (o mesmo padrão de captura de IP já usado no rate limiter de login, `apps/web/src/lib/api/get-client-ip.ts`).

## 4. Fluxo de alteração dos documentos

Sempre que uma versão é publicada:

1. Nunca sobrescreve a anterior — cria um novo documento em `legalDocumentVersions` com `status: 'publicado'` e mantém os anteriores intactos.
2. Se `exigeNovoAceite: true`, todo usuário cuja `legalDocumentAcceptances` mais recente aponte para uma versão anterior passa a ser sinalizado como pendente (calculado em tempo de leitura, comparando a versão aceita com a versão vigente — sem necessidade de tabela de "pendências" separada).
3. Dispara notificação interna (reaproveitando a coleção `notifications` já existente — `tipo: 'legal_update'`) para os usuários pendentes.
4. Um banner aparece após o login (já prototipado no mock-up) até que o usuário revise e aceite a nova versão.

## 5. Manutenção contínua (detecção de impacto)

### Processo por marcos de commit

Cada revisão jurídica deve registrar dois pontos objetivos:

1. **Marco jurídico anterior** — commit do repositório no qual a última auditoria jurídica foi encerrada.
2. **Marco técnico revisado** — commit efetivamente em Production usado como limite final da comparação.

A revisão analisa somente o intervalo entre esses marcos, classifica cada alteração como sem impacto jurídico, atualização documental sem novo aceite ou alteração material com novo aceite, e grava os dois SHAs nos itens alterados da nova versão. O arquivo `docs/legal/05-marcos-revisao.md` mantém a trilha consolidada. Branches e PRs ainda não publicados em Production ficam fora do marco e entram na revisão seguinte depois de publicados.

Processo institucional (não totalmente automatizável hoje, dado que não há Cloud Functions/triggers em produção — ver auditoria §2):

1. Ao planejar uma funcionalidade nova ou uma mudança relevante no tratamento de dados, quem a especifica preenche um checklist de impacto em LGPD (seções afetadas da Política/Termos, novo dado coletado, novo compartilhamento).
2. Esse checklist gera um rascunho de nova versão (`status: 'rascunho'`) na coleção `legalDocumentVersions`, com o `diffResumo` preenchido manualmente ou semi-assistido.
3. Um administrador com `legalDocument:manage` revisa e move o rascunho para `em_aprovacao` e depois `publicado`.
4. A publicação dispara o fluxo da Seção 4.

**Nota de escopo:** como o Portal não roda Cloud Functions (plano Firebase Spark), a "detecção automática" de impacto mencionada no pedido original deve ser implementada como uma rotina de cron (mesmo padrão dos jobs existentes em `apps/web/src/app/api/cron/*`) que compara o schema de dados entre deploys, ou como parte do processo de revisão de código (checklist em PR), não como um trigger reativo em tempo real.

## 6. Área "Termos e Privacidade" (perfil do Irmão)

Já especificada e prototipada no mock-up funcional (artifact publicado na conversa). Consome diretamente as duas coleções acima:

- Política e Termos vigentes → última versão com `status: 'publicado'` de cada documento.
- Histórico completo → listagem de `legalDocumentVersions` por documento, ordenada por versão.
- Meu aceite → última `legalDocumentAcceptances` do usuário logado, por documento.
- Comparação entre versões → diff entre dois `conteudoMarkdown` (pode usar uma lib de diff de texto no servidor; o mock-up usa diffs pré-computados apenas para demonstração).
- Central de solicitações → formulário que cria uma solicitação (nova coleção `privacyRequests`, com o mesmo padrão de auditoria) encaminhada à Secretaria, já que hoje não há atendimento automatizado de exportação/eliminação (ver auditoria §8, item 8).

## 7. Estado da implementação (atualizado em 22/09/2026)

Implementado, com código real no `apps/web`/`packages/*` (não é mais só especificação):

- Coleções `legalDocumentVersions` e `legalDocumentAcceptances` no Firestore, com regras append-only análogas a `publicationConsents` (`firestore.rules`), e índices compostos em `firestore.indexes.json`.
- Domínio: `LegalDocumentVersion`/`LegalDocumentAcceptance` (entidades), `PublishLegalDocumentVersionUseCase`, `ListLegalDocumentVersionsUseCase`, `GetLegalAcceptanceStatusUseCase`, `RecordLegalAcceptanceUseCase` — todos com testes unitários (`packages/domain/src/modules/legal/`).
- RBAC: recurso `legalDocument` (`read` para todo papel com acesso ao Portal, `manage` só Administração) em `packages/shared/src/enums/rbac.ts`.
- Aceite obrigatório no cadastro: `claimMemberAccountAction` (`apps/web/src/modules/membership/actions/claim-actions.ts`) agora bloqueia a criação da conta sem as duas versões vigentes aceitas, e grava IP/User-Agent/hash no mesmo fluxo.
- Gate de reaceite: `(member)/layout.tsx` redireciona qualquer Irmão com pendência para a área real "Termos e Privacidade" (`/irmaos/configuracoes/termos-e-privacidade`), que lê e grava dados de verdade (não é mais o mock-up isolado).
- Leitura pública (pré-login) dos documentos vigentes em `/termos/politica-privacidade` e `/termos/termos-uso`.
- Script de bootstrap `scripts/seed-legal-documents.ts` publica a v1.0.0 a partir de `02-politica-privacidade.md`/`03-termos-de-uso.md`.
- **Painel administrativo** (`/admin/configuracoes/termos-e-privacidade`, permissão `legalDocument:manage`) — lista todo o quadro de Irmãos com o status de aceite de cada documento (em dia/pendente/versão/data), e uma tela de histórico completo por Irmão (`/admin/configuracoes/termos-e-privacidade/[userId]`) com todas as versões já aceitas, hash, IP/User-Agent e origem (`self_service` vs `migracao_pre_existente`, ver §8). Só a Administração enxerga o aceite de outros Irmãos — cada Irmão continua só vendo o próprio, em `/irmaos/configuracoes/termos-e-privacidade`.
- **UI de administração para publicar novas versões** (`/admin/configuracoes/termos-e-privacidade/editar/[documento]`, mesma permissão `legalDocument:manage`) — formulário com o texto completo em Markdown (pré-preenchido com a versão vigente), versão semver sugerida automaticamente (incrementa o PATCH), classificação, impacto, motivo, itens alterados, resumo para o aceite e opção de exigir novo aceite. Publicar uma nova versão não exige mais rodar script nem chamar o Use Case diretamente — o formulário chama `PublishLegalDocumentVersionUseCase` (`legal-admin-actions.ts`) e, quando marcado "exigir novo aceite", já dispara `notifyAllActiveUsers` automaticamente na mesma Server Action (o gap descrito no fim deste documento está fechado para esse caminho; só continua valendo para quem publicar via script/Use Case direto).
- **Leitura do texto completo em painel na própria página** — a área "Termos e Privacidade" do Irmão abre o texto integral num Drawer (mesma página), em vez de navegar para `/termos/[documento]` em nova aba; as páginas públicas `/termos/politica-privacidade` e `/termos/termos-uso` continuam existindo à parte, para o fluxo de reivindicação de conta (pré-login).

Ainda NÃO implementado (trabalho futuro, não confundir com o que está pronto):

- **Detecção automática de impacto** ao alterar código (checklist de PR/cron) — item 5 continua sendo processo institucional, não automação.
- **Comparação visual entre versões** (diff) na área "Termos e Privacidade" — a página mostra o histórico completo, mas não um diff lado a lado.
- **Central de solicitações** (exportação/eliminação sob pedido) — continua manual, via Secretaria; não há formulário nem coleção `privacyRequests` implementada.

## 8. Aceite de contas pré-existentes (migração institucional)

Quando a v1.0.0 foi publicada, 6 contas já existiam e estavam em uso normal do Portal desde antes do sistema de aceite existir. Duas opções foram consideradas: (a) forçar cada uma a passar pelo gate de reaceite no próximo login, ou (b) reconhecer institucionalmente que essas contas já usam o Portal e conceder o aceite administrativamente. A Loja optou pela opção (b).

Para isso, `LegalDocumentAcceptance` ganhou o campo `origem: 'self_service' | 'migracao_pre_existente'`:

- `self_service` — o próprio usuário marcou os checkboxes e confirmou; `ip`/`userAgent` refletem a requisição real.
- `migracao_pre_existente` — concedido administrativamente para uma conta que já existia antes da versão em questão ser publicada; `ip`/`userAgent` ficam sempre `null` (nunca fabrica uma ação que não aconteceu).

**Importante:** isso não é o comportamento padrão para toda versão nova — só se aplica à migração pontual das contas que já existiam quando o sistema de aceite entrou no ar. A partir da v1.0.0 em diante, qualquer novo aceite (inclusive de reaceite de uma versão futura) segue `self_service`, gravado pelo próprio Use Case (`RecordLegalAcceptanceUseCase`) a partir de uma ação real do usuário.

### Incidente relacionado (RBAC não sincronizado)

A publicação também expôs um problema separado: `legalDocument:read`/`legalDocument:manage` foram adicionados ao vocabulário de permissões (`packages/shared/src/enums/rbac.ts`), mas os papéis (`roles`) e os Custom Claims de usuários **já existentes no tenant não recebem chaves de permissão novas automaticamente** — isso já era um comportamento documentado do sistema (`SyncSystemRolePermissionsUseCase`), mas ninguém rodou a sincronização depois do deploy, causando erro (`ForbiddenError`) ao carregar a área "Termos e Privacidade" para todo Irmão do tenant. Corrigido rodando `SyncSystemRolePermissionsUseCase` para os 4 papéis do sistema e `syncUserClaims` para os 6 usuários. **Lição para futuras permissões novas:** depois de adicionar uma chave ao RBAC, rodar a sincronização de papéis/claims do tenant faz parte do deploy, não é opcional.

Adicionado também um error boundary dedicado (`apps/web/src/app/(member)/error.tsx`) para que um erro de permissão nesse estilo não resulte em página em branco, e sim numa mensagem com botão de "Tentar novamente".

**Nota (superada por §7):** o `PublishLegalDocumentVersionUseCase` continua sem disparar `notifyAllActiveUsers` sozinho — isso é responsabilidade de quem chama o Use Case. A UI de administração (`/admin/configuracoes/termos-e-privacidade/editar/[documento]`) já aciona a notificação quando "exigir novo aceite" está marcado; só publicar via script/Use Case direto ainda exige disparar a notificação manualmente.

## 9. Registro de alteração — 24/09/2026

### 1.1.0 — Integração automática Notícias ↔ Acervo

- **Classificação:** `nova_funcionalidade` / `mudanca_operacional`
- **Impacto:** baixo
- **Motivo:** permitir que notícias institucionais vinculadas a Eventos/Sessões preservem automaticamente no Acervo VL6 suas fotos, vídeos diretos e documentos, sem confundir a data editorial da matéria com a data histórica do acontecimento.
- **Itens alterados:** Inventário LGPD §3.7; Política de Privacidade §17.2; Termos de Uso §8.2-A.
- **Novo terceiro/subprocessador:** não. O armazenamento continua no Vercel Blob já declarado.
- **Nova finalidade:** não; trata-se de extensão operacional da finalidade já declarada de preservação da memória histórica institucional.
- **Exige novo aceite:** **não**. A mudança não amplia a finalidade, não cria novo compartilhamento externo e não altera direitos/obrigações dos usuários; documenta uma nova forma técnica de incorporar ao Acervo conteúdo institucional já publicado pela própria Loja.

## 10. Registro de alteração — 29/09/2026

### 1.2.0 — Nome do autor exibido nos comentários de Notícias + moderação notificada

- **Classificação:** `nova_funcionalidade` / `mudanca_operacional`
- **Impacto:** baixo
- **Motivo:** os comentários em notícias institucionais já existiam no Portal (`NewsComment`), mas nunca haviam sido documentados nesta trilha; a exibição do nome do autor junto ao comentário aprovado e o disparo automático de notificação interna para os Administradores com `news:manage` a cada novo comentário pendente são o motivo direto desta atualização.
- **Itens alterados:** Inventário LGPD §3.6-A (nova); Política de Privacidade §8.5 e §10; Termos de Uso §6.
- **Novo terceiro/subprocessador:** não — a notificação usa a coleção `notifications` já existente, sem canal externo novo.
- **Nova finalidade:** não. O comentário sempre foi atribuído a um autor (`autorId`) e qualquer Irmão autenticado já vê o nome completo de qualquer outro Irmão em todo o Portal (Diretório interno, §3.2 do Inventário) — exibir o nome junto ao comentário aprovado não cria uma categoria de exposição nova, só documenta uma que já existia sem registro formal.
- **Exige novo aceite:** **não**. Não há novo dado coletado, novo compartilhamento externo ou mudança de direitos/obrigações — é a formalização documental de uma exibição de dado já publicamente visível entre Irmãos autenticados em qualquer outra tela do Portal.

## 11. Marco de revisão — 30/09/2026

### 2.0.0 — Cripta Digital + transparência técnica consolidada

- **Marco jurídico anterior:** `24d09676532a91f82ef1a81801b58d9ce57be116` (29/09/2026).
- **Marco técnico revisado:** `1c699dd7f19cf04c80e85ea64f2214977cd742ab` (Production após PR #200).
- **Intervalo analisado:** 25 commits.
- **Fora do marco:** PR #201 / branch `fix/perfil-edicao-inline`, ainda não publicado em Production na data da revisão.
- **Política de Privacidade:** v2.0.0, classificação `mudanca_lgpd`, impacto alto.
- **Termos de Uso:** v2.0.0, classificação `nova_funcionalidade`, impacto alto.
- **Exige novo aceite:** **sim**, em ambos os documentos.
- **Motivo principal:** a Cripta Digital introduz cartas privadas, anexos, destinatários, armazenamento temporário no Wix, cifragem, custódia offline/externa e hipóteses excepcionais de abertura/entrega — categoria relevante de tratamento que não existia no Marco Inicial.
- **Outras adequações consolidadas:** comentários moderados em Notícias; integração automática Notícias ↔ Acervo; centralização de privacidade do Perfil em Configurações; preferências locais de aparência/acessibilidade e cookie funcional de tema; novo fluxo visual de aceite.
- **Novo subprocessador documentado:** Wix Media Manager, limitado ao ciclo operacional da Cripta.
- **Nova finalidade:** sim, guarda privada de mensagens/cartas pessoais na Cripta.
- **Resultado:** revisão preparada automaticamente no painel administrativo. A Administração revisa e publica, sem reconstruir manualmente versão, classificação, motivo, itens alterados ou resumo.

O próximo ciclo de auditoria deve começar no commit que efetivamente entrar em Production contendo esta revisão jurídica, e não no SHA de uma branch/PR ainda pendente.

## 12. Registro de alteração — 03/10/2026

### 2.1.0 — Ficha da carta (modo de entrega e retenção) e registro permanente das cerimônias da Cripta

- **Classificação:** `mudanca_operacional` (ficha da carta) + `mudanca_lgpd` sem exigência de aceite (registro de cerimônia) — ver justificativa abaixo.
- **Impacto:** baixo.
- **Motivo:** (a) o Irmão passou a poder, em qualquer reabertura do recebimento, rever o modo de entrega de uma carta já selada (privada/sessão/ambas) e reter sua entrega, sem decifrar o conteúdo e sem justificar — implementado via `docs/architecture/cripta-reabertura-ficha-e-cerimonia.md`, seções 1–2; (b) a Loja passou a manter registro permanente de presença e resultado do sorteio dos Guardiões em cada cerimônia (Inauguração/Abertura/Fechamento/Reabertura), para auditoria e para o registro histórico — seções 2–4 do mesmo documento.
- **Itens alterados:** Inventário LGPD §3.9 (Cripta Digital VL6, dois novos itens); Política de Privacidade §8.9, §15 (tabela de retenção) e §17.5; Termos de Uso §10-A.
- **Novo terceiro/subprocessador:** não.
- **Nova finalidade:** não, no sentido jurídico — (a) é um mecanismo de controle do próprio titular sobre um dado que ele mesmo gera (amplia autonomia, não cria exposição nova a terceiros); (b) é equivalente, em natureza, ao registro de ata de sessão que a Loja já mantém para outras cerimônias, agora formalizado para a Cripta.
- **Exige novo aceite:** **não**. Em (a), o Irmão só ganha um controle adicional sobre seus próprios dados — nenhuma obrigação ou exposição nova lhe é imposta. Em (b), o dado gravado (presença e resultado de sorteio por nome) é da mesma natureza de dado de participação em sessão já coberto pelos Termos (comparecimento a eventos, §3.6 do Inventário) — não é conteúdo de carta, não é dado da ficha de nenhum Irmão, e não cria compartilhamento com terceiro externo à Loja.

## 13. Registro de alteração — 03/10/2026 (continuação)

### 2.2.0 — Rastreamento das partes dos Guardiões (válida/comprometida)

- **Classificação:** `mudanca_operacional`.
- **Impacto:** baixo.
- **Motivo:** Shamir's Secret Sharing não permite revogar uma parte tecnicamente — perder confiança em uma parte (Guardião falecido, impedido, pen drive extraviado ou retido) só pode ser resolvido de verdade por uma cerimônia de Renovação (reconstruir a chave, gerar uma nova, reselar cartas pendentes, redistribuir partes novas). Antes disso, a Loja precisa de um contador institucional de quantas partes ainda confia, com alerta antes de chegar ao limiar (3 de 5) — documentado em `docs/architecture/cripta-reabertura-ficha-e-cerimonia.md` §10. A cerimônia de Renovação em si (a parte que reconstrói/gera/reselada chaves) ainda não foi implementada; só o rastreamento e o alerta.
- **Itens alterados:** Inventário LGPD §3.9 (novo item: rastreamento das partes); Política de Privacidade §8.9.
- **Novo terceiro/subprocessador:** não.
- **Nova finalidade:** não — é extensão operacional do mesmo registro de cerimônia/custódia já declarado na v2.1.0, agora cobrindo o status de cada parte individualmente.
- **Atenção registrada:** o motivo (texto livre, opcional) que a Administração pode anotar ao marcar uma parte comprometida poderia, na prática, conter informação de saúde/óbito do Guardião, ainda que o campo não exija isso — recomendação operacional de preencher só a categoria (extravio/impedimento), não detalhe clínico, registrada no Inventário §3.9.
- **Exige novo aceite:** **não**. É dado administrativo sobre o exercício da função de Guardião, não dado pessoal geral do titular, e não cria finalidade nova nem compartilhamento externo.

## 14. Registro de alteração — 03/10/2026 (continuação)

### 2.3.0 — Lista de presença completa, exportação de elegíveis e notificação de nível crítico

- **Classificação:** `mudanca_operacional`.
- **Impacto:** baixo.
- **Motivo:** três itens pendentes do Architecture da Cripta, fechados por decisão institucional explícita: (a) Abertura/Fechamento passam a registrar, opcionalmente, a lista completa de presentes — incluindo, por decisão, Irmãos Ativos sem conta vinculada ao Portal, registrados por nome em texto livre; (b) a Administração pode exportar uma lista de Irmãos elegíveis para levar ao ambiente offline da Renovação de Guardiões, reduzindo erro de digitação; (c) quando as partes válidas dos Guardiões caem abaixo do limiar necessário, o Portal notifica automaticamente quem tem permissão `tenant:manage`, pela Central de Avisos já existente.
- **Itens alterados:** Inventário LGPD §3.9 (três novos itens); Política de Privacidade §8.9.
- **Novo terceiro/subprocessador:** não.
- **Nova finalidade:** não — (a) e (b) são extensão operacional do mesmo registro de cerimônia/custódia já declarado; (c) reaproveita a infraestrutura de notificação interna já existente e documentada para o Portal em geral, sem conteúdo pessoal novo na própria notificação.
- **Atenção registrada:** o item (a) é o único que introduz dado de pessoa até então sem nenhum registro de nome neste sistema (Irmão Ativo sem conta vinculada) — campo opcional, não bloqueia nenhum ato, e documentado como tal no Inventário §3.9.
- **Exige novo aceite:** **não**. Nenhum dos três cria finalidade nova, compartilhamento com terceiro externo, ou altera direito/obrigação de usuário — (a) é dado de participação em sessão (mesma natureza já coberta pelos Termos), (b) e (c) são puramente operacionais/administrativos.

## 15. Registro de alteração — 06/10/2026

### 2.3.1 — Envio de fotos pelo editor de notícias

- **Classificação:** `ajuste_informativo`.
- **Impacto:** baixo.
- **Motivo:** o formulário de notícias (admin) passou a aceitar o envio direto de fotografias (antes só havia campo de URL e importação do site oficial). O armazenamento (Vercel Blob), os perfis com acesso e a finalidade editorial/institucional são os mesmos já declarados; a Política passa a dizer expressamente que essas fotos usam URL direta do Blob (sem proxy) e não têm purga automática.
- **Itens alterados:** Inventário LGPD §3.6-A (novo parágrafo "Envio de fotos pelo editor de notícias"); Política de Privacidade §17.2 (novo parágrafo). Termos de Uso: sem alteração (permanecem 2.1.0).
- **Novo terceiro/subprocessador:** não.
- **Nova finalidade:** não.
- **Exige novo aceite:** **não**. Não cria finalidade, compartilhamento externo nem dado pessoal novo para o Irmão; só detalha como o conteúdo editorial já existente é armazenado.

## 16. Registro de alteração — 06/10/2026

### Política 2.3.2 / Termos 2.1.1 — Revisão assistida de pessoas no Acervo

- **Classificação:** `mudanca_operacional` / `adequacao`.
- **Impacto:** baixo.
- **Motivo:** a revisão ampliada de fotografias do Acervo passou a usar, em navegadores compatíveis, a API nativa `FaceDetector` para localizar visualmente regiões faciais no próprio dispositivo do administrador. A identificação continua humana. O Portal não cria embedding/template biométrico, não persiste coordenadas dos rostos, não envia a fotografia a serviço externo de reconhecimento e não grava identidade automaticamente. Sugestões de nomes são apenas contextuais, derivadas de `pessoasIdentificadas` já confirmadas manualmente em outras fotos do mesmo conjunto.
- **Itens alterados:** Inventário LGPD §1, §3.7, §4, §6, §7, §8 e §9; Política de Privacidade §8.10, §9, §17.2 e versão 2.3.2; Termos de Uso §8.2-B e versão 2.1.1.
- **Novo terceiro/subprocessador:** não.
- **Nova finalidade:** não; continua sendo catalogação e preservação da memória institucional por administradores autorizados.
- **Dado biométrico persistido:** não.
- **Exige novo aceite:** **não**, por se tratar de auxílio local e efêmero à revisão humana, sem criação de base biométrica, sem novo compartilhamento externo e sem alteração de finalidade. **Qualquer futura etapa que gere embeddings, templates ou comparação biométrica deverá ser tratada como nova revisão LGPD antes de ser habilitada.**

## Revisão preparada — 06/10/2026 — Conhecimento VL6

- Política preparada: **2.4.0**, classificação `mudanca_lgpd`.
- Termos preparados: **2.4.0**, classificação `nova_funcionalidade`.
- Impacto: alto, pela nova finalidade de acompanhamento individual e coleta de respostas/desempenho.
- Motivo: implantação aditiva do Conhecimento VL6 com autorização por grau, formação, progresso privado, avaliações, correção humana e certificados.
- Itens alterados: Inventário LGPD, Política, Termos; arquitetura e protocolos do novo módulo.
- Novo fornecedor: não. Firestore e Vercel já existentes; novo armazenamento privado específico sem mudança da Biblioteca.
- Novo aceite recomendado: **sim**, por nova finalidade de tratamento e novas condições de uso.
- Estado: **preparado no PR; não publicado nem aplicado a usuários**. Conferir a versão vigente no painel antes da publicação e ajustar o número se houver versão posterior. Registrar SHA de Production como marco somente após implantação confirmada.

## Revisão preparada — 07/10/2026 — Exclusão administrativa de formações

- Política/Termos preparados: **2.4.1**, alteração operacional de baixo impacto, complementar à preparação 2.4.0.
- Motivo: exclusão lógica pelo administrador, confirmação de participantes, concorrência e trilha de auditoria.
- Itens alterados: Inventário, Política, Termos e protocolo de Conhecimento.
- Não cria dados, finalidade, fornecedor ou prazo de retenção novo.
- Novo aceite por este ajuste: **não**; permanece a recomendação de aceite da implantação do Conhecimento (2.4.0).
- Estado: documentação preparada; não publicada no painel jurídico nem aplicada aos usuários. Conferir a versão vigente antes de publicar.

## Revisão preparada — 11/10/2026 — Retirada das telas de importação em lote

- Termos preparados: ajuste informativo da §3 (forma de cadastro do Irmão). Política e Inventário: sem alteração, pois não descreviam a importação em lote.
- Motivo: as três importações administrativas (planilha/PDF de Irmãos, nominata histórica de Gestões e nominata DeMolay Rio Verde 350) já foram executadas e as telas foram removidas da Central de Administração. Os dados importados permanecem nos cadastros de origem, sem alteração.
- Efeito: reduz uma forma de coleta; novos cadastros passam a ser feitos apenas manualmente pela Secretaria.
- Novo dado, finalidade, terceiro ou prazo de retenção: **não**.
- Novo aceite: **não**; ajuste meramente informativo.
- Estado: documentação preparada no PR; conferir a versão vigente dos Termos antes de publicar no painel jurídico.

## Registro de alteração — 15/12/2026

### Publicação automática controlada Portal → Portal público (Wix)

- **Classificação:** `mudanca_lgpd` com nova finalidade de compartilhamento controlado.
- **Motivo:** Notícias e Palavra do Venerável publicadas passam a sair automaticamente no vl6.com.br pelas APIs oficiais do Wix, com lista branca de campos, sempre nos dois lugares.
- **Itens alterados:** inventário de dados (nova seção de publicação controlada), Política de Privacidade (seção do site público) e Termos de Uso (responsabilidade de quem publica nessas categorias).
- **Novo aceite:** recomendado quando o sistema de aceite estiver ativo, por ser nova finalidade de compartilhamento com terceiro, limitado a Notícias e Palavra do Venerável, sempre públicas e sem dados de cadastro, cartas ou conhecimento.

## Registro de alteração — 16/12/2026

### Arquivos e fotos do Portal no Wix Media

- **Classificação:** `ajuste_informativo` (troca de operador de armazenamento já declarado, sem dado, finalidade ou prazo novo).
- **Motivo:** o Vercel Blob foi suspenso por excesso de uso no plano gratuito. Os envios novos do Portal passam para o Wix Media Manager, já declarado como operador, em pastas por ano, mês e evento; dados pessoais em pasta restrita; backup diário como arquivo privado.
- **Itens alterados:** inventário de dados (nova seção "Arquivos e fotos no Wix Media", linhas de armazenamento) e Política de Privacidade (lista de operadores: Wix Media amplia o uso; Vercel Blob fica com os arquivos anteriores). Termos de Uso: sem alteração, pois não descrevem o provedor de armazenamento.
- **Novo aceite:** não, por ser ajuste informativo: o Wix já constava como operador, o regime de URL dos arquivos é o mesmo e o backup fica mais protegido.
- **Estado:** documentação preparada no PR; conferir a versão vigente antes de publicar no painel jurídico.

## Registro de alteração, 18/12/2026

### Contenção de acesso: exportação do cadastro e contas em situação terminal

- **Classificação:** `ajuste_informativo` (redução de quem acessa dado pessoal e novo registro de auditoria interno, sem dado, finalidade ou terceiro novo).
- **Motivo:** auditoria de 18/12/2026 (C1 e A2). A exportação do cadastro deixa de estar ao alcance de qualquer Irmão e passa a exigir a Administração, com registro de quem exportou. Contas de Irmão falecido ou desligado deixam de entrar no Portal.
- **Itens alterados:** inventário de dados (seção "Quem vê o quê"). Política de Privacidade e Termos de Uso: sem alteração de texto, pois não prometiam exportação aos Irmãos e a regra nova só restringe acesso.
- **Novo aceite:** não, por restringir acesso e não ampliar tratamento.

### Datas comemorativas com autorização campo por campo

- **Classificação:** `ajuste_informativo` (restringe a exibição de dado pessoal entre Irmãos, sem dado, finalidade ou terceiro novo).
- **Motivo:** auditoria de 18/12/2026 (A3). Aniversários e datas maçônicas de outro Irmão só aparecem com autorização e só com dia e mês; família de outro Irmão deixa de aparecer na lista.
- **Itens alterados:** inventário de dados (seção "Quem vê o quê"). Política de Privacidade e Termos de Uso: sem alteração de texto.
- **Novo aceite:** não.

### Troca de foto de perfil com conferência de vínculos

- **Classificação:** `ajuste_informativo` (restringe a exclusão de arquivo, sem dado, finalidade ou terceiro novo).
- **Motivo:** auditoria de 18/12/2026 (A5). A foto anterior só vai para a lixeira do Wix depois de conferida a pasta do próprio Irmão e a ausência de outro vínculo; foto de ex-Venerável, Acervo ou evento não é apagada.
- **Itens alterados:** inventário de dados (seção "Arquivos e fotos no Wix Media"). Política de Privacidade e Termos de Uso: sem alteração de texto.
- **Novo aceite:** não.

### Foto da cunhada no perfil, com visibilidade escolhida pelo Irmão

- **Classificação:** `ajuste_informativo` (foto de familiar já era prevista em Família e Legado; muda só o caminho de envio e passa a existir escolha explícita de visibilidade, com padrão Privado).
- **Motivo:** pedido de Luís em 18/12/2026 para incluir a foto da cunhada no cadastro do Irmão. A foto fica no registro de Família e Legado, sem cópia no cadastro, e só aparece aos Irmãos quando o próprio Irmão autoriza.
- **Itens alterados:** inventário de dados (seção de dados cadastrais, "Foto da cunhada"); Política de Privacidade, seção 17.1. Termos de Uso: sem alteração, pois o dever de ter autorização para dado de terceiro já consta do texto (responsabilidades do usuário).
- **Novo aceite:** não. Não há dado, finalidade ou terceiro novo, e a visibilidade padrão é a mais restrita.

### VL6 Business: negócios, vagas, currículos e indicados

- **Classificação:** `alteracao_relevante` (dado novo, inclusive de terceiros sem login, nova finalidade de aproximação profissional e arquivos de currículo).
- **Motivo:** pedido de Luís em 18/12/2026 ("Bota pra funcionar"), conforme a especificação consolidada v3 do VL6 Business. Área fechada aos Irmãos logados, sem fila de aprovação, sem avaliações, com regras de uso aceitas no primeiro cadastro.
- **Itens alterados:** inventário de dados (seção "VL6 Business"); Política de Privacidade (seção "VL6 Business"); Termos de Uso (seção 9, regras do VL6 Business).
- **Novo aceite:** recomendado. Há dado novo (currículos, indicados, locais de atendimento) e dado de terceiro. Enquanto o sistema de aceite não registrar a nova versão, o aceite das regras de uso no primeiro cadastro de atividade cobre a área para quem a usar.

### Selo do grau no perfil

- **Classificação:** `ajuste_informativo` (o grau filosófico já tinha exibição condicionada à ativação do Irmão, como diz a Política, seção do perfil maçônico; agora o perfil visto pelos Irmãos passa a aplicar essa mesma regra).
- **Motivo:** pedido de Luís em 19/12/2026: ícone do grau maior, ao lado do nome, com o nome do grau embaixo.
- **Itens alterados:** inventário de dados ("Selo do grau no perfil"). Política de Privacidade e Termos de Uso: sem alteração, o texto atual já prevê a ativação voluntária.
- **Novo aceite:** não.

## Registro de alteração, 19/12/2026

### Comemorações com aceite tácito, WhatsApp de familiar e mensagem do Chanceler

- **Classificação:** `alteracao_relevante` (amplia quem vê dado pessoal entre os Irmãos, inclui dado de terceiro na exibição e cria campo novo opcional de contato de familiar).
- **Motivo:** decisão de Luís em 19/12/2026, com o mock-up aprovado: card "Aniversários de Iniciação", faixa de parabéns do Irmão, tela "Fatos da semana", Roteiro do Chanceler e envio de parabéns pelo WhatsApp. A regra de autorização por bloco de 18/12 sai; vale o aceite tácito. Elevação e Exaltação saem das comemorações.
- **Itens alterados:** inventário de dados (datas comemorativas, WhatsApp de familiar, mensagem exclusiva); Política de Privacidade (seção 8.4); Termos de Uso (seção 2, parágrafo "Comemorações").
- **Ajuste no mesmo dia (informativo):** só Irmãos com situação Ativo e seus familiares entram nas comemorações; licenciado, suspenso, desligado e In Memoriam ficam fora. Restringe a exibição, não exige aceite próprio.
- **Novo aceite:** recomendado quando o sistema de aceite registrar versões, por ampliar a exibição. Até lá, o aceite tácito fica registrado nestes documentos, conforme a decisão institucional.

### Presença indispensável e link de confirmação pelo WhatsApp

- **Classificação:** `ajuste_informativo` (reduz onde a confirmação é pedida; a visibilidade da lista de presença entre Irmãos já constava do inventário, seção 3.6; nenhum dado novo é coletado e o Portal não compartilha dados com o WhatsApp).
- **Motivo:** pedido de Luís em 19/12/2026: tirar "Confirmar presença" e "Não poderei ir" dos eventos comuns, manter só nos de presença indispensável, e permitir confirmar por link enviado no grupo de WhatsApp, onde a Loja costuma mandar a lista.
- **Itens alterados:** inventário de dados (seção 3.6, "Presença indispensável e link de confirmação"); Política de Privacidade (parágrafo de confirmação de presença). Termos de Uso: sem alteração, a seção 3 já prevê a confirmação de presença.
- **Novo aceite:** não.

## Registro de alteração, 20/12/2026

### Ficha única do Irmão

- **Classificação:** `ajuste_informativo` (nenhum dado novo além da escolha de visibilidade da família, que só restringe; o Secretário passa a editar conteúdo do perfil que já editava no cadastro, sob a mesma finalidade e com registro na Auditoria; o grau filosófico exibido passa a seguir o registro da Secretaria já marcado como visível).
- **Motivo:** pedido e aprovação de Luís em 20/12/2026: unificar o cadastro do Irmão numa ficha só, com fonte única para WhatsApp, família, grau filosófico e campos antigos, e telas antigas levando às novas.
- **Itens alterados:** inventário de dados ("Ficha única do Irmão"); Política de Privacidade, seção 8.4 ("Quem vê a família no perfil"). Termos de Uso: sem alteração, o dever de autorização para dado de terceiro já consta.
- **Novo aceite:** não.

### Ajustes da ficha única e fim dos negócios antigos

- **Classificação:** `ajuste_informativo` (nenhum dado novo; a escolha da família passa a partir da escolha já feita, o que só preserva restrições; o Tesoureiro passa a ver em leitura a ficha cujos dados já via; os negócios antigos da Central deixam de ser exibidos e podem ser excluídos, o que reduz tratamento).
- **Motivo:** pedido e aprovação de Luís em 20/12/2026 ("Faça" para os dois ajustes; "Exclua negócios antigos" para os negócios da Central, sem cópia para o VL6 Business).
- **Itens alterados:** inventário de dados ("Ajustes da ficha única e fim dos negócios antigos"). Política de Privacidade e Termos de Uso: sem alteração, o VL6 Business já é a forma prevista de divulgar empresa do Irmão.

### Site único: Portal do Irmão dentro do site oficial

- **Classificação:** `ajuste_informativo` (nenhum dado novo; o cookie de sessão que já existia passa a valer para os dois endereços da Loja no mesmo domínio, e um cookie técnico sem dado pessoal marca essa passagem).
- **Motivo:** pedido e aprovação de Luís em 20/12/2026: o site é o mesmo com e sem login, o login abre em pop-up no próprio site e o Portal do Irmão fica no menu do site, sem pular para outro endereço.
- **Itens alterados:** inventário de dados (cookies de sessão); Política de Privacidade (parágrafo de cookies). Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Backup semanal completo e diário só com alterações

- **Classificação:** `ajuste_informativo` (nenhum dado novo nem novo destinatário; o backup passa a copiar menos: completo aos domingos, só alterações nos demais dias, e auditoria e notificações só com os últimos 7 dias, o que reduz a cópia de dado pessoal).
- **Motivo:** pedido de Luís em 20/12/2026 para o banco do Portal não passar da cota grátis do Firebase depois da abertura a todos os Irmãos em 19/12.
- **Itens alterados:** inventário de dados (backup); Política de Privacidade, seção 14 (backups). Termos de Uso: sem alteração. Os caches de Notícias, Palavra, Acervo e da página pública mudaram só na forma de guardar o que já era exibido, sem dado novo.
- **Novo aceite:** não.

### Métricas no CMS do Wix, com resumo mensal permanente

- **Classificação:** `ajuste_informativo` (a contagem de páginas já existia desde 19/12/2026 e não muda o que é coletado; muda o lugar de guarda, do Firestore para o CMS do Wix, que já é operador da Loja; o detalhe passa de 12 para 3 meses, e fica um resumo mensal permanente com o total de páginas e o último acesso de cada Irmão). A política passa a descrever esse registro de uso, que ainda não constava.
- **Motivo:** pedido e aprovação de Luís em 20/12/2026: tirar as Métricas do Firestore, sem custo e sem cookies, guardando para sempre só o consolidado de cada mês ("Só não preciso da fonte. Só o consolidado.").
- **Itens alterados:** inventário de dados (seção 3.8, "Métricas de uso"); Política de Privacidade, seção 8.7 (registro de uso), operadores (Wix CMS) e seção 15 (retenção). Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Biografia pública dos Ex-Veneráveis

- **Classificação:** `alteracao_relevante` (dado novo, nova divulgação pública por escolha do titular, bloco a bloco, e dado de terceiro enviado pela família sem conta).
- **Motivo:** pedido de Luís em 20/12/2026, com formulário respondido e mock-up aprovado ("Pode construir"): reconhecer os Ex-Veneráveis com uma biografia padronizada no site.
- **Itens alterados:** inventário de dados ("Biografia pública dos Ex-Veneráveis"); Política de Privacidade (seção "Biografia pública dos Ex-Veneráveis"); Termos de Uso (seção de mesmo nome).
- **Novo aceite:** não obrigatório, porque nada é publicado sem o Irmão ligar o bloco e publicar, e a família escreve por ato próprio. Recomenda-se aviso aos Irmãos quando o recurso for apresentado.

### Métricas, fase 1: medições corrigidas para o Painel

- **Classificação:** `ajuste_informativo` (nenhum dado pessoal novo; o Irmão logado no Site passa a ser contado como Irmão, com o mesmo vínculo à conta que já existia no Portal, e sai da conta do público; as telas da Gestão passam a ser contadas à parte; cliques de contato e marca de origem são contagens sem identificar ninguém).
- **Motivo:** aprovação de Luís em 20/12/2026 da prévia do Painel de Métricas, que começa corrigindo as medições (trabalho da Gestão contado como uso, Irmão contado como público, origem escondida e contatos sem medida).
- **Itens alterados:** inventário de dados (seção 3.8, "Métricas de uso"); Política de Privacidade, seção 8.7 (registro de uso). Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Painel de Métricas e relatórios

- **Classificação:** `ajuste_informativo` (nenhum dado pessoal novo nem terceiro novo; o Painel reúne o que a Administração já via em telas separadas; o Excel com nomes é uma cópia, para a Administração, do que a tela Acessos do Portal já mostrava; a página de entrada da visita é contagem sem identificar ninguém).
- **Motivo:** aprovação de Luís em 20/12/2026 da prévia do Painel de Métricas ("Aprovo"), com relatório mensal, PDF só com números para mostrar em sessão e Excel com os dados tratados.
- **Itens alterados:** inventário de dados (seção 3.8, "Métricas de uso"); Política de Privacidade, seção 8.7 (registro de uso e relatórios). Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Central de Notificações enxuta

- **Classificação:** `ajuste_informativo` (nenhum dado novo nem terceiro novo; as notificações lidas passam a ser apagadas mais cedo, 15 dias depois da leitura em vez de 30; menos notificações são criadas; a tela deixa de oferecer canais externos que nunca enviaram nada).
- **Motivo:** pedido e aprovação de Luís em 21/12/2026 ("Tudo como sugerido" e "Aprovo" na prévia): Central única, que marca tudo como lido ao abrir, só com o que pede atenção do Irmão.
- **Itens alterados:** inventário de dados (seção 3.6, `Notification`); Política de Privacidade, tabela de retenção (notificações internas). Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Publicações dos Irmãos

- **Classificação:** `alteracao_relevante` (dado novo: produções autorais do Irmão, com divulgação pública por escolha do titular e aprovação da Loja; nome de coautor de fora).
- **Motivo:** pedido de Luís em 21/12/2026, com as 15 escolhas "tudo como sugerido" e a prévia aprovada ("Pode construir"): espaço de publicações maçônicas e gerais, separando o que vai ao site do que fica no Portal.
- **Itens alterados:** inventário de dados ("Publicações dos Irmãos"); Política de Privacidade (seção "Publicações dos Irmãos"); Termos de Uso (seção de mesmo nome).
- **Novo aceite:** não obrigatório, porque nada é publicado sem o Irmão escrever e escolher quem vê, e o site depende de aprovação. Recomenda-se aviso aos Irmãos quando o recurso for apresentado.

### Perfil do Irmão interligado

- **Classificação:** `ajuste_informativo` (nenhum dado novo; o perfil volta a mostrar aos Irmãos o que já era mostrado no perfil antigo ou já estava autorizado: fotos do Acervo em que o Irmão está marcado, conforme a autorização de memória fotográfica dele, Constelação da Memória, Palavras que assinou, contribuições aprovadas, honrarias e títulos, que já estão na Galeria de Honra, paramaçônicas, comissões, formação, competências, serviços e instituições).
- **Motivo:** pedido de Luís em 21/12/2026 ("no Perfil do irmão o que tá vinculado não tá aparecendo, como fotos e etc").
- **Itens alterados:** nenhum texto jurídico.
- **Novo aceite:** não.

### Legado da família

- **Classificação:** `alteracao_relevante` (dado novo de terceiro: sexo do familiar; novo laço entre Irmãos, padrinho e afilhado; nova divulgação aos Irmãos logados da rede familiar, página Legado da Loja e busca de familiares na Comunidade).
- **Motivo:** pedido de Luís em 21/12/2026, com as 15 escolhas "tudo como sugerido", a regra dos laços ajustada ("Pode ajustar") e a prévia aprovada ("Pode construir").
- **Itens alterados:** inventário de dados ("Legado da família"); Política de Privacidade (seção "Legado da família"); Termos de Uso (seção de mesmo nome).
- **Novo aceite:** não obrigatório, porque nada aparece aos outros Irmãos sem o Irmão registrar e escolher mostrar a família, e nada vai ao site público. Recomenda-se aviso aos Irmãos quando o recurso for apresentado.

### Menu único e busca do topo

- **Classificação:** `ajuste_informativo` (nenhum dado novo, finalidade, terceiro ou prazo novo; a busca reúne o que cada pessoa já podia ver, com as mesmas permissões, e o Portal não guarda o termo digitado; sem login, só aparecem matérias públicas).
- **Motivo:** pedido de Luís em 28/12/2026: lupa de busca no menu e um só menu em todas as páginas.
- **Itens alterados:** nenhum texto jurídico.
- **Novo aceite:** não.

### Aniversários fora da Agenda

- **Classificação:** `ajuste_informativo` (nenhum dado novo, finalidade ou terceiro; a divulgação diminui, porque nomes e datas de Irmãos e familiares deixam de aparecer na Agenda e no calendário assinado).
- **Motivo:** pedido de Luís em 29/12/2026: eventos, reuniões e sessões vão para a Agenda; datas pessoais, não.
- **Itens alterados:** inventário de dados (Agenda). Política de Privacidade e Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Agenda da Loja em uma página só

- **Classificação:** `ajuste_informativo` (nenhum dado novo, finalidade, terceiro ou prazo; as permissões são as mesmas; muda a organização das telas: a Agenda da Loja mostra sessões, reuniões e eventos, e os compromissos particulares ficam em página própria, vista só pelo próprio Irmão).
- **Motivo:** pedido de Luís em 29/12/2026 e desenho aprovado no mesmo dia.
- **Itens alterados:** nenhum texto jurídico.
- **Novo aceite:** não.

### Perfil único do Irmão e página de cada familiar

- **Classificação:** `alteracao_relevante` (novos campos de ligação entre cadastros e de homônimos já conferidos; a Secretaria passa a poder registrar parente, foto e vínculo paramaçônico; os dados de familiares já visíveis aos Irmãos passam a ter página própria).
- **Motivo:** pedido de Luís em 30/12/2026: edição numa tela só, com canetinha, ligação entre tudo, cuidado com homônimos e foto nas pessoas.
- **Itens alterados:** inventário de dados ("Perfil único e página de cada familiar"); Política de Privacidade e Termos de Uso (seção "Legado da família").
- **Novo aceite:** não obrigatório, porque quem vê e para que se usa continuam iguais, e a escolha do Irmão de mostrar ou esconder a família vale também para a página nova. Recomenda-se aviso aos Irmãos quando o recurso for apresentado.

### Formações e certificados no perfil

- **Classificação:** `ajuste_informativo` (mais campos opcionais do currículo que o próprio Irmão declara: nota, atividades, licenças e certificados com validade, código e link).
- **Motivo:** pedido de Luís em 30/12/2026: formações no modelo do LinkedIn, com quantas o Irmão tiver.
- **Itens alterados:** inventário de dados ("Formações e certificados no modelo do LinkedIn"); Política de Privacidade (perfil voluntário). Termos de Uso: sem alteração.
- **Novo aceite:** não obrigatório, porque a finalidade e a autorização são as mesmas do bloco de trabalho e formação, e o preenchimento é opcional.

### Currículo do VL6 Business unido ao perfil

- **Classificação:** `alteracao_relevante` (os dados profissionais do perfil passam a poder aparecer no currículo do VL6 Business, por escolha do Irmão; o emprego do perfil passa a poder incluir o Irmão na página da empresa).
- **Motivo:** pedido de Luís em 30/12/2026: "Sempre unifique aquilo que for possível", com o botão "+" para criar a empresa no Business e a inclusão do Irmão na empresa que já existe.
- **Itens alterados:** inventário de dados ("Currículo do VL6 Business unido ao perfil"); Política de Privacidade (seção "VL6 Business"). Termos de Uso: sem alteração, porque as regras aceitas na primeira atividade são as mesmas.
- **Novo aceite:** não obrigatório, porque nada passa a aparecer sem que o Irmão marque a opção na tela, com o aviso de quem vê. Recomenda-se aviso aos Irmãos.

### Loja de iniciação e cadastro completo no perfil

- **Classificação:** `alteracao_relevante` (dado novo do Irmão que veio de outra Loja: Loja de iniciação, Oriente, Potência, data de ingresso e grau de chegada; os dados já guardados passam a aparecer todos no perfil para a Gestão e para o próprio Irmão; mais colunas no relatório de Irmãos; os dados da cunhada do Irmão viúvo passam a ser conservados, fora das comemorações).
- **Motivo:** pedido de Luís em 30/12/2026: registrar em qual Loja o Irmão iniciou e unificar o cadastro "sem suprimir informações". A conservação dos dados no caso do viúvo foi recomendada e confirmada por Luís na mesma data.
- **Itens alterados:** inventário de dados ("Loja de iniciação e cadastro completo"); Política de Privacidade (dados maçônicos e dados de familiares). Termos de Uso: sem alteração.
- **Novo aceite:** não obrigatório, porque a finalidade é a mesma da trajetória maçônica já descrita e nada vai ao site público. Recomenda-se aviso aos Irmãos.

### Perfil sem aprovação prévia e correção pela Administração

- **Classificação:** `ajuste_informativo` (a permissão da Administração sobre o VL6 Business já existia e já estava descrita; ganha tela própria e aviso ao Irmão).
- **Motivo:** pedido de Luís em 30/12/2026: nada do perfil depende de aprovação, e a Administração pode modificar o que parecer suspeito.
- **Itens alterados:** inventário de dados ("Correção do VL6 Business pela Administração"); Política de Privacidade e Termos de Uso (seção "VL6 Business").
- **Novo aceite:** não obrigatório, porque não há dado novo, finalidade nova nem mais gente vendo os dados.

### Lista única de Irmãos na Comunidade

- **Classificação:** `ajuste_informativo` (muda o lugar da lista, sem dado, finalidade ou compartilhamento novo; o acesso ficou mais restrito).
- **Motivo:** pedido de Luís em 31/12/2026: acabar com a tela antiga do cadastro.
- **Itens alterados:** inventário de dados ("Lista única de Irmãos na Comunidade"). Política de Privacidade e Termos de Uso: sem alteração.
- **Novo aceite:** não.

### Uma só aparência em todo o Portal

- **Classificação:** `ajuste_informativo` (sai a escolha de tema claro ou escuro e o cookie funcional `theme`; o Portal guarda menos dado no aparelho).
- **Motivo:** pedido de Luís em 31/12/2026: "Quero apenas um padrão". As telas novas já não seguiam a escolha de tema.
- **Itens alterados:** inventário de dados (preferências locais); Política de Privacidade (tabela de finalidades, seções 12 e 13). Termos de Uso: sem alteração.
- **Novo aceite:** não, porque nenhum dado, finalidade ou compartilhamento foi acrescentado.

### Porta única de publicação

- **Classificação:** `ajuste_informativo` (rascunho e agendamento do acontecimento; a ida da notícia ao site público deixa de ser automática e passa a ser escolha de quem publica; fotos do Acervo do mesmo acontecimento podem ilustrar a notícia).
- **Motivo:** desenho aprovado por Luís em 31/12/2026, para que tudo de uma sessão ou evento se publique em um lugar só.
- **Itens alterados:** inventário de dados ("Porta única de publicação"); Política de Privacidade (Acervo Histórico e publicação no site público). Termos de Uso: sem alteração.
- **Novo aceite:** não, porque a finalidade, o terceiro e quem acessa são os mesmos, e a publicação no site ficou mais restrita.

### Fotos nas Comissões e união de Gestões com Ex-Veneráveis no site público

- **Classificação:** `alteracao_relevante` (a foto de perfil dos Irmãos das Comissões passa a aparecer no site público, junto do nome, que já aparecia; a biografia do Ex-Venerável deixa de ser pop-up e passa a ser página, com a Gestão dele).
- **Motivo:** desenho aprovado por Luís em 31/12/2026, com o pedido de usar nas páginas abertas a foto do perfil de cada Irmão.
- **Complemento no mesmo dia:** a Gestão pode colocar fotos em lote nos perfis de quem está sem foto, a partir de retratos que a Loja já tinha (artes de aniversário), sempre com conferência do nome antes de gravar.
- **Itens alterados:** inventário de dados ("Foto do perfil nas Gestões e Comissões do site público" e "Biografia pública dos Ex-Veneráveis"); Política de Privacidade (seções "Gestões e Comissões no site público" e "Biografia pública dos Ex-Veneráveis"). Termos de Uso: sem alteração, porque já tratam da biografia sem dizer em que tela ela abre.
- **Novo aceite:** recomendado, porque a foto passa a ser vista por quem não é da Loja. No mínimo, aviso aos Irmãos das Comissões, com o caminho para trocar ou retirar a foto.

### Ficha do Ex-Venerável em pop-up e convite a contribuir só no Portal

- **Classificação:** `ajuste_informativo` (a ficha volta a abrir também em pop-up, no mesmo endereço da página; reúne as Gestões em que o Irmão foi Vigilante, que já eram públicas; o convite a contribuir deixa de aparecer ao visitante).
- **Motivo:** modelo escolhido por Luís em 31/12/2026, com o pedido de deixar o link de contribuição apenas no Portal fechado.
- **Itens alterados:** inventário de dados e Política de Privacidade ("Biografia pública dos Ex-Veneráveis"). Termos de Uso: sem alteração.
- **Novo aceite:** não, porque nenhum dado, finalidade ou compartilhamento foi acrescentado.

### Biografia autorizada do Venerável no site público (01/01/2027)

- **Classificação:** `alteracao_relevante` (o Mestre Instalado pode abrir ao público mais partes do perfil: Loja de iniciação, anos de Companheiro e Mestre, graus filosóficos, formações, empregos, Lattes, publicações e instituições; a trajetória do Irmão falecido passa a ficar aberta sem depender de biografia escrita; o Venerável em exercício ganha página).
- **Motivo:** desenho aprovado por Luís em 31/12/2026, com a regra de que o Irmão vivo autoriza a publicação e o Irmão falecido tem a trajetória disponível ao público.
- **Itens alterados:** inventário de dados, Política de Privacidade e Termos de Uso (seções "Biografia pública dos Ex-Veneráveis").
- **Novo aceite:** recomendado. Quem autoriza a própria biografia decide no momento de publicar, mas a abertura da trajetória dos falecidos e a autorização escrita nos Termos mudam o que o documento dizia. No mínimo, aviso aos Irmãos e às famílias, com o caminho para corrigir ou retirar.

### Cópia de segurança completa (01/01/2027)

- **Classificação:** `ajuste_informativo` (a Política já dizia que há cópia dos dados do Portal; a cópia passa a cumprir isso por inteiro e o texto diz o que fica fora).
- **Motivo:** aprovação de Luís em 01/01/2027. A cópia levava 26 coleções e deixava de fora família, perfil profissional, honrarias, Acervo, empréstimos, Conhecimento, VL6 Business, biografias e aceites dos Termos.
- **Itens alterados:** inventário de dados (auditoria, logs e backup; Wix Media; "Cópia de segurança completa"); Política de Privacidade, seção 14. Termos de Uso: sem alteração.
- **Novo aceite:** não, porque não há dado, finalidade, terceiro ou prazo novo.

Os dez módulos do menu do Irmão e da Gestão, da mesma data, não mudam nenhum documento: só a organização das telas mudou, e cada tela conserva a própria permissão.

### Saída do nome Central VL6 e junção das telas da Gestão (01/01/2027)

- **Classificação:** `correcao` (PATCH: só redação).
- **Motivo:** aprovação de Luís em 01/01/2027 e sua observação de que a Central VL6 não devia mais existir. O perfil voluntário do Irmão aparece na Comunidade, e os documentos passam a dizer isso.
- **Itens alterados:** inventário de dados, Política de Privacidade e Termos de Uso, somente onde o nome "Central VL6" aparecia. Nenhum dado, finalidade, terceiro, prazo ou permissão mudou: a suspensão do perfil continua restrita a quem tem `memberCentral:manage`, e a lixeira única mostra a cada pessoa só os tipos que a permissão dela já alcançava.
- **Novo aceite:** não.

### Página das entidades paramaçônicas no site (01/01/2027)

- **Classificação:** `mudanca_operacional` (PATCH: sem mudança no texto da Política e dos Termos).
- **Motivo:** aprovação de Luís em 01/01/2027. A página de cada entidade no site passa a sair da ficha da Gestão, com brasão e próximos eventos públicos.
- **Itens alterados:** inventário de dados (seção 3.5 e "Página das entidades paramaçônicas no site"). Política de Privacidade e Termos de Uso: sem alteração, porque nenhum dado de integrante vai ao site e a permissão de edição é a que já existia.
- **Novo aceite:** não.

### Conferência dos dados repetidos (01/01/2027)

- **Classificação:** `mudanca_operacional` (PATCH: sem mudança no texto da Política e dos Termos).
- **Motivo:** aprovação de Luís em 01/01/2027. A tela `/admin/configuracoes/conferencia` compara dados que o Portal já guarda em dois lugares e, com a confirmação da Administração, liga a cunhada da Fraternidade ao Irmão.
- **Itens alterados:** inventário de dados. Política de Privacidade e Termos de Uso: sem alteração, porque não há dado, finalidade, terceiro ou prazo novo, e só quem administra a Loja (`tenant:manage`) abre a tela.
- **Novo aceite:** não.

### União de contatos e redes em um só registro (01/01/2027)

- **Classificação:** `correcao` (PATCH: clareza).
- **Motivo:** aprovação de Luís em 01/01/2027. Contatos, redes e apresentação do Irmão passam a valer de um só registro.
- **Itens alterados:** inventário de dados; Política de Privacidade, "Gestões e Comissões no site público", que passa a citar o Instagram do Venerável, já mostrado junto da Palavra dele, e como escondê-lo. Termos de Uso: sem alteração.
- **Novo aceite:** não, porque não há dado, finalidade, terceiro ou prazo novo, e ninguém passa a aparecer no site por causa da união.

### União do grau filosófico e da empresa em um só registro (02/01/2027)

- **Classificação:** `correcao` (PATCH: sem mudança no texto da Política e dos Termos).
- **Motivo:** aprovação de Luís em 01/01/2027. O grau passa a valer pelas jornadas filosóficas, e a empresa, por Onde trabalhou, no perfil.
- **Itens alterados:** inventário de dados. Política de Privacidade e Termos de Uso: sem alteração, porque as seções 8.2 e 8.3 já descrevem os dois dados, a ativação voluntária do grau e o preenchimento opcional da empresa.
- **Novo aceite:** não, porque não há dado, finalidade, terceiro ou prazo novo, e as escolhas de privacidade de cada Irmão não mudam.

### Cunhada e filhos em um só registro (02/01/2027)

- **Classificação:** `correcao` (PATCH: sem mudança no texto da Política e dos Termos).
- **Motivo:** aprovação de Luís em 01/01/2027. Nome e aniversário da cunhada e dos filhos passam a andar juntos no cadastro, em Família e Legado e na Fraternidade. A tela de conferência saiu, a pedido dele.
- **Itens alterados:** inventário de dados. Política de Privacidade e Termos de Uso: sem alteração, porque a seção 8.4 já descreve esses dados, quem os informa e quem os vê.
- **Novo aceite:** não, porque não há dado, finalidade, terceiro ou prazo novo.
