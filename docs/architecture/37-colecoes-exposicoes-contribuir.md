# 37. Coleções, Exposições e Contribuir no Portal

Data: 21/12/2026. Prévia aprovada por Luís em 21/12/2026 ("Construir"). **Em vigor.** Fase 4 do plano dos documentos 34 a 36.

## O que mudou

- **Coleções e Exposições** (`/portal/memoria/colecoes`): exposições publicadas (`listPublishedArchiveExhibitions`) e coleções publicadas (`listPublishedArchiveCollections`), com chamada para Contribuir.
- **Exposição** (`/memoria/colecoes/exposicao/[slug]`): partes com texto e itens do Acervo resolvidos por `resolveArchiveItem`, com as regras de acesso da sessão.
- **Coleção** (`/memoria/colecoes/colecao/[slug]`): itens em grade. As coleções tinham saído da área do Irmão (o endereço antigo levava a Descobrir); voltam, só as publicadas pela Gestão.
- **Contribuir** (`/portal/contribuir`): a página do Portal passa a oferecer as duas formas: fotos de um evento (direto no álbum, como antes) e documento, vídeo ou lembrança (`ArchiveContributionForm`, mesmo envio da tela antiga). Minhas contribuições lista as duas.
- Endereços antigos (`next.config.ts`, `ACERVO_PARA_MEMORIA`): `/acervo/exposicoes`, `/acervo/exposicoes/[slug]`, `/acervo/colecoes`, `/acervo/colecoes/[slug]`, `/acervo/contribuir`, `/acervo/descobrir` e `/acervo/pesquisar` abrem as páginas novas. Descobrir e Pesquisar estão na própria Memória da Loja (Chegou recentemente e a busca, que aceita `q`).
- A porta Coleções e Exposições da Memória deixa de ser "em breve".

## Regras

- Montar exposições e coleções continua na Gestão (`/admin/acervo/exposicoes` e `/admin/acervo/colecoes`); só o publicado aparece.
- Sem dado novo, finalidade nova nem mudança de quem acessa dado pessoal; `docs/legal/` não precisou mudar.
