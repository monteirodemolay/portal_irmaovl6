# 26 — Página pública pelo Portal do Irmão (Wix como reserva e arquivos)

Decisão de Luís (15/12/2026): página inicial nova baseada no que já existe,
entrando pelo Portal do Irmão, sem ficar no sistema do Wix. O vl6.com.br
atual **não** sai do ar nesta etapa: fica como reserva e banco de arquivos
até Luís aprovar o corte de domínio. Nada foi apagado no Wix.

## O que entrou

- `/` com sessão continua indo ao painel; sem sessão vai para `/inicio`.
- `/inicio` — página pública servida pelo Portal: hero institucional com
  brasão oficial intacto, Gestão vigente e Venerável Mestre, Palavra mais
  recente, Notícias, agenda pública e galeria aprovada. Fácil no celular,
  sem corte lateral.
- `/inicio/noticias` e `/inicio/noticias/[slug]` — Mais notícias e leitura
  pública, separadas da Palavra.
- `/inicio/palavra-do-veneravel` e `/inicio/palavra-do-veneravel/[slug]` —
  Palavras anteriores e leitura pública.
- `/inicio/gestoes` — entrada única: Gestão atual e Galeria de Honra dos
  Ex-Veneráveis (31/12/2026, seção no fim). No privado, a mesma história continua em `/acervo/gestoes`.
- `/inicio/a-maconaria` — correspondente de `/amaconaria` do site atual.
- `/api/public-media/[id]` — binário anônimo só de foto do Acervo marcada
  `publico` e `publicado`; qualquer outro caso responde 404.

## Fontes privadas que alimentam o público (lista branca)

| Bloco público  | Fonte no banco do Portal                              | Campos que saem                                                                 |
| -------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------- |
| Hero/Gestão    | Tenant + branding + BoardTerm vigente + cargos        | nome da Loja, brasão, nome da Gestão, Venerável e diretoria só com nome e cargo |
| Palavra        | News publicada, categoria Palavra do Venerável        | título, subtítulo, slug, capa https, data, texto público                        |
| Notícias       | News publicada, Notícias ou Notícias VL6 (importadas) | idem, editoria separada                                                         |
| Agenda pública | Event futuro `nivelAcesso=publico`, nunca Sessão      | título, data, local, descrição curta, capa https                                |
| Galeria        | ArchiveMedia foto `accessLevel=publico` + `publicado` | legenda, texto alternativo, binário pelo proxy público                          |
| Gestões        | BoardTerm + cargos de todas as Gestões                | nome, período, ex-Venerável, diretoria e comissões com nome, cargo e foto       |

Nunca saem: dados de Irmãos além de nome/cargo público, cartas,
conhecimento restrito, administração, avisos internos, comentários,
metadados/EXIF, acervo não aprovado e arquivos sem marcação pública.
`FileAsset` e `GalleryAlbum` não têm nível de acesso público próprio,
por isso **não** alimentam a página pública automaticamente — ligar
arquivos/galeria de álbuns exige antes uma marcação pública explícita
nesses cadastros. O lema da Gestão também não está no banco; a página usa
o mesmo texto institucional já usado no Início privado.

## Mapa de vínculos com o Wix atual (conferido em 15/12/2026)

Inventário lido pela API do Wix, sem alterar nada: **45 posts publicados**
— categoria Notícias com 26, Palavra do Venerável com 18 e a Palavra de
09/11/2026 fora de categoria (reconhecida pelo título/slug, como na
importação). Coleções CMS existentes: `eventos`, `albuns`,
`AcervoDigital`, `arquivos`, `downloads`, `categorias`, além das vazias
`AgendaPublica`/`GaleriaPublica` e `AniversariantesPublicos` desligada.

| Endereço atual (Wix)                    | Correspondente no Portal                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `/`                                     | `/inicio`                                                                                  |
| `/blog/categories/notícias`             | `/inicio/noticias`                                                                         |
| `/blog/categories/palavra-do-veneravel` | `/inicio/palavra-do-veneravel`                                                             |
| `/post/<slug>` (45 posts)               | `/inicio/noticias/<slug>` ou `/inicio/palavra-do-veneravel/<slug>`                         |
| `/amaconaria`                           | `/inicio/a-maconaria`                                                                      |
| Agenda/galeria/arquivos (coleções CMS)  | blocos de agenda pública e galeria aprovada em `/inicio`, alimentados pelo banco do Portal |
| Área do Irmão                           | `/login` → painel do Portal                                                                |

Redirecionamentos equivalentes já estão no `next.config.ts` deste app
(`/post/:slug`, `/blog`, categorias e `/amaconaria`). Eles só passam a
valer para o público quando o domínio apontar para o Portal.

## Wix apenas como banco de arquivos/mídia: avaliação

Tecnicamente dá para importar mídia para o Wix pela Media API (é o que a
sincronização atual já faz para capas e galerias do blog), mas **não
recomendo** transformar o Wix no banco de arquivos do Portal:

