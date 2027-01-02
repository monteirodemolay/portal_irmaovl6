# Inventário de Dados Pessoais e Auditoria LGPD — Portal do Irmão VL6

> **Status:** rascunho técnico, gerado por auditoria direta do código-fonte (não é peça jurídica).
> **Versão:** 2.3.1 · **Auditoria inicial:** 22/09/2026 · **Revisão:** 30/09/2026 · **Revisão:** 03/10/2026 (ficha da carta, registro de cerimônia, rastreamento das partes e lista de presença/exportação de elegíveis da Cripta) · **Revisão:** 06/10/2026 (revisão assistida de pessoas no Acervo, com detecção local e efêmera de rostos, sem biometria persistida) · **Autor:** Auditoria automatizada do repositório + consolidação.
> **Objetivo:** servir de base factual para a Política de Privacidade, os Termos de Uso e o sistema de versionamento vivo descritos em `docs/legal/` (a construir). Nada aqui deve ser copiado para uma peça jurídica sem revisão de um advogado especialista em Direito Digital/LGPD — este documento aponta _o que o sistema faz_, não _o que ele deveria dizer juridicamente_.
>
> Este inventário **não substitui revisão jurídica**. Vários pontos abaixo (bases legais, prazos de retenção, tratamento de dados de menores e de terceiros) exigem validação formal antes de virarem texto contratual.

---

## 1. Sumário executivo

O Portal do Irmão VL6 é uma aplicação Next.js (monorepo `apps/web` + `packages/domain,infra,shared,ui`), multi-tenant (cada Loja é um `tenantId`), com:

- **Autenticação:** Firebase Authentication (e-mail/senha + MFA TOTP opcional), sessão via cookie `HttpOnly` de 5 dias.
- **Persistência:** Firestore (multi-tenant, ~40 coleções mapeadas), sem Cloud Functions reais (plano Firebase Spark) — toda automação roda em rotas de cron do Next.js (Vercel Cron) e Server Actions com Admin SDK.
- **Armazenamento de arquivos:** desde 16/12/2026, os envios novos vão para o Wix Media Manager do site da Loja (ver seção "Arquivos e fotos no Wix Media"); os arquivos anteriores continuam no Vercel Blob (não há mais Firebase Storage). Nos dois, o arquivo comum tem URL pública não adivinhável; o controle de acesso é feito por rotas proxy autenticadas no Next.js, não por regra declarativa.
- **RBAC:** permissões `recurso:ação` centralizadas, checadas em 3 camadas (UI, Server Action/caso de uso, Firestore Rules).
- **Auditoria:** log append-only (`auditLogs`) cobrindo ~25+ coleções, mais um log específico de consentimento de publicação (`publicationConsents`).

Achados que mais importam para a Política de Privacidade e os Termos de Uso:

1. O Portal trata **dado potencialmente sensível por afiliação/convicção filosófica** (grau maçônico, trajetória, Grau Filosófico) — já reconhecido como sensível no próprio desenho do código em um módulo (`philosophicalJourney.visivel`, opt-in), mas não de forma consistente em outros (dados maçônicos gerais em `Member`).
2. O Portal trata **dados de terceiros não-usuários** (cônjuge, filhos, familiares no módulo Família e Legado) e **dados de menores de idade** (filhos do Irmão, integrantes de entidades paramaçônicas como DeMolay/Abelhinhas, `FamilyPerson.menorDeIdade`) — com proteção desigual: um módulo já bloqueia publicação de menores por regra, outros não têm o mesmo controle.
3. **Nome e aniversário de cônjuge/filhos aparecem para todo Irmão autenticado no Diretório**, independentemente das preferências de publicação do titular — decisão de produto explícita no código, mas ponto de atenção jurídica (terceiros sem mecanismo de consentimento próprio).
4. **Auditoria e backups retêm dados pessoais indefinidamente**, inclusive após exclusão lógica do dado original — não há expurgo automático de `auditLogs` nem do backup diário completo (Vercel Blob).
5. **Arquivos armazenados no Vercel Blob são publicamente acessíveis por URL** (proteção apenas por não-adivinhação); documentos sensíveis passam por proxy autenticado, mas fotos de perfil/capas usam URL direta.
6. Existe uma **API pública `/api/v1/members`** autenticada por API Key que expõe nome, e-mail, cidade e dados maçônicos de Irmãos a sistemas externos — é um canal de compartilhamento com terceiros a mapear formalmente.
7. **Exclusão de conta não apaga o cadastro institucional (`Member`)** — o titular pode apagar sua conta de acesso, mas o registro maçônico permanece (decisão de produto documentada no próprio código como pendente de validação jurídica).
8. Não foi encontrada nenhuma rotina de atendimento a direitos do titular (exportação/eliminação completa mediante solicitação) além da autoexclusão de conta — a Central de Solicitações prevista na área "Termos e Privacidade" precisará ser majoritariamente **operacional/manual** hoje, não automatizada.
9. A revisão de fotografias do Acervo passou a poder usar **detecção local e efêmera da posição de rostos**, quando o navegador suporta a API nativa. O processamento ocorre no dispositivo do administrador, sem serviço externo, sem geração/persistência de embedding ou template biométrico e sem decisão automática de identidade; a vinculação a `Member.id` continua dependendo de confirmação humana.

---

## 2. Arquitetura de dados (visão geral)

| Camada                             | Tecnologia                                                                                                            | Observação                                                                                                                                                                              |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autenticação                       | Firebase Authentication                                                                                               | E-mail/senha + MFA TOTP opcional (self-service); sem OAuth social                                                                                                                       |
| Sessão                             | Cookie `__vl6_session` (HttpOnly, Secure em prod, SameSite=Lax, 5 dias; vale para www e portal do domínio vl6.com.br) | Gerado a partir do ID Token via `createSessionCookie` (Admin SDK)                                                                                                                       |
| Banco de dados                     | Firestore (multi-tenant, coleções flat filtradas por `tenantId`)                                                      | ~40 coleções: identidade, cadastro, governança, biblioteca, agenda, conteúdo, galeria, acervo, auditoria, notificação, integrações, CMS público, perfil na Comunidade, Família e Legado |
| Automação/agendamento              | Rotas `apps/web/src/app/api/cron/*` (Vercel Cron)                                                                     | **Não há Cloud Functions em produção** (plano Firebase Spark); substituem triggers                                                                                                      |
| Arquivos/mídia                     | Wix Media Manager (envios novos) e Vercel Blob (`access: public`, arquivos anteriores a 16/12/2026)                   | Sem `storage.rules`; controle de acesso via proxy autenticado no Next.js                                                                                                                |
| Armazenamento temporário da Cripta | Wix Media Manager                                                                                                     | Rascunhos/cartas/anexos durante a janela operacional; cartas novas chegam cifradas pelo navegador e seguem fluxo próprio de retirada/guarda física                                      |
| RBAC                               | `packages/shared/src/enums/rbac.ts`                                                                                   | Permissões `recurso:ação`; Custom Claims no Firebase Auth (`tenantId`,`roleId`,`permissions`)                                                                                           |
| Auditoria                          | Coleção `auditLogs` (append-only)                                                                                     | Snapshot completo antes/depois em ~25 coleções via `withAudit` (Proxy)                                                                                                                  |
| Consentimento                      | Coleção `publicationConsents` (append-only)                                                                           | Registro formal de aceite/revogação de publicação no Diretório/Central                                                                                                                  |
| Backup                             | `apps/web/src/app/api/cron/daily-backup/route.ts`                                                                     | Cópia completa das coleções do Portal aos domingos e só alterações nos demais dias, para o Wix Media (privado) ou o Vercel Blob, sem expurgo                                            |
| Observabilidade                    | Logger estruturado interno + Sentry (condicional a DSN)                                                               | Sem analytics/telemetria de produto (nenhum GA/Firebase Analytics/PostHog)                                                                                                              |

---

## 3. Inventário de dados pessoais por módulo

### 3.1 Identidade e acesso (`users`, Firebase Auth)

| Dado                                              | Origem/coleta                      | Armazenamento                                                     | Quem vê / edita / exclui                                                                             | Retenção                    | Finalidade                        |
| ------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------- |
| E-mail                                            | Login, convite, autorreivindicação | Firebase Auth + `users.email`                                     | Próprio usuário (leitura); Admin (`user:manage`) edita/reseta; exclusão só via "excluir minha conta" | Indefinida (soft delete)    | Identificação/login               |
| Senha                                             | Login, cadastro, troca             | Só Firebase Auth (nunca no Firestore/logs)                        | Ninguém no backend da aplicação                                                                      | Até troca/exclusão          | Autenticação                      |
| Cookie/token de sessão                            | Login                              | Cookie `HttpOnly` no navegador + claims no Firebase Auth          | Só o navegador do usuário; Admin SDK pode revogar                                                    | 5 dias / até logout         | Sessão autenticada                |
| `ultimoLogin`                                     | A cada login                       | `users.ultimoLogin` (Firestore)                                   | Próprio usuário + quem tem `user:read`                                                               | Indefinida                  | Auditoria de atividade/segurança  |
| Custom Claims (`tenantId`,`roleId`,`permissions`) | Criação/alteração de conta         | Firebase Auth                                                     | Sistema (Rules, middleware)                                                                          | Enquanto a conta existir    | Autorização (RBAC)                |
| Senha temporária (convite/reset admin)            | Ação do Admin                      | Exibida uma única vez em tela; não persistida                     | O Admin, na hora; repasse manual fora do sistema (risco de processo)                                 | Não retida                  | Onboarding/reset                  |
| MFA (TOTP)                                        | Autoatendimento do Irmão           | Firebase Auth                                                     | Só o próprio usuário gerencia                                                                        | Enquanto ativo              | Segurança adicional (opcional)    |
| Chaves de API (`apiKeys`)                         | Admin, painel de integrações       | Só `keyHash` (SHA-256) + `keyPrefix`, nunca a chave em texto puro | `tenant:manage`                                                                                      | Até revogação (soft delete) | Integrações externas autenticadas |

### 3.2 Diretório dos Irmãos / Perfil (`members`)

Entidade central do sistema. Campos:

- **Identificação:** nome completo, foto, e-mail (opcional), telefone/WhatsApp, endereço completo, data de nascimento.
- **Trajetória maçônica:** datas de iniciação/elevação/exaltação, Loja de iniciação de quem veio de outra Loja (30/12/2026), CIM, grau, cargo atual, situação (ativo/licenciado/desligado/falecido), data de falecimento, mensagem de homenagem (In Memoriam), Loja, potência.
- **Profissional:** profissão, empresa.
- **Estado civil e cônjuge:** estado civil, nome do cônjuge, data de nascimento/casamento do cônjuge — **dado de terceiro sem conta no Portal**.
- **Filhos:** nome + dia/mês de nascimento (sem ano), só para lembrete — **dado de menor de idade**.
- Biografia, redes sociais, observações internas da Secretaria, `autorizaDivulgacaoExterna` (opt-in para divulgação externa).
- **CPF/RG não foram localizados como campo estruturado** — confirmar com a equipe se são coletados fora do modelo de domínio (ex.: anexos avulsos).

