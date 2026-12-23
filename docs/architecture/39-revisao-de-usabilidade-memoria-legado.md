# 39. Revisão de usabilidade da Memória, da Constelação e do Legado

Em 23/12/2026, a pedido de Luís, o Portal foi navegado três vezes (computador, Perfil e Legado, e tamanho de celular) para conferir se as fases 1 a 4 ficaram fáceis de usar, se o Legado aparecia repetido e o que precisava de ajuste. Nada mudou no visual do site; as correções abaixo só ligam, limpam ou consertam.

## Fotos das Notícias na Memória

"Chegou recentemente" e Fotos e vídeos só mostravam fotos que já tinham sido copiadas para o Acervo de um Evento da agenda. Notícia sem evento ligado, ou com a cópia ainda pendente, ficava de fora: a mais nova era de 03/11/2026, embora houvesse matérias com galeria em novembro e dezembro.

1. `modules/archive/lib/albuns-de-noticias.ts` lê as Notícias publicadas (fora a Palavra do Venerável) e transforma em álbum a que tem pelo menos 3 fotos no texto (`MINIMO_FOTOS_ALBUM_NOTICIA`). A lista é pública, fica no Data Cache com as etiquetas de Notícias e do Acervo do Portal e renova a cada 6 horas.
2. `loadMemoriaAlbuns` junta esses álbuns aos de Evento, sem repetir: a Notícia cujo Evento já tem álbum, ou de mesmo título, não entra de novo.
3. O álbum abre em `memoria/fotos/noticia/[slug]`, com o mesmo visualizador dos álbuns de Evento e o link "Ler a notícia".
4. `fotosDaNoticia` junta as variantes do Wix da mesma foto e pede a versão de até 1600 px, para não baixar a miniatura borrada nem o original pesado no celular.

## Correções de tela

1. Perfil do Irmão: no computador o nome ficava atrás da capa azul. Só a foto sobe sobre a capa; o nome fica abaixo, no claro.
2. Aba Família e Legado: saiu a lista "Parentes na Loja", que repetia em botões os mesmos Irmãos dos cartões. A contagem segue no topo.
3. Legado da Loja: a caixa de busca tinha uma faixa cinza sobre a capa (fundo semitransparente); agora é branca. No fim da página há os links "Cadastrar a minha família" e "Ver as ligações na Constelação".
4. Constelação, Ligações: a cerimônia mostrava o tipo duas vezes ("Iniciação · Iniciação · 2025") ou o tipo errado quando o mesmo evento teve duas cerimônias. O evento guarda só o ano; o tipo vem da ligação de cada Irmão.
5. Pessoas: a entrada abre "Em destaque" (administração atual e In Memoriam) e não repete logo de cara a lista de A a Z da Comunidade, que fica no filtro "Todos de A a Z" e na busca.
6. Coleções e Exposições: sem nada publicado, aparece um só aviso, e quem monta coleções e exposições vê o caminho para a tela de montagem.
7. Campos de busca da Memória e da Constelação ganharam largura mínima, para o texto não ficar cortado no celular.
8. Menu: "Contribuir com fotos" virou "Contribuir" (fotos e documentos), e a Memória da Loja passou a citar a Constelação.

## Onde o Legado aparece

Cada lugar tem um papel, sem repetir conteúdo:

1. Editar perfil, seção Legado da família: onde o Irmão cadastra e exclui laços.
2. Perfil, aba Família e Legado: a família de um Irmão.
3. Legado da Loja: as famílias e os padrinhos da Loja inteira, com busca de parentes.
4. Árvore: a família de um Irmão em gerações.
5. Constelação: as ligações de família junto com gestões, padrinhos e cerimônias, e o caminho entre dois Irmãos.