- o Portal já guarda binários no Vercel Blob, com proxy autenticado para
  o que é interno; mover para o Wix criaria um segundo arquivo para
  manter, com cota e plano do Wix no caminho;
- mídia do Wix é pensada para exibição pública no site, sem o controle
  de acesso por nível que o Acervo exige;
- o que já está no Wix (fotos dos posts antigos, pasta da
  Confraternização 2026 e demais arquivos do site) continua lá como
  reserva e fonte das URLs legadas, sem apagar nada.

Caminho recomendado: Portal como sistema principal e arquivo principal;
Wix como espelho público e reserva até o corte. Depois do corte aprovado,
o Wix pode ser mantido só como arquivo/reserva ou encerrado por decisão
de Luís.

## Corte de domínio (decisão pendente de Luís)

1. Conferir `/inicio` em produção (portal.vl6.com.br) no celular.
2. Decidir apontar `www.vl6.com.br` para o Portal na Vercel e ajustar o
   tenant/domínio cadastrado; manter o Wix no ar em endereço reserva.
3. Conferir redirecionamentos dos 45 posts e das categorias com o domínio
   já no Portal, e só então decidir o destino final do Wix.

## Visual igual ao vl6.com.br (16/12/2026)

A pedido de Luís, o `/inicio` e o menu lateral foram refeitos a partir dos prints do site atual: topo escuro com menu hambúrguer, logo Portal VL6 e brasões da Loja e da GLEG; foto do Templo com a curva dourada e o selo da Gestão 2026/2027; faixa de jurisdição; "Acontece na Verdadeira Luz" com duas notícias por página; banner da Palavra do Venerável; Instagram; rodapé "Fique conectado".

- Imagens originais do Wix copiadas para `apps/web/public/inicio/`, sem redesenho.
- Fontes Raleway e EB Garamond (as mesmas do Wix), carregadas só em `/inicio`.
- História, A Maçonaria, Ex-Veneráveis e Contato com o texto do site atual, em `modules/public-home/lib/institutional-content.ts`, sem leitura do Firestore. Linha do Tempo usa os marcos da própria História, porque a página do Wix está vazia.
- Endereços antigos `/historia`, `/exveneraveis`, `/linhadotempo` e `/contact-5` redirecionam para as páginas novas.
- Contato sem formulário: não coleta dado pessoal novo no Portal, por isso `docs/legal/` não muda.

## Modelo do Claude em /inicio (16/12/2026)

A pedido de Luís, `/inicio` e as subpáginas públicas foram refeitos no
modelo do Claude (creme `#f7f4ec`, azul `#13234f`, dourado `#9a7424`,
Cormorant Garamond + Manrope, menu de 9 itens, container queries de
1080px e 760px), adaptados aos dados existentes, sem descaracterizar
brasões e selo. Escopo estrito: só `apps/web/src/app/inicio/**` e
`apps/web/src/modules/public-home/**`. Login, painel, administração,
banco, Blob principal, domínio e Wix atual não foram alterados, e
nenhuma funcionalidade pública foi excluída: agenda só de eventos
públicos (Sessão nunca sai), galeria aprovada, Gestões anteriores em
`/inicio/gestoes` e leitura de Notícias e Palavra continuam.

Novidades dentro do escopo: Gestão singular em `/inicio/gestao` com
todos os cargos e foto oficial só quando já pública no CDN do Wix
(doc 27, `static.wixstatic.com`); entidades paramaçônicas com página
própria em `/inicio/paramaconicas` (DeMolay `@caprioverde350`, Filhas
de Jó `@bethel08go`, logos originais ainda faltam e não foram
redesenhados); filtros de Notícias por assunto classificado do título
e resumo já públicos; vídeo da Palavra só quando o endereço do Reels
ou YouTube já está no texto publicado; WhatsApp público
(64) 99284-0747; formulário de contato preparado, mas desativado e
sem destino, sem coletar nem enviar nada; letreiro do Instagram com
fotos públicas já existentes, sem feed automático nem API nova.

Mídia segue o doc 27: nenhum arquivo novo foi enviado ao Blob nem ao
Wix nesta etapa, nenhum binário entrou no repositório e o público só
referencia arquivos já existentes em `public/inicio`, o proxy
`/api/public-media` da galeria aprovada e URLs https do CDN do Wix.
Pasta restrita, `storageKey` e `fileId` de arquivo restrito nunca
aparecem no HTML público. Cache e limites anti-cota foram mantidos
(Data Cache de 10 minutos, memória de instância, blocos isolados e
fallback institucional), com as chaves subindo para `v2` pela foto
oficial na lista branca.

`docs/legal/` não foi alterado: não há coleta nova de dado pessoal,
novo compartilhamento nem mudança de retenção ou permissão. O
formulário não envia, o Instagram é só link e letreiro de fotos já
públicas, e o compartilhar sai apenas por ação de quem lê, com o
endereço público da página.

## Gestão completa e Gestões Passadas (16/12/2026, tarde)