Histórico complementar, sempre imutável/append-only: `MemberSituationRecord` (linha do tempo de situação cadastral, com anexos de documentos) e `MemberPositionHistory` (cargos ocupados).

**Datas comemorativas (18/12/2026):** a lista de aniversários e datas maçônicas (boas-vindas, Agenda e feed de calendário) mostra de outro Irmão só dia e mês, o aniversário somente com o bloco Informações pessoais autorizado e as datas maçônicas somente com Informações maçônicas; cônjuge e filhos de outro Irmão não aparecem. O feed de calendário segue a trava do Portal e a situação do Irmão.

**Datas comemorativas com aceite tácito (19/12/2026, substitui a regra de 18/12):** por decisão de Luís, dentro do Portal e só para quem está logado, todo Irmão vê os aniversários dos outros Irmãos (com a idade quando o cadastro tem o ano), os aniversários de Iniciação (com os anos de Iniciação) e os aniversários de cônjuge e filhos, sempre com o Irmão ligado. O fundamento é o aceite tácito registrado nos Termos de Uso (seção 2) e na Política de Privacidade (seção 8.4): o Irmão já autoriza esse convívio ao ingressar na Loja. Elevação e Exaltação deixam de aparecer nas comemorações (continuam no cadastro e no perfil). Só entram Irmãos com situação Ativo (regulares) e os familiares deles; Irmão licenciado, suspenso, desligado ou In Memoriam não aparece, nem seus familiares (ajuste de 19/12/2026). Lugares: Início (faixa de parabéns, "Datas da semana", "Aniversários de Iniciação"), tela "Fatos da semana", Agenda e feed de calendário.

**WhatsApp de familiar (19/12/2026):** campo novo e opcional `conjugeWhatsapp` e `filhos[].whatsapp` no cadastro do Irmão. Preenchido pelo próprio Irmão em Editar perfil, ou pelo Chanceler, Venerável Mestre, Secretário ou Administrador ao enviar os parabéns (com a caixa "Salvar este número" marcada). Finalidade única: a Loja enviar a mensagem de aniversário pelo WhatsApp. Não aparece para os outros Irmãos.

**Mensagem exclusiva do dia (19/12/2026):** coleção `celebracaoMensagensV1` (só servidor) guarda o texto que o Chanceler, Venerável Mestre, Secretário ou Administrador escreve para o aniversário de um Irmão ou familiar, com assinatura, autor e data. Só o aniversariante (Irmão) e esses cargos leem. O envio pelo WhatsApp abre o aplicativo no aparelho de quem envia; o Portal não envia mensagens sozinho nem compartilha dados com o WhatsApp.

**Selo do grau no perfil (19/12/2026):** o perfil mostra o ícone do grau ao lado do nome. O grau simbólico (Aprendiz, Companheiro, Mestre) é o registro da Loja, lançado pela Gestão. O grau filosófico (4º ao 33º do REAA) é informado pelo próprio Irmão, só se ele for Mestre, e aparece para os outros Irmãos somente quando ele marca "Mostrar no meu perfil" (`PublicMemberProfileDTO.grauFilosofico` fica nulo sem essa autorização).

**Ficha única do Irmão (20/12/2026):** o cadastro passa a ter uma só ficha, em dez seções, igual para o Irmão (Editar perfil do Portal), o Secretário e a Administração (lista, link direto e "Abrir a ficha"). Mudanças de tratamento: (1) o Secretário passa a editar também apresentação, currículo, redes sociais e consentimentos (perfil `secretario` ganhou `memberCentral:manage`), o que antes só a Administração fazia; (2) o Irmão ganha uma escolha única, `Member.familiaVisivelIrmaos`, que decide se a cunhada (com foto) e os filhos aparecem no perfil visto pelos outros Irmãos; sem escolha registrada vale "mostrar", como antes, e com "não mostrar" o perfil omite cônjuge, filhos e Família e Legado para os outros Irmãos (o próprio Irmão e a Administração continuam vendo; as comemorações seguem a regra de 19/12/2026); (3) o bloco "Dados do cadastro" no perfil é visto por Venerável, Secretário, Tesoureiro e Administração (`member:update` ou `member:export`); (4) o grau filosófico do perfil passa a ser o maior grau das Jornadas filosóficas lançadas pela Secretaria e marcadas como visíveis, e o declarado pelo Irmão vale só sem lançamento; (5) o WhatsApp fica só no cadastro (`Member.whatsapp`), e o antigo das redes sociais (`MemberCentralProfile.externalLinks.whatsapp`) é usado só como reserva enquanto o cadastro estiver vazio; biografia e redes antigas do cadastro (`biografia`, `redesSociais`) ficam guardadas sem campo, como reserva da Apresentação e das Redes. Nenhum dado novo é coletado além da escolha de visibilidade, e nada é apagado. As telas antigas (Meu Espaço, perfil e diretório em `/irmaos`, Configurações) levam às telas do Portal novo; senha, verificação em duas etapas, avisos, Google Agenda, termos, exclusão da conta e aparência ficam na Conta.

**Ajustes da ficha única e fim dos negócios antigos (20/12/2026):** (1) a escolha `familiaVisivelIrmaos`, quando ainda não registrada, parte da escolha que o Irmão já tinha feito para a cunhada em Família e Legado, de modo que salvar a ficha não expõe quem a escondia; (2) o Tesoureiro (`member:export`, sem `member:update`) abre a ficha só para leitura, com os dados que já via no bloco "Dados do cadastro" e no Relatório; (3) a lista antiga de negócios do perfil da Central (`MemberCentralProfile.negocios`) foi descontinuada a pedido de Luís: deixa de aparecer em qualquer tela, e as empresas, serviços e vagas dos Irmãos ficam só no VL6 Business (`businessActivities`, `businessPages`). A exclusão desses registros é feita na tela "Negócios antigos" da Gestão (Administração e Secretário), com confirmação digitada; o valor anterior de cada perfil fica na Auditoria.

**Foto da cunhada (18/12/2026):** na seção Família do Editar perfil, o Irmão pode enviar a foto da cunhada (cônjuge ou companheira). A foto fica só no registro dela em Família e Legado (`FamilyPerson.fotoUrl`, pasta restrita de familiares no Wix Media); nome e nascimento continuam no cadastro do Irmão e são espelhados nesse registro, sem segundo cadastro. Nada é criado sem foto escolhida. Quem vê é escolha do Irmão na própria seção ("Mostrar a cunhada, com foto, aos Irmãos"): desmarcado, que é o padrão, o vínculo fica Privado (só o Irmão e a Administração); marcado, fica Irmãos autenticados e aparece no perfil visto pelos Irmãos. Dado de terceiro informado pelo Irmão, que declara ter a autorização dela.

**Exportação (18/12/2026):** o relatório e a planilha do cadastro (xlsx, csv, pdf, docx) exigem `member:manage` (Administração); o papel `membro` não exporta. Cada exportação gera registro de auditoria com quem exportou, formato, filtros, colunas e quantidade, sem gravar os dados exportados. Conta de Irmão em situação terminal (falecido, desligado) é bloqueada, com sessões revogadas, sem apagar cadastro nem homenagem.

**Quem vê o quê:** qualquer usuário com papel `membro` tem `member:read` e enxerga o cadastro **completo** de todos os demais Irmãos (endereço, telefone, nascimento, estado civil, dados do cônjuge, biografia, observações) — é o desenho intencional de "diretório interno", mas representa alta exposição interna de dado sensível e deve ser tratado como tal na política. O **perfil público filtrado** (`PublicMemberProfileDTO`) só mostra contato/endereço/bloco profissional se o próprio Irmão ativar o bloco correspondente (opt-in) — **exceto** nome e aniversário de cônjuge/filhos, que aparecem sempre, sem gate de opt-in.

Edição: Admin (`member:update`) ou o próprio Irmão via autoatendimento (perfil na Comunidade, campos limitados por schema próprio). Exclusão: nunca — não há hard delete de `members`.

### 3.3 Perfil voluntário na Comunidade e Negócios (`memberCentralProfiles`)

Complemento **100% opcional e opt-in por design** ("nasce vazio", "cadastrar nunca implica publicar"): apresentação, interesses, área de atuação, formação, negócios (nome da empresa, segmento, **CNPJ**, contatos comerciais, logo), afiliações, lojas visitadas.

- Moderação: negócios passam por fluxo `draft → pending_review → published/suspended`, só o Admin publica/suspende.
- **Achado de atenção:** o CNPJ informado é usado para cruzar e revelar colegas de empresa entre Irmãos (`FindColleaguesByCnpjUseCase`) **mesmo que o negócio não esteja `divulgar`/`published`** — um dado que o Irmão não pretendia tornar público é usado para inferir e expor vínculo profissional a outros Irmãos. Vale revisar a finalidade declarada vs. o uso efetivo.
- Controle de visibilidade granular por bloco (`PublicationSettings`), com separação técnica entre campos que o titular controla e campos que só o Admin altera (ex.: suspensão).
- **`publicationConsents`** é o registro formal de consentimento (grant/revoke) para publicação — append-only, é a peça mais próxima de "prova de consentimento LGPD" que o sistema já produz.

### 3.4 Constelação VL6

Camada de visualização/navegação sobre dados já existentes (Acervo, Membership, Agenda) — não duplica dado pessoal, mas expõe a **rede de relações entre Irmãos**. Ponto de atenção: quadros com `visibility: 'shared'` podem ser abertos por link sem exigir autenticação do visitante como dono — recomenda-se confirmar se isso permite acesso não autenticado à rede de relacionamentos.

### 3.5 Comunidades Paramaçônicas (`paramasonicEntity`, `paramasonicEntityMember`)

- Cadastro da entidade em si (DeMolay, Filhas de Jó, Fraternidade Feminina etc.) não é dado pessoal. Desde 01/01/2027 a ficha guarda também a página da entidade no site público (nome, chamada, texto, Instagram institucional e brasão), ver "Página das entidades paramaçônicas no site".
- Integrantes (`ParamasonicEntityMember`): nome, contato (quando não é um Irmão já cadastrado), cargo, categoria, situação — **frequentemente menores de idade** (jovens de 12–21 anos), sem campo formal de data de nascimento/controle de consentimento parental visível no modelo.
- `conjugeDeMemberId` vincula uma integrante (tipicamente esposa) a um Irmão — **nunca removido**, mesmo após separação/divórcio (só marcado inativo) — retenção indefinida de dado de relacionamento de terceiro.
- Diretório reduzido para convidados paramaçônicos já aplica minimização de dados por design (exclui grau, situação, datas maçônicas, contatos, endereço, honrarias).

