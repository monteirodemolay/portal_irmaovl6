# 41. Um só padrão e módulos que conversam entre si

Data: 31/12/2026. Pedido de Luís: "Quero apenas um padrão. Nunca crie um padrão e deixe o antigo. Converta sempre. Elabore uma forma de fundir todos os sistemas em módulos e que eles conversem entre si" e "Eficiência em primeiro lugar. Usabilidade e Intuitividade também". **Em vigor.**

## Regra de conversão

Quem cria uma tela, peça ou regra nova que substitui outra converte tudo o que usava a antiga e retira a antiga na mesma entrega. O endereço antigo leva ao novo. Se a conversão depender de apagar dado real, a tela nova assume, a antiga sai do menu e a exclusão do dado espera a autorização de Luís.

## O padrão visual

| Peça                                         | Onde mora                                                                  |
| -------------------------------------------- | -------------------------------------------------------------------------- |
| Cores, letras, cantos                        | `app/globals.css`, no `body`. Nenhuma tela declara as suas                 |
| Título de tela                               | `.vl6-titulo-tela`. Em faixa azul, a cor clara é automática                |
| Título de bloco                              | `.vl6-section-title`                                                       |
| Tabela                                       | `.vl6-tabela`, com `data-rotulo` em cada célula. No celular vira cartão    |
| Botão, campo, cartão, selo, aba, aviso vazio | `@vl6/ui`                                                                  |
| Classes de cartão, link e texto              | `components/gestao-ui.ts`, usadas pela Gestão e pelo Portal                |
| Dourado em texto                             | `text-accent`: escuro no fundo claro, claro na faixa azul                  |
| Permissão e papel                            | `lib/auth/rotulos-permissao.ts`: nome em português, nunca o código interno |

- O Portal tem uma só aparência. O tema escuro saiu, porque as telas novas já não o seguiam. Continuam o tamanho do texto, o contraste e a redução de animações.
- Botão e campo com 36 px de altura no mínimo, texto com 11 px no mínimo.
- A Cripta e o Projetor conservam a cena própria da cerimônia.

`lib/arquitetura/um-so-padrao.test.ts` reprova tela com título fora do padrão, letra pequena, tema próprio ou dependência circular nova entre módulos.

## Telas que saíram

`/dashboard`, `/arquivos`, `/acervo` (lista, fotografias, audiovisual, documentos, linha do tempo, gestões, pessoas, constelação, exposições, coleções, contribuir, descobrir, pesquisar), lista de `/acervo/biblioteca`, lista de `/acervo/eventos`, `/irmaos/galeria-de-honra`, `/admin/publicacoes/novo`, `/admin/novo/evento` e `/admin/acervo/publicar` levam à tela nova pela lista `TELAS_UNIFICADAS` de `next.config.ts`. O menu lateral antigo e a gaveta da Agenda foram retirados.

### Junção de 01/01/2027: nove telas da Gestão viraram três

Aprovada por Luís com prévia de antes e depois.

| Saiu                                                                    | Ficou                                                                           |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `/admin/conteudo/aviso-topo` e `/admin/conteudo/notificacoes/nova`      | `/admin/conteudo/avisos`; em "Novo aviso", a pergunta "Quem vai receber?"       |
| `/admin/acervo/lixeira` e `/admin/acervo/biblioteca/lixeira`            | `/admin/lixeira`, com filtro. Não apaga para sempre                             |
| `/admin/cripta/manutencao`, `/demonstracao` e `/laboratorio`            | `/admin/cripta/ensaios`. Zerar só existe ali                                    |
| `/admin/pessoas/central` (e o nome "Central VL6" em telas e documentos) | Filtro "Perfil suspenso" da Comunidade; suspender fica na ficha, em Privacidade |

Tela que atende mais de uma permissão usa `requirePagePermission` com lista (basta uma) e mostra só a parte que cada permissão libera. Exclusão nova que possa ser desfeita entra na Lixeira única, nunca em lixeira própria do módulo.

`/noticias` e `/galeria` são desviadas dentro da própria página, nunca em `next.config.ts`: aquele desvio roda antes do middleware e vale também para www.vl6.com.br, onde esses endereços são do Site.

## Arquitetura: um monólito modular

O Portal é um só sistema, publicado de uma vez, dividido em módulos com fronteira. Não há motivo para vários sistemas separados: seria mais caro, mais lento e com dado repetido.

