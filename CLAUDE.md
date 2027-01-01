# Instruções para o Claude

- Responda ao usuário em português (pt-BR) nesta conversa/repositório, mesmo que o texto deste arquivo esteja em inglês em partes do código-fonte, comentários, commits e documentação (que já seguem português como convenção do projeto — ver `docs/architecture/`).

## Sincronização obrigatória com Termos de Uso e Política de Privacidade

Sempre que uma alteração de código (nova funcionalidade, novo campo de dado pessoal, novo compartilhamento com terceiro, mudança de retenção/exclusão, nova integração externa, mudança de permissão/RBAC que afete quem vê/edita/exclui dado pessoal) impactar o que está descrito em `docs/legal/`, a atualização dos documentos jurídicos **faz parte da própria tarefa**, não é um item separado a perguntar depois:

1. Antes de finalizar a tarefa, verifique se ela muda algo já descrito em `docs/legal/01-inventario-dados-lgpd.md`, `02-politica-privacidade.md` ou `03-termos-de-uso.md` (novo dado coletado, nova finalidade, novo terceiro que recebe dado, mudança de prazo de retenção, mudança de quem acessa um dado pessoal).
2. Se impactar, **edite os três arquivos relevantes na mesma tarefa/commit**: adicione o achado ao inventário, ajuste o texto da Política/Termos e registre a mudança em `04-sistema-de-versionamento.md` como uma nova entrada de versão (número, data, classificação, motivo, itens alterados — mesmo que a implementação real do sistema de aceite em `apps/web` ainda não exista; registre no próprio markdown por enquanto).
3. Se a mudança propagar para o sistema de aceite quando ele existir (`legalDocumentVersions`/`legalDocumentAcceptances`), sinalize explicitamente ao usuário se ela deveria exigir novo aceite dos usuários (mudança jurídica/LGPD relevante) ou é só ajuste informativo.
4. Nunca reporte uma tarefa de código como concluída sem mencionar, na mesma resposta, se `docs/legal/` foi ou precisava ser atualizado — e se não precisava, diga por quê, não deixe implícito.

## Normas da Gestão VL6 (`/admin`)

Ao criar ou alterar telas, menus, formulários ou listas do `/admin`, siga as normas permanentes do `docs/architecture/29-gestao-vl6-areas.md` (e as normas de publicação 3 a 7 do documento 20). Em resumo:

1. Uma casca só (`app/admin/novo/casca-gestao.tsx`), no padrão do Site Novo, com a entrada em `/admin/novo` e dez módulos em `/admin/novo/<módulo>`: Irmãos e Gestões, Agenda, Comunicação, Memória, Biblioteca, Conhecimento, VL6 Business, Paramaçônicas, Cripta e Administração. Os nomes e a ordem vêm de `lib/modulos/modulos-do-portal.ts` e são os mesmos do menu do Irmão (documento 41). Publicar é botão, não módulo. O topo e o menu são os do Site (`SiteHeader`), iguais em todas as telas do Site, do Portal e da Gestão (documento 40); não crie outro menu. Não crie abas, menu lateral nem segunda barra de navegação na página.
2. Toda tela nova entra em `ADMIN_TOOLS` (ou `ADMIN_CHILD_ROUTES` e `ADMIN_REDIRECT_ROUTES`), com módulo (campo `area`) e no máximo 5 telas `destaque` por módulo. Não deixe rota órfã.
3. Todo tipo de conteúdo que se cria tem cartão em `publish-types.ts`. Criação nova passa pela porta única (`/admin/novo/publicar`), e tudo de uma sessão ou evento se faz na ficha dele (`/admin/publicacoes/[eventId]`, documento 29).
4. Cadastrar uma vez, relacionar sempre: o acontecimento é a origem; não crie cópia de dado nem segundo cadastro.
5. Situação sempre como Rascunho, Publicado ou Encerrado (`publication-status.ts`). Não invente rótulos.
6. Onde há rascunho, ofereça Salvar e publicar e Salvar como rascunho. Publicação em lote reutiliza a ação existente e nunca decide notificação por padrão.
7. Navegação não concede permissão: cada página e ação mantém a verificação no servidor.
8. Telas novas usam as classes de `components/gestao-ui.ts`.
9. Antes de concluir, rode `npx tsc --noEmit -p .`, `npx eslint` e `TZ=UTC npx vitest run` em `apps/web`, atualize o documento 29 se uma norma mudar e diga na resposta se `docs/legal/` precisou ser atualizado.
10. Em documentos e textos criados, não use travessão (em ou en dash) como pontuação; separe orações com vírgula.
11. Um só padrão (documento 41): ao criar tela, peça ou regra que substitui outra, converta todos os usos e retire a antiga na mesma entrega, com o endereço antigo levando ao novo. Não apague dado real sem autorização de Luís.
12. Coleção nova do banco entra em `COLECOES_DO_BACKUP` ou em `FORA_DO_BACKUP`, com o motivo (`app/api/cron/daily-backup/colecoes-do-backup.ts`).