### 3.6 Agenda, Eventos, Sessões e Notificações

- `Event`/`EventAttendance`: dados de frequência/presença em sessões e eventos. Qualquer usuário com `event:read` (todo `membro`) pode ver a lista de presença de outros Irmãos — inclusive, potencialmente, em sessões de grau reservado (não confirmado filtro adicional por grau).
- **Presença indispensável e link de confirmação (19/12/2026):** o Irmão só confirma presença nos eventos marcados como "Presença indispensável" (antes, "Pedir vou / não vou"). Cada um desses eventos tem a página `/presenca/<evento>`, com login, onde o Irmão responde e vê os nomes de quem confirmou (mesma visibilidade de `event:read` já descrita acima). Na Gestão, quem vê o evento copia o convite com o link e a lista numerada de confirmados para colar no grupo de WhatsApp da Loja; a cópia é manual, feita no aparelho de quem copia, e o Portal não envia nada ao WhatsApp nem compartilha dados com ele. Nenhum dado novo é coletado.
- Agenda pessoal (`PersonalEvent/Task/Note`) é estritamente privada por dono, nunca visível a Admin/outros Irmãos — inclusive apagada no fluxo de exclusão de conta.
- `Notification`: só canal interno (Central de Notificações do Portal). A escolha de e-mail, WhatsApp, Telegram e push saiu da tela em 21/12/2026, porque esses canais nunca enviaram nada; a preferência antiga gravada não é usada para enviar. **Retenção automática codificada**: a notificação lida sai da Central 15 dias depois da leitura (a que exige ciência, só depois do "Estou ciente"); a não lida, em 30 dias ou no prazo do Aviso; é arquivada ao expirar e **excluída fisicamente** 7 dias depois (`PurgeExpiredNotificationsUseCase`). Abrir a Central marca as não lidas como lidas. Em 21/12/2026 foram apagadas uma única vez as notificações antigas dos tipos que deixaram de existir (evento novo, "é hoje" antigo, Novidade no Acervo, notícia importada sem problema, mudanças de empréstimo sem ação).
- Aniversário não vira mais Evento (29/12/2026). O cron `birthday-reminder`, que gravava eventos com o **nome do Irmão aniversariante no título**, foi removido, e os aniversários saíram da Agenda e do calendário assinado (link `.ics`), inclusive os de familiares. Os registros antigos do tipo `aniversario` continuam no banco, fora de todas as listas. As comemorações aparecem no Início e nos Fatos da semana, com as regras de 19/12/2026.

### 3.6-A Comentários em Notícias institucionais (`newsComment`)

Qualquer Irmão autenticado (`news:read`) pode comentar uma notícia publicada — texto livre + `autorId`. O comentário nasce `moderado: false` e só fica visível aos demais Irmãos depois que um Administrador com `news:manage` aprova; reprovar é soft delete (nunca aparece). **O nome completo do autor é exibido junto do comentário aprovado**, tanto na página pública da notícia (para todo Irmão autenticado) quanto no painel de moderação do Administrador. Assim que o comentário é criado, todo usuário com `news:manage` recebe uma notificação interna automática contendo o nome do autor e um trecho do texto (até 140 caracteres), para acelerar a moderação — antes o Administrador só via o conteúdo abrindo a notícia manualmente. Não há hard delete do texto do comentário reprovado nem retenção diferenciada da usada pelo restante do conteúdo institucional.

**Envio de fotos pelo editor de notícias:** quem tem permissão de criar/editar notícias (`news:create`/`news:update`) pode enviar fotografias diretamente do computador ou do celular ao redigir uma matéria, além das imagens já importadas do site oficial. O arquivo vai do navegador direto para o Vercel Blob (`/api/conteudo/blob-upload`, tipos JPG/PNG/WebP/GIF, até 20 MB, nome com sufixo aleatório) e a URL é gravada dentro do HTML da notícia (`conteudoHtml`) e, opcionalmente, como capa. **Essas fotos seguem o mesmo regime das capas: URL direta do Blob, sem proxy autenticado** (risco R5/R9 já registrado) — a matéria em si só é exibida a Irmãos autenticados. Pode haver pessoas identificáveis nas imagens; não há marcação de pessoas nem metadado novo, e a retenção é a mesma dos demais blobs (sem purga automática, inclusive de fotos removidas da notícia).

### 3.7 Storage, Acervo, Biblioteca, Galeria, Downloads, QR Codes

- **Infra real:** Vercel Blob (`access: public`), não Firebase Storage — migração documentada no próprio código. Todo blob fica em URL pública; a única proteção é o UUID do path não ser adivinhável.
- **Controle de acesso:** feito por rotas proxy autenticadas (`/api/files/[fileId]`, `/api/archive-media/[archiveMediaId]`, `/api/gallery-media/[mediaId]`) que verificam sessão + permissão + tenant antes de fazer stream do binário — a URL real do Blob nunca chega ao cliente **para esses casos**. Porém, **fotos de perfil, de familiares e capas usam URL direta do Blob** (campos `fotoUrl`/`capaUrl`), efetivamente públicas por design.
- **Uploads mapeados:** foto de perfil do Irmão, anexos de situação maçônica (documentos), foto de familiar (inclui menores/falecidos), capa e arquivo digital de livro da Biblioteca, mídia do Acervo Histórico, contribuições da comunidade, capa de evento, logo de negócio, foto "hero" institucional.
- **Importação automática de mídias de notícias institucionais:** quando uma notícia do site oficial `vl6.com.br` é vinculada administrativamente a um Evento/Sessão, fotos, vídeos diretos e documentos encontrados na área editorial da matéria podem ser copiados para o Vercel Blob e incorporados ao Acervo VL6. O vínculo preserva separadamente a data editorial da notícia e a data histórica do Evento. A importação é idempotente por hash SHA-256 e mantém o registro de origem pela própria notícia.
- **Identificação assistida de pessoas em fotos do Acervo:** `ArchiveMedia.pessoasIdentificadas` continua armazenando somente `Member.id` confirmado por um administrador. A tela ampliada de revisão pode, em navegadores compatíveis, chamar a API nativa `FaceDetector` do próprio browser para localizar regiões faciais e desenhar caixas sobre a foto. As coordenadas existem apenas em memória durante a revisão, não são persistidas e não geram template/embedding biométrico. Não há API externa de reconhecimento nem envio adicional da fotografia a terceiros. Sugestões de nomes são contextuais: contam apenas pessoas já confirmadas manualmente em outras fotos do mesmo conjunto. **Não há reconhecimento automático de identidade** nem extração de EXIF.
- **Direitos autorais/licenciamento: lacuna confirmada.** Existe apenas um campo `autor` (texto livre) em mídia do Acervo, arquivos e itens de Biblioteca — nenhum campo estruturado de licença, cessão de direitos ou autorização de uso. Contribuições enviadas por Irmãos ao Acervo não têm checkbox de autorização de uso/cessão no fluxo atual. **Este é o principal gap técnico a cobrir por cláusula contratual nos Termos de Uso.**
- **QR Codes não carregam dado pessoal** — só codificam a URL da agenda (atalho de PWA) ou o ID de um exemplar físico da Biblioteca (etiqueta).
- **Downloads:** o sistema mede contagem agregada de visualizações/downloads por arquivo, mas **não mantém log individual de quem baixou o quê**.
- **Retenção de arquivos:** exclusão é sempre lógica (soft delete / `deletedAt`); o binário no Vercel Blob **permanece armazenado indefinidamente** mesmo após "exclusão" do registro — não há rotina de purga de blobs órfãos ou expirados.

### 3.8 Auditoria, logs e backup

- **`auditLogs`** (append-only, nunca editado/apagado): registra `entidade`, `ação`, `usuarioId`, snapshot completo (`valorAnterior`/`valorNovo`) de ~25 coleções, incluindo todo o cadastro pessoal (`members`, `familyPersons`, `memberCentralProfiles` etc.). **Sem TTL/expurgo** — retém indefinidamente dados pessoais mesmo depois de soft-deleted na coleção original. Campos `ip`/`dispositivo` existem no schema mas **nunca são preenchidos** (sempre `null`).
- **Backup diário** (`daily-backup`): JSON das coleções do Portal (desde 01/01/2027, lista completa em `colecoes-do-backup.ts`, inclusive cadastro, família, currículos, biografias, Acervo, empréstimos, Conhecimento, VL6 Business e aceites dos Termos) em ZIP privado no Wix Media (ou no Vercel Blob, sem a chave do Wix). Desde 20/12/2026 a cópia é completa só aos domingos; nos demais dias leva só os documentos alterados nas últimas 26 horas. `auditLogs` e `notifications` entram só com os últimos 7 dias, inclusive na cópia completa. **Sem expurgo automático** dos backups já feitos, que continuam crescendo. Ficam fora de propósito: compromissos, tarefas e anotações particulares do Irmão, autorização e espelho do Google Agenda, chaves de acesso, métricas de uso, falhas de login e toda a Cripta.
- **Logs de aplicação:** logger estruturado interno (JSON em stdout, consumido pela plataforma de hosting) registra `ip`, `uid`, `tenantId` em eventos de auth — nunca senha/token em claro. Sentry (condicional a variável de ambiente) captura exceções e pode reter IP/uid indiretamente via stack traces — deve constar como subprocessador se DSN estiver ativa em produção.
- **Métricas de uso** (desde 19/12/2026; banco no Wix desde 20/12/2026): o navegador junta as páginas abertas numa visita e envia de uma vez a `/api/metricas/acesso`. No **Site**, só contagens sem identificar o visitante (páginas, hora, tipo de aparelho, sistema, navegador, origem). No **Portal**, para Irmão logado, também o vínculo com a conta: páginas abertas com data, hora e aparelho, último acesso e total. Ficam no CMS do Wix do site da Loja, em 4 coleções privadas (`PortalMetricasSiteDia`, `PortalMetricasIrmaoMes`, `PortalMetricasMes`, `PortalMetricasConfig`), visíveis só pela Administração (`tenant:manage`). **Retenção:** o detalhe de cada dia e as páginas de cada Irmão ficam o mês atual e os 3 anteriores; depois fica só o resumo do mês, **permanente**, com os totais do Site e do Portal e, por Irmão, o total de páginas do mês e o último acesso. **Desde 20/12/2026 (fase 1 do Painel de Métricas):** o dia tem 4 blocos, `site` (público anônimo), `siteIrmaos` (Irmão logado no Site, ligado à conta como no Portal), `portal` (uso do Portal sem as telas de `/admin`) e `gestao` (telas de `/admin`); o Site também conta cliques de contato por canal (`contatos`: WhatsApp com número da Loja, e-mail, telefone, envio do formulário de Contato), sem identificar quem clicou, e a marca de origem dos links da Loja (`?origem=` ou `utm_source`, limpa e limitada a 30 caracteres). **Desde 21/12/2026 (Painel de Métricas):** também a página de entrada de cada visita (`entradas`, sem identificar ninguém). O Painel em `/admin/metricas` (só `tenant:manage`) lê esses dados, os Avisos publicados (leitura e ciência, pelas notificações já existentes) e as confirmações de presença do período, e gera dois relatórios para download: PDF só com números e Excel com nome, último acesso, dias de uso no período e situação de cada Irmão (dado que a tela Acessos do Portal já mostrava). No dia 1, a Administração recebe uma notificação no Portal com o link do mês fechado. Sem e-mail e sem terceiro novo. Sem IP. Se o Wix não responder, o lote vai para as coleções antigas do Firestore (`accessDaily`, `accessLogs`, `memberAccess`), apagadas pela limpeza de 12 meses. O histórico gravado no Firestore entre 19 e 20/12/2026 é copiado uma vez para o Wix.
- **Rate limiting** de login (10/5min) e de autorreivindicação (5/min) é **em memória, por processo** — não é efetivamente global em ambiente serverless (Vercel escala múltiplas instâncias), o que enfraquece a proteção nominal contra força bruta.

