# 27. Fotos e arquivos do Portal no Wix Media

Decisão de 16/12/2026, pedida por Luís: os envios novos do Portal do Irmão vão para o Wix Media (Gerenciador de Mídia do site www.vl6.com.br), em pastas organizadas por ano, mês e evento, para que nada fique solto.

## Por quê

- O Vercel Blob do plano Hobby foi suspenso por excesso de uso em 15/12/2026 (volta por volta de 14/01/2027). Sem ele, nenhum envio de foto funcionava.
- O site da Loja no Wix tem 50 GB de mídia, com 606 MB usados, e já guarda a maior parte das fotos da Loja.
- O Wix serve imagens e vídeos pelo próprio CDN (`static.wixstatic.com`), como o Blob fazia.

## Regra de pastas

Implementada em `packages/shared/src/storage/wix-media-folders.ts` (`buildWixMediaFolderPath`). Datas sempre no fuso de Brasília.

| Tipo de envio                                                | Pasta                                                      |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| Fotos de evento (Publicar, Acervo, contribuição dos Irmãos)  | `AAAA / MM - Mês / AAAA-MM-DD Nome do evento`              |
| Fotos de notícia                                             | `AAAA / MM - Mês / AAAA-MM-DD Título da notícia`           |
| Capa da Palavra do Venerável                                 | `AAAA / MM - Mês / AAAA-MM-DD Palavra do Venerável - Tema` |
| Envio do mês sem evento (capas de evento, galeria antiga)    | `AAAA / MM - Mês / Categoria`                              |
| Site, logos, brasões, Biblioteca, Guia de negócios           | `Institucional / Categoria`                                |
| Fotos de Irmãos e familiares, anexos de situação, documentos | `Portal do Irmão - Restrito / Categoria`                   |
| Backup diário (ZIP privado)                                  | `Portal do Irmão - Restrito / Backups`                     |

Exemplo: `2026 / 12 - Dezembro / 2026-12-11 Confraternização 2026`.

O Portal procura a pasta pelo nome antes de criar (sem diferenciar maiúsculas), então quem organiza à mão no Wix com o mesmo padrão não gera pastas duplicadas.

## Como funciona no código

- `PortalMediaStorage` (`packages/infra/src/wix/wix-media-storage-adapter.ts`, criado por `createMediaStorage()`) envia ao Wix quando existe `WIX_API_KEY` e ao Vercel Blob quando não existe. A chave do arquivo (`storageKey`) é `wix:<fileId>` no Wix e o caminho antigo no Blob; leitura e exclusão aceitam os dois formatos, então nada antigo quebra.
- Envio pelo servidor: gera a URL de envio (`generate-upload-url`) já com a pasta e manda o arquivo por `PUT`.
- Envio pelo navegador (fotos de notícia e capa da Palavra): `/api/conteudo/wix-upload-url` devolve a URL de envio e o navegador manda o arquivo direto ao Wix (`upload.wixmp.com` aceita CORS de `portal.vl6.com.br`), sem passar pelo teto de 4,5 MB da Vercel. Sem `WIX_API_KEY`, volta ao Blob.
- Fotos que já estão no Wix (`static.wixstatic.com/media/<id>`), como as das notícias importadas do vl6.com.br, não são copiadas: o Acervo e a publicação no blog reaproveitam o mesmo arquivo.
- Exclusão pelo Portal manda para a lixeira do Wix (recuperável), nunca exclusão permanente.
- Troca de foto de perfil (18/12/2026): a anterior só vai para a lixeira se estiver em `Fotos de perfil/<nome do Irmão>` (conferido pelo `parentFolderId`, sem criar pasta) e nenhum `members.fotoUrl` de outro Irmão, `familyPersons.fotoUrl` ou `mediaAssets.storageKey` usar o arquivo. Na dúvida, mantém.
- O backup diário vira um ZIP privado por dia. A URL pública de arquivo privado responde 403; só o servidor baixa, com link temporário de 60 minutos.

## O que continua no Vercel Blob

- Arquivos enviados até 15/12/2026 (leitura volta quando o Blob for liberado). Copiá-los para o Wix fica para depois da liberação.
- Vídeos e materiais do Conhecimento (`/api/conhecimento/upload`, armazenamento privado próprio) e as artes da Comunicação (`/api/comunicacao/blob-upload`). Vídeos grandes devem ir pelo YouTube, conforme Luís.

## Reorganização do que já está no Wix

As 28 pastas e os 107 arquivos soltos na raiz foram levantados em 16/12/2026. A prévia da mudança fica em `/mnt/project-files/wix-media-organizacao/previa-reorganizacao.md` (fora do repositório) e só é executada com aprovação de Luís. Mover não muda o endereço de nenhum arquivo, então o site não quebra. As pastas da Cripta (`Cripta — Temporário`, `cripta-ensaio`) e `Mobile Uploads` (do próprio Wix) não são mexidas.

## Religação dos arquivos do Blob suspenso (16/12/2026)

Os arquivos do Acervo e as fotos dos ex-Veneráveis tinham sido enviados primeiro ao Wix e depois importados no Portal, então já existem no Wix Media. A conferência foi feita assim:

- Acervo (`mediaAssets`): SHA-256 gravado no Portal comparado com o original no Wix. 246 de 272 arquivos são idênticos.
- Fotos de ex-Veneráveis (`members.fotoUrl`): 49 casadas pelo nome do arquivo na pasta `Institucional / Ex-Veneráveis` (12 do histórico da nominata e 37 do cadastro de Irmãos). Quem tem duas fotos no Wix (Moisés Vieira Clemente, Waldenir Ferreira Pinto, Ivan Damasceno, Deoclides Almeida da Silva, Orlando Bernardes da Silveira) recebeu a do primeiro veneralato; Evando e Gilson, a versão mais recente.

O mapa fica em `apps/web/src/lib/media/blob-to-wix-map.json` e a rotina `relinkBlobFilesToWix` roda dentro do cron `reconcile-news-archive`, sem cron novo. Ela é idempotente e só troca o apontamento (`provider: wix_media`, `storageKey: wix:<id>` ou `fotoUrl` do wixstatic); nada é copiado.

Ficam no Blob, para copiar quando ele voltar (~14/01/2027): 26 arquivos do Acervo (17 fotos da Independência 07/09, 5 da Iniciação 29/08, 2 da Elevação e os 2 convites em PDF da Iniciação e da Elevação), 2 fotos de perfil de Irmãos (Bruno Cesar Silva Pereira e Luís Eduardo Monteiro Lima), capas de 3 eventos, 10 imagens de cabeçalho do Portal e algumas artes de comunicação.
