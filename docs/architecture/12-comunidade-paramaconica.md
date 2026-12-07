# 12. Comunidade Paramaçônica

## 12.1 Objetivo

A Comunidade Paramaçônica oferece acesso autenticado e gradual a pessoas
previamente autorizadas pela Loja, sem transformar familiares em `Member` e
sem duplicar Diretório, Agenda, Acervo ou registros de Família e Legado.

## 12.2 Identidade e vínculo

- `User` continua sendo a conta de autenticação.
- `Member` continua sendo exclusivamente o cadastro institucional de Irmão.
- O vínculo DeMolay, Filhas de Jó, Estrela do Oriente, Arco-Íris,
  Fraternidade Feminina, Lowton ou outra entidade continua em
  `PersonFraternalRecord`.
- Cargo em entidade paramaçônica não concede acesso. A autorização decorre do
  papel RBAC atribuído à conta.

## 12.3 Papel de acesso

O papel sistêmico `paramaconica` nasce com menor privilégio:

- `tenant:read`;
- `event:read`;
- `news:read`;
- `announcement:read`;
- `paramasonicCommunity:read`.

Ele não recebe `memberDirectory:read`, `familyLegacy:read`, `honor:read`,
`archiveItem:read` ou permissões administrativas. A Administração pode criar
papéis customizados quando uma entidade ou pessoa precisar de outro recorte.

## 12.4 Diretório seguro dos Irmãos

O caso de uso `ListParamasonicMemberDirectoryUseCase` não reaproveita o DTO
interno do Diretório dos Irmãos. Ele produz um recorte próprio e permite:

- nome e foto institucional;
- cargo da gestão vigente;
- apresentação, profissão, área de atuação e cidade somente quando o próprio
  Irmão publicou o bloco correspondente na Central VL6.

Ele nunca entrega grau, situação cadastral, datas maçônicas, contatos,
endereço, família, honrarias, Acervo ou histórico maçônico. Apenas Irmãos
ativos e não excluídos integram o resultado.

## 12.5 Administração

Em **Administração → Pessoas & Loja → Permissões**, o comando **Criar ou
atualizar acesso paramaçônico** provisiona ou sincroniza o papel no tenant
existente. Depois disso, a conta pode ser convidada em **Usuários** com
`memberId = null` e receber esse papel.

Novos tenants já recebem o papel durante o provisionamento.

## 12.6 Evolução prevista

Agenda, avisos, formulários, documentos e áreas específicas por entidade
devem continuar usando os mesmos registros canônicos e ganhar permissões
próprias quando necessário. Nenhuma evolução pode ampliar o acesso apenas por
ocultação visual: a autorização deve existir no caso de uso e no servidor.

## 12.7 Entidades com núcleos, vínculo com o Irmão e conteúdo aberto (06/12/2026)

- Cada entidade (DeMolay, Filhas de Jó, Fraternidade Feminina) segue o mesmo padrão de página. O que muda é o núcleo etário, definido em `PARAMASONIC_NUCLEI_BY_KIND` (`@vl6/shared`): Escudeiros e Abelhinhas são núcleos de DeMolay e Filhas de Jó, não entidades separadas. Faixas marcadas `confirmar` aguardam conferência com o órgão superior.
- O integrante do corpo próprio pode ter `irmaoVinculadoId` e `parentesco` (`PARAMASONIC_KINSHIPS_BY_KIND`: Fraternidade Feminina aceita apenas esposa e mãe). É referência ao `Member`, nunca cópia de dado. Guarda-se só o `anoNascimento`, para sugerir o núcleo.
- Gestores por entidade usam `managerUserIds`. A Administração da Loja sempre pode tudo.
- O site da Loja consome `GET /api/v1/public/entidades`: apenas entidades com `modules.publicPage` e eventos com `nivelAcesso = 'publico'`. Nunca devolve dados de integrantes. Fotos entram na etapa seguinte, com autorização de imagem.
- **Afiliação nos dois lados (07/12/2026):** `PersonFraternalRecord` (trajetória do Irmão) e `ParamasonicEntityMember` (integrante da entidade) se apontam por `paramasonicEntityId`, `paramasonicEntityMemberId` e `fraternalRecordId`. `syncMemberAffiliation` cria o lado que faltar e completa cargo e datas sem sobrescrever. Dois caminhos: botão "Vincular ao cadastro da entidade" no perfil do Irmão e a opção "É integrante desta entidade" ao editar o integrante, ambos exigindo `paramasonicEntity:manage`. Vale para qualquer tipo de entidade, não só DeMolay.
- **Afiliação total e inclusão livre (07/12/2026):** o Maçom ativo inclui a própria afiliação (`AddOwnParamasonicAffiliationUseCase`), sem permissão especial, uma vez por entidade. Editar o integrante propaga cargo e ingresso ao registro do Irmão (`previous` em `syncMemberAffiliation`). Remover o integrante ou desvincular desfaz só a ligação. A Administração liga em lote o que já existe (`LinkAvailableAffiliationsUseCase`).
- **Página da entidade e fotos (07/12/2026):** `/paramaconicas/[entityId]` mostra núcleos e idades, agenda da entidade, fotos e integrantes. Gestor (`managerUserIds` ou `paramasonicEntity:manage`) envia fotos para o álbum da entidade (`GalleryAlbum.paramasonicEntityId`, escondido da Galeria geral) com declaração de autorização de imagem obrigatória e situação Rascunho, Publicado ou Encerrado. O endpoint `/api/v1/public/entidades` só devolve foto publicada, autorizada e liberada para o site.

### 12.8 Agenda e faixa dos Escudeiros

- O gestor da entidade cria e remove eventos da própria agenda na página da entidade, sem precisar de `event:create`. O caso de uso grava o contexto paramaçônico e a entidade, aceita só os tipos evento, curso, palestra e confraternização e os níveis de acesso Público, Irmãos e Membros da Loja. Evento público também aparece na API `/api/v1/public/entidades`.
- Escudeiros: de 7 anos completos até 12 anos incompletos (7 a 11 anos), informado pela Loja. DeMolay começa aos 12.

### 12.9 Fotos, denúncia e site público

- Foto de entidade fica só no Portal por padrão. A declaração de autorização de imagem é exigida apenas quando a foto vai ao site público (`publicarNoSite`).
- Qualquer membro logado denuncia qualquer foto do Portal (`ReportGalleryMediaUseCase`). A foto fica suspensa (`suspensaPorDenuncia`) e some para todos, exceto para a Administração da Galeria, que decide em `/admin/acervo/galeria/denuncias`: manter devolve a foto, remover faz soft delete. Foto suspensa não é servida pelo proxy `/api/gallery-media/[mediaId]` nem pela API pública.
- Cada denúncia gera Notificação (`acervo`, prioridade atenção) a todo usuário ativo com `gallery:manage`, com link para a fila. Falha no aviso não desfaz a denúncia.