### 3.9 Armazenamento no navegador (cliente)

| Mecanismo                        | Conteúdo                                                                       | Duração                                          | Dado pessoal?                                             |
| -------------------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------ | --------------------------------------------------------- |
| Cookie `__vl6_session`           | Session cookie do Firebase Auth, HttpOnly                                      | 5 dias                                           | Indireto (uid)                                            |
| Cookie `__vl6_sessao_dominio`    | Marca técnica de que a sessão já vale para todo o domínio vl6.com.br, HttpOnly | 5 dias                                           | Não                                                       |
| `localStorage: vl6-library-cart` | IDs de itens de Biblioteca no carrinho                                         | Até finalizar pedido/limpar navegador            | Não diretamente                                           |
| Cache do Service Worker (PWA)    | Shell estático + páginas HTML já visitadas                                     | Até nova versão do app                           | Possivelmente sim (páginas podem renderizar dado pessoal) |
| Cache do React Query             | Respostas de dados da sessão atual                                             | Em memória, até fechar aba (30s de _stale time_) | Sim, temporariamente                                      |
| IndexedDB                        | Nenhum uso direto do Portal (só uso interno do SDK do Firebase)                | —                                                | —                                                         |
| Analytics/telemetria de produto  | **Nenhuma** (sem GA/Firebase Analytics/PostHog/Mixpanel)                       | —                                                | —                                                         |

Não há cookies de terceiros, publicidade ou rastreamento entre sites.

---

### 3.9 Cripta Digital VL6

A Cripta introduz uma categoria própria de tratamento, diferente do Acervo institucional. O módulo trata cartas pessoais, destinatários indicados pelo autor, anexos opcionais (fotos, áudio, vídeo), estados de rascunho/selagem, versões, hashes de integridade, inventário, guardiões e ocorrências administrativas.

- **Conteúdo:** cartas novas são cifradas no navegador antes do envio, por envelope criptográfico da Cripta. O servidor recebe o ciphertext e não mantém a chave privada capaz de abrir as cartas seladas.
- **Custódia:** a chave privada da Cripta é destinada ao procedimento offline e colegiado dos Guardiões; cartas seladas não são restauradas ao Wix para leitura administrativa.
- **Armazenamento temporário:** durante a janela operacional, Wix Media Manager recebe conteúdo privado necessário ao rascunho/conferência. Rascunhos podem ser restaurados entre janelas; cartas seladas seguem a guarda externa.
- **Cópias físicas:** o ciclo prevê duas unidades externas conferidas por manifesto/hash. Essas mídias passam a integrar a cadeia de custódia e exigem procedimento físico próprio.
- **Metadados administrativos:** Firestore mantém autoria, IDs opacos, estado, timestamps, hashes, inventário e auditoria sem necessidade de copiar o texto da carta para logs.
- **Aberturas excepcionais:** falecimento, quite-placet ou outra hipótese institucional não autoriza leitura automática; depende de procedimento específico, validação e registro.
- **Dados de terceiros:** o autor pode inserir informações pessoais de destinatários ou outras pessoas na carta/anexos; a responsabilidade de legitimidade e pertinência é do autor, sem afastar as obrigações da Loja como controladora do ambiente.
- **Retenção:** o conteúdo segue o ciclo de janela, guarda externa, restauração de rascunhos e entrega. O sistema não deve prometer apagamento físico imediato de mídias ou backups sem comprovação técnica.
- **Ficha da carta (`criptaLetterRecordsV1`, adicionado 2026-10-03):** ao lado de cada carta selada, um registro em claro com um apelido escolhido pelo próprio autor para reconhecer a carta depois (nunca o conteúdo nem o nome legal do destinatário), o modo de entrega escolhido (privada/sessão em Loja/ambas) e se o autor pediu para reter a entrega — visível e editável só pelo próprio autor, em qualquer reabertura, sem necessidade de justificativa. Histórico de mudanças (quando, não o motivo) é mantido para o próprio autor consultar. Nenhum dado desta ficha é visível à Administração.
- **Registro de cerimônia (`criptaCryptoV1`/`criptaOnlineOpeningV1`/`criptaSealsV1`, coleções `events`, adicionado 2026-10-03):** cada ato da Inauguração, Abertura, Fechamento e Reabertura (quem presidiu, ata, e — novo — resultado do sorteio dos Guardiões, incluindo o nome de cada Irmão presente e sorteado, e qualquer "sortear de novo") é gravado permanentemente, append-only, para auditoria e para o registro histórico da Loja. É dado de participação em sessão (equivalente a ata), não conteúdo de carta; nunca inclui dado da ficha de nenhum Irmão.
- **Rastreamento das partes dos Guardiões (`criptaCryptoV1.guardianShares`, adicionado 2026-10-03):** status de cada parte Shamir (`válida`/`comprometida`) por Irmão Guardião, e um motivo em texto livre e opcional preenchido pela Administração ao registrar extravio ou impedimento (ex.: "pen drive extraviado"). **Atenção:** esse campo é texto livre e pode, na prática, acabar registrando motivo de afastamento de um Guardião (ex.: falecimento, problema de saúde) — recomenda-se orientar a Administração a preencher só a categoria operacional (extravio/impedimento), nunca detalhe de saúde, mas o sistema não impede tecnicamente. Cada mudança gera um evento (`parte.comprometida`/`parte.revalidada`), mesmo padrão append-only acima.
- **Lista de presença completa em Abertura/Fechamento (adicionado 2026-10-03):** além do signatário já registrado, o evento de cerimônia passa a poder guardar `presentMemberIds` (Irmãos Ativos com conta, resolvidos por nome no relatório) e, por decisão institucional, `presentOthers` — **nomes digitados livremente de Irmãos Ativos presentes que não têm conta vinculada ao Portal**. Esse segundo campo é dado pessoal de alguém que, até aqui, não tinha nenhum registro de nome neste sistema — mantido permanentemente, append-only, como os demais dados de cerimônia. Campo opcional: a ausência dele não bloqueia abrir ou fechar o recebimento.
- **Exportação de lista de Irmãos elegíveis (`GET /api/cripta/eligible-members`, adicionado 2026-10-03):** nome e identificador dos Irmãos Ativos com conta vinculada (mesma elegibilidade já usada no sorteio de Guardiões), disponível para download pela Administração, para ser levado fisicamente ao ambiente offline da ferramenta de Renovação e reduzir erro de digitação ao nomear novos Guardiões. Não é dado novo (o mesmo conjunto já é visível à Administração no Diretório), mas passa a existir como **arquivo que sai do sistema e é transportado fisicamente** — a Administração deve tratá-lo como as demais mídias de custódia (não deixar em dispositivo pessoal, apagar depois de usado).
- **Notificação proativa de nível crítico (adicionado 2026-10-03):** quando as partes válidas dos Guardiões caem abaixo do limiar, o Portal notifica automaticamente, pela Central de Avisos já existente, todo usuário com permissão `tenant:manage` — reaproveita a infraestrutura de notificação já documentada para o Portal em geral; não cria categoria de dado nova (título/mensagem/link, sem conteúdo pessoal além do já coberto acima).

### 3.10 Configurações, privacidade e preferências locais

A tela unificada de Configurações passou a concentrar segurança da conta, MFA, visibilidade do perfil, preferências de comunicação, Google Calendar, Termos e Privacidade e personalização visual.

As preferências de aparência/acessibilidade (tamanho do texto, contraste reforçado e redução de animações) são gravadas no `localStorage` do navegador. Desde 31/12/2026 o Portal tem uma só aparência: a escolha de tema claro ou escuro e o cookie funcional `theme` deixaram de existir. Esses valores não são usados para publicidade ou perfilamento.

A mudança de local dos controles de visibilidade do Perfil para Configurações não cria nova categoria de dado nem nova finalidade: apenas centraliza o consentimento/controle já existente em `PublicationSettings`.

## 4. Dados sensíveis, de terceiros e de menores — pontos de maior atenção

1. **Filiação/convicção filosófica (Maçonaria):** grau, trajetória, Grau Filosófico. Um módulo (`philosophicalJourney`) já trata isso como dado sensível por design (campo `visivel`, default `false`); o restante do cadastro maçônico (`Member.grau`, datas, situação) não tem o mesmo tratamento diferenciado, embora seja da mesma natureza.
2. **Dados de cônjuge e filhos:** tratados como dado de terceiro coletado pelo titular (o Irmão), sem mecanismo de consentimento próprio do cônjuge/filho. Nome e aniversário aparecem no Diretório interno **sem gate de opt-in**, ao contrário do restante do perfil.
3. **Dados de menores de idade:** filhos do Irmão (`Member.filhos`), integrantes de entidades paramaçônicas (DeMolay, Abelhinhas), e `FamilyPerson.menorDeIdade`. Só este último tem controle técnico de visibilidade restrita já implementado; os outros dois não.
4. **Dados de saúde/óbito indiretos:** `dataFalecimento`, `mensagemHomenagem` (In Memoriam), anexos de `MemberSituationRecord` (podem incluir atestados/certidões).
5. **Dado de relacionamento retido indefinidamente:** vínculo de cônjuge sincronizada com Fraternidade Feminina nunca é removido, mesmo após separação.
6. **Compartilhamento com terceiros:** API `/api/v1/members` expõe nome, e-mail, cidade e dados maçônicos a integrações externas autenticadas por API Key — deve ser mapeado como transferência de dados a operadores/parceiros.
7. **Imagem de pessoas em fotos históricas/galeria:** sem campo de consentimento de imagem por foto. A revisão assistida atual apenas detecta localmente regiões faciais e não persiste biometria; qualquer evolução futura para embeddings/comparação biométrica deverá passar por nova análise LGPD e atualização documental antes de ser ativada.

