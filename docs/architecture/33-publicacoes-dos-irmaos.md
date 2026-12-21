# 33 · Publicações dos Irmãos e Perfil interligado

Pedido de Luís em 21/12/2026: "interligar as coisas" no Perfil do Irmão e criar um espaço de artigos, textos, poemas e produções, separando conhecimento maçônico de conhecimentos gerais, com o que vai ao site público e o que fica só no Portal. As 15 escolhas foram aprovadas como sugeridas e a prévia de 7 telas foi aprovada ("Pode construir").

## Publicações

- **Domínio:** `packages/domain/src/modules/member-publication` (entidade `MemberPublication`, regras puras em `lib/member-publication-rules.ts`, casos de uso em `use-cases/member-publication.use-cases.ts`). Coleção `memberPublications`, só pelo servidor (`firestore.rules`), com `withAudit`.
- **Estantes:** `maconico` (Conhecimento maçônico) e `geral` (Conhecimento geral). **Tipos:** Artigo, Peça de arquitetura, Estudo, Discurso ou palestra, Texto ou crônica, Poema, Livro ou capítulo publicado fora, Vídeo ou áudio, Outra produção. Temas em etiquetas livres.
- **Formato:** texto escrito no Portal, PDF anexo ou link externo (com ISBN ou DOI). O texto usa marcação simples (`## intertítulo`, `> citação`, `- lista`, `**negrito**`, `*itálico*`) e vira HTML só na exibição (`renderPublicationText`), sempre a partir do texto escapado: nenhum HTML do autor chega à página.
- **Arquivos:** PDF e capa vão ao Wix Media, pasta `Portal do Irmão - Restrito / Publicações dos Irmãos` (`/api/publicacoes/upload-url`). Só saem por `/api/publicacoes/[id]/arquivo` (`?tipo=capa` para a capa), que confere a mesma regra de quem vê e só busca arquivos no Wix Media ou no Blob da Loja. O endereço original não aparece na página.
- **Quem vê:** `site` (site público, depois do sim), `irmaos` (todos os Irmãos) ou `grau` (a partir de Aprendiz, Companheiro ou Mestre, com o grau do cadastro). O autor e a moderação veem também rascunhos e encerradas.
- **Situação:** Rascunho, Publicado ou Encerrado (norma 5 do documento 29). Tirar do ar = Encerrado; excluir = exclusão lógica.
- **Site:** o pedido entra na fila "Publicações para o site" (`/admin/conteudo/publicacoes-irmaos`, área Comunicação). Aprova o Venerável Mestre da Gestão vigente ou a Administração (`tenant:manage`, que o perfil do Venerável não tem). Até o sim, a publicação fica para os Irmãos. Texto alterado depois de aprovado volta para a fila (assinatura `hashAprovado`). Maçônico no site exige a declaração do autor de que não há conteúdo ritualístico reservado. Devolver exige motivo, que vai ao autor; a publicação volta para "Todos os Irmãos".
- **Quem lança:** o próprio Irmão (`memberCentral:update`); a Secretaria e a Administração (`memberCentral:manage`) lançam em nome de um Irmão (`/portal/publicacoes/nova?autor=<memberId>`) e tiram do ar.
- **Avisos:** nenhum aviso a todos (documento 32). Só o autor recebe notificação interna quando o site aprova ou devolve. As novas aparecem no cartão "Novas publicações" do Início do Portal.
- **Sem comentários nem curtidas** nesta fase.

## Telas

- Portal: `/portal/publicacoes` (estantes, filtro por tipo e busca), `/portal/publicacoes/[id]` (leitura), `/portal/publicacoes/minhas`, `/portal/publicacoes/nova`, `/portal/publicacoes/[id]/editar`. Menu: Estudo e memória.
- Gestão: `/admin/conteudo/publicacoes-irmaos` (fila, lançar em nome de um Irmão, todas). Cartão "Publicação de Irmão" em Nova publicação.
- Site: `/publicacoes` (no Portal, `/inicio/publicacoes`) e `/publicacoes/<slug>`, item "Produções dos Irmãos" no menu do site. O pop-up do Ex-Venerável lista as publicações aprovadas dele.

## Cota do Firestore

- Lista do Portal e cartão do Início: `publicacoesDaLoja` com `unstable_cache` de 1 hora, etiqueta `portal:publicacoes`.
- Site: `loadPublicPublications` com cache de 1 hora, etiqueta `public-home:publicacoes`.
- Salvar, decidir ou tirar do ar vence as duas etiquetas (`invalidarPublicacoes`).
- Consultas só de igualdade ou `array-contains` sozinho, sem índice composto novo.

## Perfil do Irmão interligado

O perfil novo de 20/12 tinha deixado de mostrar aos outros Irmãos o que o perfil antigo mostrava. Agora (`perfil-vinculos.tsx`, usado por Meu perfil e pelo perfil visto na Comunidade):

- **Memória** (nova seção): fotos do Acervo em que o Irmão está marcado (publicadas e fora do nível Administração), conforme a autorização de memória fotográfica dele; Constelação da Memória (`RelationsSection`); Palavras do Venerável que assinou; contribuições aprovadas ao Acervo.
- **Publicações** (nova seção), com contador no topo.
- **Caminho:** honrarias e títulos para todos os Irmãos (já estão na Galeria de Honra), comissões e paramaçônicas (cache de 1 hora por Loja).
- **Trabalho:** formação, competências e serviços, instituições e associações, conforme as autorizações que o Irmão já dá.
- **Biografia no site:** link para o pop-up quando a biografia pública está publicada.

O desenho do perfil continua aberto para o futuro "Legado da Loja" na seção Família, sem mudança agora.