```text
Telas (Site, Portal, Gestão)          apps/web/src/app
        |
Módulos de tela                       apps/web/src/modules/<módulo>
        |
Regras de negócio (casos de uso)      packages/domain/src/modules/<módulo>
        |
Repositórios                          packages/infra
        |
Banco de dados
```

### Dez módulos para quem usa (01/01/2027)

Aprovados por Luís: Irmãos e Gestões, Agenda, Comunicação, Memória, Biblioteca, Conhecimento, VL6 Business, Paramaçônicas, Cripta e Administração. Os mesmos nomes, na mesma ordem, no menu do Irmão e na Gestão, por `lib/modulos/modulos-do-portal.ts`. No menu do Irmão, Minha conta ocupa o lugar de Administração. Assunto novo entra em um dos dez; não se cria módulo de tela sem aprovação. A tabela abaixo é outra coisa: diz qual parte do código é dona de cada dado.

### Um dono para cada dado

Os demais módulos leem ou pedem ao dono. Ninguém guarda cópia.

| Módulo       | É dono de                                                      | Entrega aos outros                      |
| ------------ | -------------------------------------------------------------- | --------------------------------------- |
| Irmãos       | cadastro, situação, formações, família, privacidade, honrarias | nome, foto, grau, situação (`memberId`) |
| Gestões      | períodos, cargos, comissões                                    | quem ocupa cada cargo (`boardTermId`)   |
| Agenda       | sessões, eventos, presença, locais                             | o acontecimento (`eventId`)             |
| Publicação   | notícias, avisos, Palavra, frases, artes, links                | o que está publicado, por `eventId`     |
| Memória      | fotos, vídeos, documentos, coleções, exposições                | álbum e documentos do acontecimento     |
| Biblioteca   | obras, exemplares, empréstimos                                 | situação do Irmão com a Biblioteca      |
| Conhecimento | formações por grau, progresso                                  | andamento de cada Irmão                 |
| VL6 Business | páginas de empresas, vagas, benefícios                         | vínculo do Irmão com a empresa          |
| Acesso       | contas, papéis, permissões                                     | quem pode o quê                         |
| Avisos       | notificações                                                   | entrega ao Irmão                        |
| Cripta       | cartas e guarda                                                | nada, por sigilo                        |

### Como os módulos conversam

1. **Pela chave.** `memberId`, `eventId`, `boardTermId` e `pageId` ligam os registros. Nome digitado não liga nada, por causa dos homônimos.
2. **Pelo contrato.** Um módulo pede ao outro por caso de uso ou carregador público (`packages/domain` e `modules/<módulo>/lib`), nunca lendo a coleção do outro direto.
3. **Pelo acontecimento.** Quando algo muda, o módulo dono anuncia uma vez e os interessados reagem. Exemplo: "Irmão passou a In Memoriam" tira das comemorações, encerra cargos e avisa a Biblioteca. Hoje cada ação chama os outros módulos por conta própria. A fase 3 reúne isso.

### Dependência em uma só direção

Acesso e Irmãos na base; Gestões e Agenda acima; Memória, Publicação, Biblioteca, Conhecimento e Business acima deles; telas no topo. Em 31/12/2026 havia 5 círculos entre módulos de tela e 7 entre regras. Os cinco de tela foram desfeitos. O que resta está listado no teste, e a lista só diminui.

## Fases

| Fase | Entrega                                                                                                                     | Situação                  |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| 1    | Um só visual, telas repetidas fundidas, código antigo fora, teste de guarda                                                 | Feita em 31/12/2026       |
| 2    | Uma só porta para publicar: juntar `/admin/publicacoes/novo`, `/admin/novo/evento` e `/admin/acervo/publicar` em um caminho | Feita em 31/12/2026       |
| 3    | Anúncio de acontecimentos entre módulos, com registro e repetição em caso de falha                                          | Depois da 2               |
| 4    | Cadastro do Irmão em um só registro: campos hoje repetidos em `members` e `memberCentralProfiles`                           | Exige cópia de segurança  |
| 5    | Exclusão dos Negócios antigos (os álbuns da Galeria não existiam mais)                                                      | Exige autorização de Luís |
| 6    | Desfazer os 7 círculos que restam entre regras de negócio e trocar o nome interno `/admin/novo/teste-irmao` por `/portal`   | Sem efeito visível        |