---

## 5. Bases legais candidatas (a validar com jurídico)

| Categoria de dado                               | Base legal provável (LGPD art. 7º/11)                                                                                  |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Cadastro civil básico (nome, contato, endereço) | Execução de política institucional por associação / legítimo interesse                                                 |
| Dados de trajetória maçônica e grau             | Execução da finalidade da associação — **avaliar se exige consentimento explícito por analogia a dado sensível**       |
| Dados de cônjuge/filhos (lembrete)              | Legítimo interesse limitado à finalidade (minimizado a dia/mês) — **validar necessidade de aviso ao titular terceiro** |
| Dados de menores (paramaçônica, família)        | Consentimento específico de responsável legal — **não identificado tecnicamente hoje**                                 |
| Perfil voluntário na Comunidade / negócios      | Consentimento (opt-in já implementado via `publicationConsents`)                                                       |
| Auditoria e segurança                           | Cumprimento de obrigação legal / exercício regular de direitos / legítimo interesse                                    |
| Backup                                          | Legítimo interesse (continuidade de negócio) — **exige prazo de retenção definido**                                    |

---

## 6. Riscos priorizados (segurança + LGPD)

**Altos**

- [R1] `auditLogs` e backups diários retêm dado pessoal sensível indefinidamente, sem expurgo, inclusive após exclusão lógica do dado original.
- [R2] Dados de cônjuge/filhos expostos a todo o Diretório sem controle de opt-in, apesar de serem dado de terceiro/menor.
- [R3] Ausência de campo de licenciamento/consentimento de uso de imagem/documento em contribuições ao Acervo e Biblioteca.
- [R4] Exclusão de conta não cobre o cadastro institucional (`Member`) nem os registros de auditoria — direito de eliminação (art. 18 LGPD) só parcialmente atendido.
- [R5] Regra do Firestore permite ao próprio Irmão sobrescrever qualquer campo do seu documento `members` (inclusive `situacao`, `grau`, `cim`) via acesso direto ao SDK — falha de integridade, não só de confidencialidade.

**Médios**

- [R6] Rate limiting de login/autorreivindicação é em memória por processo — ineficaz em ambiente serverless com múltiplas instâncias.
- [R7] Senha mínima de 6 caracteres no fluxo de autorreivindicação de conta.
- [R8] CNPJ usado para cruzar/expor rede profissional entre Irmãos além da finalidade declarada de "achar colega".
- [R9] Fotos de perfil/familiares em URL pública direta do Vercel Blob (não passam por proxy autenticado).
- [R10] API pública `/api/v1/members` compartilha dados pessoais com integrações externas sem mapeamento formal como transferência a terceiros/operadores.

**Baixos / de processo**

- [R11] Senha temporária de convite/reset exibida em texto puro ao Admin, repassada por canal externo ao sistema.
- [R12] Campos `ip`/`dispositivo` do log de auditoria nunca são preenchidos, apesar de existirem no schema — lacuna de rastreabilidade.
- [R13] Comentários desatualizados no `firestore.rules` mencionando Cloud Functions inexistentes (risco de confusão em auditorias futuras, não de dados).
- [R14] A API nativa `FaceDetector` não é suportada por todos os navegadores; o fluxo deve manter marcação manual como fallback e nunca transformar ausência de detecção em ausência de pessoas na fotografia.

---

## 7. Boas práticas já identificadas no código

- Senha nunca trafega nem é persistida pela aplicação (delegada ao Firebase Auth).
- Autorreivindicação de conta expõe publicamente **só o nome** do Irmão (nunca CIM, e-mail, telefone) e usa mensagem de erro genérica para dificultar enumeração.
- Diretório reduzido para convidados paramaçônicos já aplica minimização de dados por design.
- Perfil voluntário na Comunidade "nasce vazio" e é opt-in por padrão, com registro formal de consentimento (`publicationConsents`) apartado do cadastro administrativo.
- `FamilyPerson.menorDeIdade` já força visibilidade restrita por regra de schema.
- Tokens OAuth do Google Calendar são armazenados cifrados (AES-256-GCM).
- A identificação de pessoas em fotos continua humana; a detecção assistida, quando disponível, roda localmente no navegador, sem serviço externo, sem persistência de coordenadas faciais e sem criação de template/embedding biométrico.
- Notificações têm política de retenção explícita com exclusão física após período de carência.
- MIME real dos arquivos é validado no servidor (não confia no tipo declarado pelo formulário).
- Documentos sensíveis (Acervo, Arquivos, Biblioteca digital) passam por proxy autenticado que nunca expõe a URL pública do Blob ao cliente.

---

## 8. Lacunas a resolver antes de finalizar Política de Privacidade e Termos de Uso

1. Definir prazo de retenção explícito para `auditLogs` e para os backups diários (hoje: indefinido).
2. Decidir e formalizar a base legal para dados de cônjuge/filhos/menores, e avaliar se o Diretório interno deveria aplicar o mesmo gate de opt-in já usado para o restante do perfil.
3. Redigir cláusula de cessão/licenciamento de uso de imagem e documentos para o Acervo, Biblioteca e Galeria (hoje sem correspondente técnico).
4. Confirmar se CPF/RG são coletados em algum ponto fora do modelo de domínio mapeado.
5. Validar juridicamente a retenção do cadastro `Member` após exclusão da conta de acesso pelo titular.
6. Mapear formalmente a API `/api/v1/members` como compartilhamento de dados com terceiros/operadores no capítulo de compartilhamento da política.
7. Confirmar se o Sentry está ativo em produção (para constar como subprocessador).
8. Decidir se a Central de Solicitações (Termos e Privacidade) será majoritariamente manual (via Secretaria) até que existam rotinas automatizadas de exportação/eliminação completa por titular.
9. Antes de qualquer futura comparação facial por embeddings ou outra forma de reconhecimento biométrico, realizar nova avaliação de impacto LGPD, definir base legal, retenção/exclusão, controles de acesso e atualizar Política/Termos antes da ativação.

---

## 9. Referências rápidas (file:line)

- RBAC: `packages/shared/src/enums/rbac.ts`
- `Member`: `packages/domain/src/modules/membership/entities/member.entity.ts`
- Situação/Histórico: `packages/domain/src/modules/membership/entities/member-situation-record.entity.ts`
- Autorreivindicação: `apps/web/src/app/(auth)/reivindicar/`, `packages/domain/src/modules/membership/use-cases/claim-member-account.use-case.ts`
- Login/sessão: `apps/web/src/app/api/v1/auth/login/route.ts`, `apps/web/src/lib/auth/session.ts`, `session-constants.ts`
- Exclusão de conta: `packages/domain/src/modules/identity-access/use-cases/delete-my-account.use-case.ts`
- Auditoria: `packages/domain/src/modules/audit/entities/audit-log.entity.ts`, `packages/infra/src/audit/with-audit.ts`
- Consentimento de publicação: `packages/domain/src/modules/central/entities/publication-consent.entity.ts`
- Central/Negócios: `packages/domain/src/modules/central/entities/member-central-profile.entity.ts`, `.../use-cases/find-colleagues-by-cnpj.use-case.ts`
- Constelação: `packages/domain/src/modules/archive/entities/constellation-view.entity.ts`
- Família e Legado: `packages/domain/src/modules/family-legacy/entities/family-person.entity.ts`, `paramasonic-entity-member.entity.ts`
- Storage (Vercel Blob): `packages/infra/src/vercel/blob-storage-adapter.ts`, `apps/web/src/app/api/files/[fileId]/route.ts`, `apps/web/src/app/api/archive-media/[archiveMediaId]/route.ts`
- Revisão assistida de pessoas: `apps/web/src/modules/archive/components/publish-hub/photo-people-review-modal.tsx`, `apps/web/src/modules/archive/components/publish-hub/people-picker.tsx`
- Backup diário: `apps/web/src/app/api/cron/daily-backup/route.ts`
- Notificações e retenção: `packages/domain/src/modules/notification/entities/notification.entity.ts`, `purge-expired-notifications.use-case.ts`
- Cron jobs: `apps/web/src/app/api/cron/*`
- Firestore Rules: `firestore.rules`

---

_Próximo passo sugerido: usar este inventário como base factual para redigir a Política de Privacidade e os Termos de Uso definitivos (substituindo o conteúdo ilustrativo do mock-up), e para dimensionar o sistema de versionamento/aceite descrito na área "Termos e Privacidade" do Portal._

## Conhecimento VL6 — revisão preparada em 06/10/2026

Nova finalidade: formação continuada institucional e acompanhamento individual de aprendizagem. Dados: vínculo tenant/user/member, grau já cadastrado (somente leitura para autorização), formações/aulas realizadas, ponto de retomada do vídeo, respostas, tentativas, nota/aproveitamento, retorno do instrutor, datas de participação/conclusão e código de certificado. Não há ranking, publicação externa de desempenho ou cadastro paralelo.

Acesso: titular apenas ao próprio progresso/respostas; gestores com `knowledge:manage` ou `tenant:manage`, na mesma Loja, aos relatórios e respostas necessários ao acompanhamento. Grau e calendário restringem também leitura de aula, acesso de mídia e envio de atividade. Gabaritos não são enviados no DTO pessoal.

Armazenamento: Firestore em novas coleções `knowledgeCourses`, `knowledgeVersions`, `knowledgeProgress`, `knowledgeAttempts` e `knowledgeAssets`; arquivos das novas aulas em Vercel Blob **privado** específico, servido por proxy autenticado. Não modifica arquivos/coleções do Acervo ou da Biblioteca. Leituras recomendadas armazenam somente IDs dos livros existentes.

Retenção: registros de formação e respostas permanecem enquanto necessários à finalidade e à prestação de contas institucional, sujeitos à análise de solicitações do titular e obrigações aplicáveis; não há prazo automático de purga implementado. Despublicação/arquivamento remove disponibilidade, mas não apaga automaticamente respostas, snapshots ou arquivos. Gestão da Loja deve definir e documentar sua política de retenção antes de ampliar o uso. Carga horária é estimada, não monitoramento de tempo em tela.