Sem retirar o que já estava bom em `/inicio/gestao` (lema, selo, Luzes
e demais cargos com foto oficial, na referência
`vl6.com.br/cópia-a-loja`), só acréscimos dentro do mesmo escopo:
comissões cadastradas da Gestão (`Committee.listByGestao`, só nome,
descrição do cadastro e nome dos membros; comissão sem membro
resolvido não aparece, e cargo/comissão sem cadastro nunca é
inventado) e caminho natural de memória para as Gestões anteriores,
sem botão artificial. Cada Gestão cadastrada ganhou página própria
pelo ano em `/inicio/gestoes/[slug]` (ex.: `2026-2027`), com logo,
cargos e comissões do cadastro dela e Palavra, Notícias e eventos
públicos conforme início e fim do Cadastro de Gestões — seção sem
informação não aparece. Sessão fechada continua nunca saindo no
público. Cache das Gestões subiu para `v3` e o da home para `v5`
pelo novo formato; eventos do período têm cache próprio de 10
minutos. Login, painel, administração, banco, Blob, domínio e Wix
intocados.

## Gestões, Comissões e Galeria de Honra (31/12/2026)

Desenho aprovado por Luís. As listas de Gestões e de Ex-Veneráveis
mostravam as mesmas pessoas em cinco páginas; agora há um caminho só:

- `/inicio/gestoes`: Gestão atual no alto e, em `#galeria-de-honra`, os
  Ex-Veneráveis em linha do tempo por década, com o fio dourado, a foto ao
  lado do nome e busca. Tocar no Irmão abre a ficha dele em pop-up. É o
  único item do menu para o assunto.
- `/inicio/gestao`: a Gestão atual, com Luzes, Administração, Comissões e
  o que aconteceu no período.
- `/inicio/ex-veneraveis/<nome>`: página do Ex-Venerável, com a mesma
  ficha do pop-up (`ExVeneravelTopo` e `ExVeneravelFicha`) e, abaixo, o que
  mais houver da Gestão: Palavra, notícias e eventos. O
  pop-up usa este mesmo endereço, para compartilhar, recarregar e voltar.
- `/inicio/ex-veneraveis` leva à Galeria e `/inicio/gestoes/<ano>` leva à
  Gestão dentro da página de quem a conduziu. Nenhum endereço antigo se
  perdeu.

Regras:

1. Retrato público só pela peça `FotoPublica`: foto do perfil com o
   enquadramento salvo ou, sem foto ou com arquivo quebrado, as iniciais.
   Nunca brasão no lugar do rosto.
   Na Galeria de Honra e na página do Ex-Venerável, o retrato aparece
   inteiro, em 3 por 4 e sem ampliação, para não cortar a cabeça; no
   celular, ao lado do nome.
2. Cargos, Comissões e matérias de uma Gestão só pelas peças de
   `public-gestao.tsx`, iguais na Gestão atual e nas anteriores.
3. Nas Comissões, ordem alfabética e o mesmo tamanho para todos.
   Bibliotecário, Historiador e Museólogo ficam juntos em "Memória e
   Cultura" (`comissoes-publicas.ts`).
4. Toda ação que troca foto, enquadramento ou nome do Irmão chama
   `invalidarSitePublico('gestoes')`. Sem isso, o site ficava até 6 horas
   com o endereço da foto anterior, que já tinha ido para a lixeira do Wix
   e aparecia quebrada.
5. Na ficha do Ex-Venerável, a Gestão usa o mesmo quadro da Gestão atual
   (`PublicGestaoAdministracao`): Luzes, Administração e Comissões, com o
   que estiver no cadastro dela. O Vigilante que também foi Venerável leva
   à ficha dele. A trajetória é montada com as Luzes já públicas de cada
   Gestão e some quando só repetiria o Veneralato.
6. A biografia vem primeiro e aberta, na ordem do desenho aprovado em
   31/12/2026: quem é, marcos da Gestão, trajetória, títulos, homenagem da
   Loja e o que vem do perfil. Sem biografia publicada, o convite a
   contribuir fica fechado e só o Irmão logado o vê.
7. Irmão vivo: só aparece o bloco ligado, depois de "Autorizar e publicar".
   Irmão falecido: a trajetória do cadastro fica aberta mesmo sem biografia,
   sem nomes de familiares (`public-biography-view.ts`).
8. O Venerável em exercício tem página igual, com a Gestão e o lema no
   alto, ligada ao nome dele na Gestão atual. Só entra na Galeria de Honra
   quem já concluiu uma Gestão.
9. Notícia não entra sozinha na biografia: só a marcada na pergunta "Entra
   em alguma biografia?" (`News.biografiaDe`).
10. `biografias-iniciais.ts` guarda os textos que a Loja escreveu antes de
    existirem no Portal. Biografia salva no Portal sempre prevalece; biografia
    nova se escreve no Portal, não nesse arquivo.
11. O Irmão Severino Maurício da Costa consta na História como Venerável na
    interrupção de 19/10/1953, mas a nominata da Secretaria registra só o
    Irmão Olinto Pereira de Castro de 1947 a 1953. Fica fora da Galeria até
    haver ata ou documento com o período; não se inventa Gestão.