As etapas da organização dos módulos aprovadas em 01/01/2027 (cópia de segurança completa e dez módulos no menu e na Gestão) estão feitas. As telas repetidas da Gestão também se juntaram nessa data (abaixo). Unificar cadastros depende de desenho e aprovação próprios.

**Unificação dos dados.** Aprovada por Luís em 01/01/2027, em cinco assuntos e nesta ordem: contatos e redes, grau filosófico, fotos e documentos, trabalho e empresas, cunhada e filhos. Uma tela de conferência, já retirada, comparava os dois registros e só gravava o que a Administração confirmava. A primeira confirmação é ligar a cunhada da Fraternidade ao Irmão (`conjugeDeMemberId`), pedida por Luís em 01/01/2027: só com nome único nos dois lados, e sem mudar o resto da ficha. Regras: o que é igual, ou só existe no registro antigo, passa para o único; o que discorda é decidido pela Administração; nome igual não liga pessoas; o registro antigo fica guardado, e apagar exige outra autorização de Luís. Nenhuma união começa antes de conferida a cópia de segurança completa.

Primeiro assunto, contatos e redes (pronto em 01/01/2027, antecipado a pedido de Luís): Instagram, Facebook, LinkedIn e apresentação ficam no perfil (`memberCentralProfiles`), e o WhatsApp fica no contato do cadastro (`members.whatsapp`). A cópia completa foi feita e conferida antes da união. Cada dado unido entra em `members.dadosUnificados`, e a partir daí nenhuma tela lê o registro antigo. Toda leitura de contato passa por `contatosDoIrmao` (`packages/domain`); não escreva a reserva à mão. O Site mostra o Instagram do Venerável pelo mesmo registro, só de quem já o tinha no Site e enquanto ele deixar a rede visível no perfil. Grau e empresa usam a mesma marca.

Segundo e quarto assuntos, grau filosófico e trabalho (02/01/2027). O grau mora nas jornadas filosóficas (`philosophicalJourneys`): o lançamento da Secretaria vale mais, e o que o Irmão informa no perfil é uma jornada marcada `informadoPeloIrmao`, que ele troca ou retira. A empresa mora em Onde trabalhou (`historicoProfissional`), e a atual é a marcada como atual; o campo solto Empresa saiu do perfil, da ficha e do cadastro novo. Leia por `grauFilosoficoDasJornadas`, `grauInformadoPeloIrmao` e `empresaAtual`; não leia `members.grauFilosofico` nem `members.empresa` direto. Quem se aposentou ou faleceu tem a empresa do cadastro unida como trabalho anterior.

Terceiro assunto, fotos e documentos (02/01/2027): não havia álbum na Galeria nem documento em Arquivos fora dos livros, então nada precisou mudar de lugar. A tela antiga da Galeria saiu, e os endereços dela levam à Memória. A tela Documentos continua, porque é a única que recebe estatuto, regimento e formulário, que não pertencem a um acontecimento.

Quinto assunto, cunhada e filhos (02/01/2027). O registro único é o cadastro do Irmão (`conjugeNome`, `conjugeDataNascimento`, `filhos`), de onde já liam aniversários, perfil, relatórios e biografia. O desenho aprovado previa uma ficha por pessoa em Família e Legado; a conferência mostrou que nada discordava e que quase tudo só existia no cadastro, e criar centenas de fichas, muitas de menores, só repetiria o dado. A ficha em Família e Legado é opcional e guarda foto, história e laços. Nome e nascimento andam juntos por `SincronizarFamiliaDoIrmaoUseCase`: quem grava a cunhada, um filho ou a ficha deles chama esse caso de uso, e a integrante ligada na Fraternidade acompanha. O filho se liga à ficha por `familyPersonId`. Ficha privada não leva dado novo ao cadastro. `unir-familia.ts`, na rotina da cópia diária, é a passagem única que completa o que já existia, e sai depois de conferida.

A tela de conferência saiu em 02/01/2027, com contatos, grau, trabalho e acervo sem nada a unir nem a decidir, como Luís pediu. Retirar a tela não autoriza apagar o registro antigo, que continua guardado.

**Cópia de segurança.** Coleção nova entra em `COLECOES_DO_BACKUP` ou em `FORA_DO_BACKUP`, com o motivo (`api/cron/daily-backup/colecoes-do-backup.ts`). O teste reprova a que não estiver em nenhuma.

O documento 28 continua valendo para módulo futuro apartado.