Sem novo fornecedor além dos subprocessadores já documentados. A utilização do modo privado é específica ao novo módulo. Certificados são apresentados no ambiente autenticado; não criam verificação pública por nome. Respostas livres não devem conter segredos ritualísticos, dados sensíveis ou informações pessoais de terceiros desnecessárias à atividade.

## Complemento preparado — 07/10/2026 — Exclusão de formações

Exclusão administrativa de formação: lógica, restrita a `knowledge:manage`/`tenant:manage`, com confirmação do número de participantes quando existir progresso. O servidor revalida impacto e versão na transação. Progresso, respostas, versões e anexos permanecem sob a retenção já documentada; auditoria registra operador, data e quantidade afetada, sem novas informações pessoais. Não existe matrícula administrativa nesta versão: acesso por Grau e participação a partir do início da aula.

### Publicação controlada no Portal público (vl6.com.br/Wix), adicionado em 15/12/2026

- Notícias e Palavra do Venerável publicadas são sempre enviadas ao Wix, sem marcação extra, porque são sempre públicas nos dois lugares. Rascunho não sai e qualquer outra categoria não sai.
- Lista branca de campos enviados: título, subtítulo, texto público (campo separado quando preenchido, senão o texto da notícia), categoria, capa e imagens do conteúdo/galeria importadas para a mídia do Wix, e data. Não são enviados autor interno, vínculo com evento, comentários, cadastro de Irmãos, cartas, conhecimento, avisos internos nem metadados/EXIF.
- A notícia guarda o mapa de sincronização (identificador e endereço do post no Wix, estado, erro, hash e data), sem dado pessoal novo. Despublicar ou excluir no Portal retira o post do ar no Wix, voltando a rascunho.
- A chave de API do Wix fica só em variável de ambiente do servidor na Vercel, restrita ao site e com permissões mínimas de blog e mídia. Agenda pública, galeria pública e aniversariantes não fazem parte desta etapa.

### Arquivos e fotos no Wix Media, adicionado em 16/12/2026

- **Motivo:** o Vercel Blob do plano gratuito foi suspenso por excesso de uso em 15/12/2026. O Wix Media Manager do site da Loja (já declarado como operador para a Cripta e para a publicação de Notícias) passa a receber os envios novos do Portal: fotos de eventos e do Acervo, fotos de notícias e da Palavra do Venerável, contribuições dos Irmãos, capas, logos, arquivos da Biblioteca e de documentos, fotos de perfil de Irmãos e de familiares, anexos de situação cadastral e o backup diário.
- **Organização:** pastas por ano, mês e evento ou publicação (`AAAA / MM - Mês / AAAA-MM-DD Nome`). Dados pessoais (fotos de Irmãos e familiares, anexos de situação, documentos) ficam fora dessas pastas, em `Portal do Irmão - Restrito`. A organização não muda quem acessa o arquivo pelo Portal.
- **Exposição:** igual à do Vercel Blob para arquivos comuns: URL pública com identificador não adivinhável, sem listagem pública. O backup diário (coleções do Portal, com dados pessoais, menos as particulares do Irmão e a Cripta) passa a ser enviado como **arquivo privado** do Wix, cuja URL pública responde 403; só o servidor o baixa, por link temporário de 60 minutos. É uma melhora em relação ao Blob, em que o backup tinha URL pública.
- **Fotos que já estão no Wix:** notícias vindas do vl6.com.br passam a apontar para o mesmo arquivo do Wix, sem cópia nova.
- **Exclusão:** a remoção feita pelo Portal manda o arquivo para a lixeira do Wix (recuperável), nunca exclusão permanente. Continua sem purga automática, como no Blob.
- **Troca de foto de perfil (18/12/2026):** a foto anterior só vai para a lixeira do Wix se estiver na pasta `Fotos de perfil/<nome do Irmão>` e nenhum outro Irmão, familiar ou item do Acervo usar o mesmo arquivo. Na dúvida, o arquivo fica guardado.
- **Acesso ao Gerenciador de Mídia do Wix:** quem administra o site no Wix vê as pastas, inclusive `Portal do Irmão - Restrito` e `Backups`. Esse acesso deve ficar limitado aos administradores do site.
- **Dado novo coletado ou nova finalidade:** não. Muda o operador que guarda os arquivos.

### VL6 Business, adicionado em 18/12/2026

- **O que é:** área fechada aos Irmãos logados (`/business`) com páginas de empresas, profissionais liberais, órgãos públicos e instituições onde os Irmãos trabalham, vagas, currículos e indicados. Nada aparece no site público.
- **Coleções novas (Firestore):** `businessPages` (dados da empresa: nome, contatos comerciais, endereço, CNPJ, sobre, portfólio, registros declarados, equipe só com nome e função, produtos, benefício), `businessActivities` (vínculo do Irmão com a página: ocupação, função, setor, unidade, locais de atendimento, registro profissional, especialidades, convênios, nome do familiar em negócio da família, se o telefone pessoal aparece), `businessJobs` (vagas), `businessApplications` (candidatura: vaga, currículo, Irmão, mensagem), `businessResumes` (currículo do Irmão e de indicados: formação, atuação, idiomas, áreas, aptidões, produções, disponibilidade, link do Lattes, arquivo anexo), `businessReports` (denúncias), `businessCategories` e `businessStats` (só totais mensais por página: visitas, contatos, benefícios; nunca quem).
- **Campos novos em `members`:** `profissaoCbo` (código da Classificação Brasileira de Ocupações) e `situacaoProfissional` (em atividade, aposentado, estudante).
- **Dado de terceiro:** indicados (cunhada, filhos, sobrinhos, pessoas de confiança) sem login. O Irmão declara que a pessoa autorizou; o cadastro vence em 90 dias e só volta a valer quando o Irmão renova. O contato passa sempre pelo Irmão. Equipe da empresa: só nome e função.
- **Arquivos:** logo, portfólio e catálogo no Wix Media, pasta Institucional "VL6 Business". Currículo anexado no Wix Media, pasta `Portal do Irmão - Restrito / Currículos`, entregue só a Irmão logado por `/api/business/curriculos/<id>/arquivo`, sem expor o endereço na página.
- **Quem vê:** todo Irmão com `memberDirectory:read` vê páginas, vagas e currículos ativos. Disponibilidade para trabalho aparece a todos os Irmãos ou só a quem publica vagas, conforme escolha do titular. Telefone pessoal só com autorização do Irmão em cada atividade. Candidaturas pelo Portal: só quem publicou a vaga e a Administração.
- **Quem edita:** a página, quem a criou, Irmão com atividade ativa nela e a Administração (`member:manage`). Atividade, currículo e indicado, o próprio Irmão e a Administração. Sem fila de aprovação; toda gravação de página, atividade, vaga e currículo é auditada (`withAudit`).
- **Avisos:** só internos no Portal (cadastro feito pela Administração, candidatura recebida, vaga nova a Irmãos disponíveis). Sem WhatsApp nem e-mail nesta versão.
- **Terceiros consultados:** BrasilAPI e provedores já usados para preencher dados pelo CNPJ (dado público de empresa).
- **Retenção:** enquanto o Irmão mantiver o cadastro. Remoção é lógica (`deletedAt`). Indicado vencido deixa de aparecer. Irmão falecido ou desligado: as páginas continuam ativas e a Administração é avisada para atualizar.
- **Base antiga:** `memberCentralProfiles.negocios` continua guardada e sem uso nas telas novas; a limpeza depende de lista exata e aprovação expressa.

### Biografia pública dos Ex-Veneráveis, adicionado em 20/12/2026

- **O que é:** página de cada Venerável, o atual e os anteriores, no site público (Galeria de Honra, dentro de Gestões), que abre em pop-up ou em página, no mesmo endereço `/ex-veneraveis/<nome>` aberto ao Google. De Irmão vivo sem biografia publicada, mostra só o que já era público: nome, foto oficial, Gestões e Vigilantes. A trajetória exibida reúne as Gestões em que o Irmão foi Vigilante ou Venerável, que já eram públicas uma a uma. O convite a contribuir com a biografia, pelo WhatsApp da Loja, aparece só para o Irmão logado.
- **Coleções novas (Firestore):** `publicBiographies` (um documento por Irmão: chaves de visibilidade por bloco, texto de abertura, cidade natal, lema, marco e realizações da Gestão, serviços à comunidade, obras, as três respostas de "Em suas palavras", memória da família com nome e parentesco de quem escreveu e nomes de familiares, fontes, situação Rascunho ou Publicado) e `biographyFamilySubmissions` (link da família: só o hash do código, validade de 30 dias, nome e parentesco de quem escreve, texto, frase, nomes de familiares, se aceita mostrar os nomes, situação e quem revisou).
- **Dados do cadastro exibidos quando o bloco é ligado (ampliado em 01/01/2027):** data completa de nascimento e de falecimento; ano da iniciação, com a Loja, da elevação e da exaltação; títulos, honrarias e graus filosóficos; formações e certificados; empregos; profissão; Currículo Lattes (só o endereço do CNPq); publicações aprovadas para o site; instituições de que participa; nome da esposa e dos filhos. Telefone, e-mail, endereço, documentos, notas, arquivos, sessões e cargos internos fora da Gestão não saem do Portal.
- **Chaves:** nascem todas ligadas no formulário, mas nada do Irmão vivo vai ao site antes de ele tocar em "Autorizar e publicar". Quem publicou antes de uma chave existir continua sem aquele bloco até salvar de novo.
- **Irmão falecido:** a trajetória do cadastro fica aberta mesmo sem biografia escrita (decisão de Luís, 31/12/2026), com os mesmos blocos acima, menos os nomes de familiares, que dependem do sim da família, e o texto da família. O cadastro só é ligado ao Ex-Venerável quando o nome completo é igual e único. Biografia publicada pela Administração com um bloco desligado prevalece.
- **Biografias iniciais:** a do Irmão Ivan Damasceno (falecido) e a do Irmão Dino Moraes de Sousa (Venerável em exercício) foram escritas pela Loja só com o que ela já tinha noticiado no próprio site. Valem até a biografia de cada um ser salva no Portal. Do perfil do Irmão Dino, nada aparece antes de ele autorizar.
- **Notícias:** campo `biografiaDe` em `news`, preenchido por quem publica na pergunta "Entra em alguma biografia?" ("Não" já marcado). A notícia marcada aparece na página do Venerável da Gestão ou do Irmão escolhido, e de Irmão vivo só quando ele autorizou o bloco da Loja.
- **Quem decide:** o Mestre Instalado vivo liga cada bloco e publica sozinho (Editar perfil, `savePublicBiography` modo `irmao`). Para quem partiu, escrevem a família ou a Administração; o texto da família só aparece depois da aprovação da Administração ou do Venerável (`member:update`). A Administração pode corrigir tudo.
- **Dado de terceiro:** familiares que escrevem pelo link, sem conta: nome, parentesco e texto. Nomes de familiares só aparecem se quem escreve marcar que pode mostrar.
- **Cadastro de quem teve Gestão:** a tela só mostra se cada Venerável da nominata já tem cadastro (`ListHistoricalVenerableMembersUseCase`, só leitura). Cadastro novo ou nome parecido é resolvido direto pela Administração, sem botão no sistema (decisão de 20/12/2026).
- **Auditoria:** toda gravação nas duas coleções passa por `withAudit`.
- **Retenção:** enquanto a Loja mantiver a galeria. Despublicar volta a biografia a Rascunho; links da família vencem em 30 dias ou são cancelados.

### Foto do perfil nas Gestões e Comissões do site público, adicionado em 31/12/2026

- **O que é:** a página da Gestão atual e a página de cada Ex-Venerável, abertas a qualquer visitante e aos buscadores, mostram a foto de perfil (`Member.fotoUrl`, com o enquadramento `fotoAjuste`) dos Irmãos que têm cargo e, agora, também dos que compõem as Comissões. Antes, as Comissões mostravam só os nomes.
- **Dados exibidos:** nome completo, cargo ou comissão e foto de perfil. Contato, endereço, grau, datas e demais dados do cadastro não saem.
- **Irmão sem foto:** aparecem as iniciais do nome, no mesmo quadro.
- **Troca ou retirada:** a foto é lida do cadastro. Ao trocar a foto, o enquadramento ou o nome, o cache dessas páginas é vencido e a mudança chega ao site em minutos. Quem sai da comissão ou do cargo deixa de aparecer na Gestão.
- **Autorização de divulgação externa:** `autorizaDivulgacaoExterna` continua valendo só para as artes de Instagram e WhatsApp, como diz o texto do campo.
- **Foto colocada pela Gestão, em lote:** em `/admin/pessoas/irmaos/fotos`, quem pode alterar cadastros (`member:update`) escolhe várias fotos de uma vez, confere cada uma ao lado do nome e grava na foto do perfil. As primeiras são os retratos que a Loja já tinha das artes de aniversário. A leitura do arquivo e a comparação dos nomes acontecem no aparelho de quem confere, só a foto confirmada é enviada, para a mesma pasta de fotos de perfil no Wix Media. Não há reconhecimento de rosto. Quem já tem foto não é alterado, a menos que a pessoa marque a troca. Cada gravação fica na auditoria do cadastro.

### Publicações dos Irmãos, adicionado em 21/12/2026

- **O que é:** espaço de artigos, peças de arquitetura, estudos, discursos, textos, poemas, livros ou capítulos publicados fora, vídeos e outras produções do Irmão, em duas estantes (Conhecimento maçônico e Conhecimento geral). Aparece em Publicações do Portal, no perfil do autor e, quando aprovado, em Produções dos Irmãos no site público (`/publicacoes`) e no pop-up do Ex-Venerável.
- **Coleção nova (Firestore):** `memberPublications` (autor e coautores do cadastro, nomes de coautores de fora, estante, tipo, título, subtítulo, etiquetas, texto em marcação simples, endereço do PDF e da capa no Wix Media na pasta restrita, link externo e ISBN ou DOI, Sessão da Agenda em que foi apresentada, quem vê, grau mínimo, a declaração do autor de que o texto maçônico não traz conteúdo ritualístico reservado, situação Rascunho, Publicado ou Encerrado, pedido de site com quem decidiu, quando e o motivo da devolução). Só o servidor lê e grava (`firestore.rules`).
- **Quem vê:** o autor escolhe em cada publicação: site público, todos os Irmãos ou a partir de um grau. O grau é o do cadastro, conferido no servidor; o PDF e a capa só saem pela rota `/api/publicacoes/[id]/arquivo`, com a mesma regra.
- **Quem decide o site:** o Venerável Mestre da Gestão vigente ou a Administração (um sim basta). Até o sim, fica só para os Irmãos; texto alterado depois de aprovado volta para a fila. Ao devolver, o motivo vai ao autor por notificação interna.
- **Quem lança:** o próprio Irmão; a Secretaria e a Administração (`memberCentral:manage`) lançam em nome de um Irmão e tiram do ar.
- **Dado de terceiro:** nome de coautor de fora da Loja, digitado pelo autor.
- **Auditoria:** toda gravação passa por `withAudit`.
- **Retenção:** enquanto o autor mantiver a publicação. Tirar do ar a deixa como Encerrada; excluir faz exclusão lógica. Os arquivos no Wix Media seguem a regra da pasta restrita do Portal.

### Legado da família, adicionado em 21/12/2026

- **O que é:** o Irmão registra, no Editar perfil, pais, avós, irmãos, filhos, sogros, padrinho e afilhados, Irmãos da Loja ou pessoas de fora do Portal. O Portal calcula avô, neto, tio, primo, sogro, genro e cunhado. Aparece na aba "Família e Legado" do perfil, em "Ver a árvore", na página "Legado da Loja" e na busca da Comunidade, só para Irmãos logados.
- **Coleções (Firestore, já existentes):** `familyPersons` (ganha o campo opcional `sexo`, masculino ou feminino, usado só para escrever avô ou avó), `familyRelationships` (novo tipo `sponsor_of`, padrinho maçônico, entre dois Irmãos) e `personFraternalRecords` (vínculo maçônico ou paramaçônico do familiar: organização, Loja ou Capítulo, número, potência, grau).
- **Laços entre Irmãos:** valem na hora com a marca "Informado por"; o Irmão citado recebe notificação interna só para ele e pode confirmar ou excluir. Quem cadastrou e o Irmão citado excluem a qualquer momento. Laço excluído pelo Irmão citado fica guardado como recusado, some dos perfis e não pode ser cadastrado de novo pelo mesmo autor; só a Secretaria (`member:update`) remove o registro.
- **Quem vê:** cada familiar segue a escolha do Irmão "Mostrar a família aos Irmãos" (`Member.familiaVisivelIrmaos`) ou fica "Só eu e a Administração". Menores de idade nunca aparecem para os outros Irmãos. Nada vai ao site público.
- **Dado de terceiro:** nome, sexo, nascimento, falecimento, cidade, foto e vínculo maçônico de familiar sem conta, informados pelo Irmão, que declara ter autorização ao salvar.
- **Auditoria:** gravações passam por `withAudit`.
- **Retenção:** enquanto o laço existir. Excluir faz exclusão lógica; o laço recusado fica guardado até a Secretaria remover.

### Perfil único e página de cada familiar, adicionado em 30/12/2026

- **O que é:** o cadastro do Irmão passa a ser editado no próprio perfil, parte por parte, pelo próprio Irmão e pela Gestão. Cada familiar registrado ganha uma página no Portal, com foto, família, vínculos maçônicos ou paramaçônicos e cargos, e link entre todos.
- **Campos novos em `familyPersons`:** `homonimosDescartados` (cadastros de nome parecido já conferidos como outra pessoa) e `mesmaPessoaIds` (cadastros de outras famílias confirmados como a mesma pessoa). `linkedMemberId`, já existente, passa a ser preenchido quando se confirma que o familiar é um Irmão da Loja. Nenhum cadastro é juntado nem apagado.
- **Homônimos:** nome igual gera só uma sugestão, vista por quem cadastrou e pela Secretaria. Datas de nascimento diferentes descartam a sugestão. A ligação só existe depois da confirmação de uma pessoa e pode ser desfeita.
- **Quem grava:** o Irmão que cadastrou o familiar e, desde esta data, a Secretaria (`member:update`), que pode registrar parente, foto e vínculo paramaçônico em nome da Loja (`sourceKind: lodge_record`).
- **Quem vê:** a mesma regra do Legado da família. A página só abre para os Irmãos se a pessoa e o laço estiverem visíveis, se a família do Irmão estiver mostrada e se a pessoa não for menor de idade. Nos demais casos, só quem cadastrou e a Gestão. A data completa de nascimento aparece só a quem pode editar. Nada vai ao site público.
- **Auditoria e retenção:** iguais às do Legado da família.

### Loja de iniciação e cadastro completo, adicionado em 30/12/2026

- **Campos novos em `members`:** `lojaIniciacao`, `lojaIniciacaoOriente`, `lojaIniciacaoPotencia`, `dataIngressoLoja` e `grauIngresso`, todos opcionais, só para quem veio de outra Loja.
- **Finalidade:** registrar a trajetória correta do Irmão transferido e não criar no Acervo sessão de cerimônia feita em outra Loja.
- **Quem grava:** só a Secretaria e a Administração (`member:update`). O próprio Irmão vê os campos travados.
- **Quem vê:** os Irmãos logados, na linha do tempo do perfil (Loja, Oriente, Potência e data de ingresso), com a mesma regra das datas maçônicas. O grau de chegada aparece por extenso só para a Gestão e o próprio Irmão. Nada vai ao site público.
- **Cadastro completo:** o quadro de cada parte do perfil mostra ao próprio Irmão e à Gestão todos os dados já guardados, inclusive textos e redes antigos. Os outros Irmãos continuam vendo só o autorizado na Privacidade. As observações internas aparecem só para quem edita o cadastro, nunca ao próprio Irmão nem ao Tesoureiro.
- **Relatório de Irmãos (`member:export`):** novas colunas opcionais, desmarcadas de início: Loja de iniciação e ingresso, endereço, situação profissional, cunhada, casamento, filhos (nome e dia) e falecimento. WhatsApp da família e observações internas ficam fora.
- **Irmão viúvo:** nome, datas, WhatsApp e foto da cunhada passam a ser conservados no cadastro, em respeito à memória dela (antes, mudar para viúvo apagava o nome, as datas e o WhatsApp). Ela sai dos lembretes de aniversário e não é incluída na Fraternidade Feminina pela sincronização. Passar a solteiro ou divorciado continua apagando esses dados.
- **Auditoria e retenção:** iguais às do cadastro do Irmão.

### Formações e certificados no modelo do LinkedIn, adicionado em 30/12/2026

- **Campos novos em `memberCentralProfiles`:** em cada formação, nota e atividades e grupos; lista nova `certificados` (nome, quem emitiu, emissão, validade, código e link da credencial). Tudo opcional, declarado pelo próprio Irmão ou lançado pela Gestão a partir do que ele informar.
- **Finalidade:** apresentar a vida profissional do Irmão no perfil, a mesma já descrita para formação e histórico profissional.
- **Quem vê:** os Irmãos logados, somente quando o bloco "Mostrar trabalho e formação" está autorizado na Privacidade. Nada vai ao site público. O link da credencial leva ao site de quem emitiu, e só abre quando alguém toca nele.
- **Arquivos:** o Portal não recebe imagem nem PDF de diploma.
- **Auditoria e retenção:** iguais às do perfil voluntário. O Irmão corrige ou remove a qualquer momento.

### Currículo do VL6 Business unido ao perfil, adicionado em 30/12/2026

- **O que muda:** formações, certificados, empregos, competências, resumo profissional e Lattes ficam num cadastro só, em `memberCentralProfiles`. O currículo do Irmão em `businessResumes` passa a ler de lá e guarda só o que é próprio dele (título, disponibilidade, idiomas, áreas, produções, informações adicionais e arquivo). O currículo do indicado não muda.
- **Dados já digitados no currículo:** aparecem somados ao perfil, sem repetir o que é igual. Passam de vez para o perfil quando o próprio Irmão salva a parte "Trabalho e formação"; a Gestão não faz essa passagem por ele.
- **Campos novos:** em cada emprego, `pageId` (página da empresa no VL6 Business), `inicioSemMes` e `fimSemMes`; em cada certificado, `cargaHoraria`; no currículo, `usaDadosDoPerfil` (escolha do Irmão).
- **Quem vê:** no perfil, vale a Privacidade, como antes. No currículo, todo Irmão logado vê os dados do perfil quando o Irmão marca "Mostrar estes dados no meu currículo do VL6 Business", mesmo com o bloco profissional fechado; a tela explica isso ao lado da caixa. Sem escolha registrada, vale a Privacidade do perfil. Nada vai ao site público.
- **Empresa ligada ao VL6 Business:** o Irmão ou a Gestão pode ligar o emprego a uma página existente ou criar a página pelo botão "+". A inclusão do nome do Irmão na página da empresa (`businessActivities`) só acontece quando a caixa "Incluir" é marcada; pelo próprio Irmão, com aceite das regras de uso; pela Administração (`member:manage`), sem aceite em nome dele e com aviso interno, como já ocorria no VL6 Business.
- **Terceiros e retenção:** sem mudança.

### Correção do VL6 Business pela Administração, adicionado em 30/12/2026

- **O que muda:** a Administração (`member:manage`) ganha uma tela por Irmão, `/admin/pessoas/business/<id>`, para corrigir ou remover atividades, páginas, currículo, indicados e vagas. A permissão já existia no servidor; faltava a tela.
- **Dados novos:** nenhum.
- **Garantias:** o Irmão recebe aviso interno de cada correção ou remoção, e tudo fica na Auditoria. A Administração não altera a escolha do Irmão de mostrar os dados do perfil no currículo nem renova o prazo do indicado.
- **Aprovação prévia:** nenhum dado do perfil espera aprovação para aparecer aos Irmãos. A supervisão acontece depois.

### Lista única de Irmãos na Comunidade, adicionado em 31/12/2026

- **O que muda:** a lista do cadastro da Gestão passou para dentro da Comunidade. CIM, situação de acesso, papel e dados que faltam aparecem só para quem edita ou exporta cadastros (`member:update` ou `member:export`).
- **Quem vê:** menos pessoas do que antes. A lista antiga abria para qualquer perfil da Gestão com leitura do cadastro. Os demais Irmãos continuam vendo só o que cada um autorizou.
- **Dados novos:** nenhum.

### Porta única de publicação, adicionado em 31/12/2026

- **O que muda:** o acontecimento passa a poder ficar em rascunho, visível só para a Gestão, e a sua publicação pode ser agendada. A notícia pode sair só no Portal, sem ir ao site público.
- **Campos novos:** em `events`, `rascunho`, `exibirNaAgenda` e `agendamentoPublicacao` (data, lugares escolhidos e identificador de quem agendou); em `news`, `foraDoSite`.
- **Fotos na notícia:** a Gestão pode usar na notícia as fotografias que já estão no Acervo do mesmo acontecimento, sem novo envio. Elas passam a ter endereço aberto e, se a notícia sair no site, ficam públicas; a tela avisa isso. Arquivo marcado só para a administração não pode ser usado.
- **Quem vê:** o identificador de quem agendou é usado só para registrar a publicação em nome dessa pessoa, na Auditoria.
- **Terceiros:** o mesmo Wix já descrito.
- **Retenção:** o agendamento é apagado quando a publicação sai ou é cancelada.

### Cópia de segurança completa, adicionado em 01/01/2027

- **O que muda:** a cópia de segurança levava só 26 coleções, escritas à mão, e deixava de fora dados criados depois. Passa a levar também família, histórico de situação, títulos, jornada filosófica, honrarias, perfil profissional, biografias e o que a família enviou, mensagens do Chanceler, paramaçônicas, Acervo, empréstimos, avaliações e interações da Biblioteca, Conhecimento, VL6 Business (inclusive currículos e candidaturas), autorizações de publicação e aceites dos Termos.
- **Fica fora de propósito:** compromissos, tarefas e anotações particulares, porque só o próprio Irmão os vê e a cópia é guardada pela Administração; autorização e espelho do Google Agenda; chaves de acesso; métricas de uso e falhas de login, que têm prazo próprio; e a Cripta, que tem custódia própria.
- **Dado novo coletado, finalidade nova ou terceiro novo:** nenhum. O destino é o mesmo arquivo privado no Wix Media.
- **Retenção:** a mesma dos backups já descritos, sem expurgo automático.
- **Controle:** teste automático impede coleção nova sem decisão escrita de entrar ou ficar fora.

### Página das entidades paramaçônicas no site, adicionado em 01/01/2027

- **O que muda:** os textos das páginas públicas, antes fixos no código, passam a ser escritos na ficha da entidade (`paramasonicEntities.paginaSite`). O conteúdo publicado é o mesmo.
- **O que vai ao site:** nome, chamada, texto, Instagram institucional, brasão e os próximos eventos já marcados como Público na Agenda e ligados à entidade. Sessão, rascunho e evento restrito não entram.
- **O que não vai:** integrante, cargo, contato, foto de pessoa e identificador de gestor. A leitura pública é uma lista branca (`selecionarParamaconicas`), com teste automático. A tela lembra de não citar nome de menor de idade no texto.
- **Quem edita:** só quem já tinha `paramasonicEntity:manage`.
- **Terceiros:** o brasão é guardado no mesmo Wix Media já descrito, como imagem institucional aberta.
- **Dado pessoal novo, finalidade nova ou prazo novo:** nenhum.

### Conferência dos dados repetidos, adicionado em 01/01/2027

- **O que muda:** a tela `/admin/configuracoes/conferencia` mostra lado a lado dados que o Portal já guardava em dois lugares: redes, WhatsApp e apresentação; grau filosófico; empresa; nome e aniversário da cunhada; nome dos filhos; álbuns e documentos.
- **O que a tela faz:** lê e compara. Não exporta nem guarda o resultado. Grava só a ligação entre a cunhada da Fraternidade e o Irmão (`conjugeDeMemberId`, campo que já existia), quando a Administração confirma que é a mesma pessoa. Homônimas não são ligadas.
- **Quem vê:** só quem administra a Loja (`tenant:manage`).
- **Dado pessoal novo, finalidade nova, terceiro novo ou prazo novo:** nenhum. O registro antigo continua guardado, e a exclusão dele depende de autorização própria.

### União de contatos e redes em um só registro, adicionado em 01/01/2027

- **O que muda:** Instagram, Facebook, LinkedIn, texto de apresentação e WhatsApp, que estavam em dois lugares, passam a valer de um só. A união começa por uma cópia de segurança completa. O que é igual ou só existia no registro antigo passa sozinho; o que discorda só muda com a escolha da Administração.
- **Campo novo:** `members.dadosUnificados`, com o nome dos dados já unidos. Não é dado pessoal novo: só diz qual registro vale.
- **Quem vê:** os mesmos de antes. As escolhas de privacidade de cada Irmão não mudam. Apagar a rede no perfil passa a apagá-la de todas as telas.
- **Site público:** o Instagram do Venerável, mostrado junto da Palavra dele, passa a sair do perfil. Só aparece de quem já o tinha no site, e sai se o Irmão esconder a rede no perfil.
- **Registro antigo:** continua guardado, sem aparecer em tela nenhuma. A exclusão dele depende de autorização própria. O valor trocado fica na Auditoria.
- **Finalidade nova, terceiro novo ou prazo novo:** nenhum.

### União do grau filosófico e da empresa em um só registro, adicionado em 02/01/2027

- **O que muda:** o grau filosófico que o Irmão informava no cadastro passa para as jornadas filosóficas, com a marca de que foi informado por ele. A empresa do cadastro passa para Onde trabalhou, no perfil. O que é igual ou só existia no registro antigo passa sozinho, depois da cópia de segurança; o que discorda só muda com a escolha da Administração.
- **Campo novo:** `philosophicalJourneys.informadoPeloIrmao`. Não é dado pessoal novo: só diz quem informou o grau. As mudanças nas jornadas passam a ficar na Auditoria.
- **Quem vê:** os mesmos de antes. O grau continua aparecendo só para quem o Irmão deixou, e a empresa segue a escolha de privacidade do bloco profissional.
- **Site público:** a biografia autorizada já mostrava a trajetória profissional quando o Irmão a autorizava. A empresa unida entra nessa mesma lista, só para quem autorizou.
- **Registro antigo:** continua guardado, sem aparecer em tela nenhuma depois da união. A exclusão depende de autorização própria.
- **Finalidade nova, terceiro novo ou prazo novo:** nenhum.

### Cunhada e filhos em um só registro, e saída da tela de conferência, adicionado em 02/01/2027

- **O que muda:** nome e aniversário da cunhada e dos filhos valem pelo cadastro do Irmão. Quando a pessoa também tem ficha em Família e Legado, editar um lado atualiza o outro, e o nome da cunhada na Fraternidade acompanha.
- **Campo novo:** `members.filhos[].familyPersonId`, que só liga o filho à ficha dele. Não é dado pessoal novo.
- **Menores e privacidade:** nenhuma ficha nova foi criada. Ficha marcada como privada, como é sempre a de menor de idade, não leva dado novo ao cadastro. A escolha do Irmão de mostrar ou não a família continua igual.
- **Telas retiradas:** a conferência dos dados repetidos e a Galeria antiga, que não tinha nenhum álbum. Nenhum dado foi apagado.
- **Finalidade nova, terceiro novo ou prazo novo:** nenhum.
