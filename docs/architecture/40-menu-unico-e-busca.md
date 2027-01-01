# 40. Menu único e busca com lupa

Data: 28/12/2026. Pedido de Luís: um "buscar" com lupa no menu, sem estragar o que já existe, e um só menu em todas as páginas.

## Menu

- O topo é sempre `SiteHeader` (`modules/public-home/components`). As cascas só o encaixam: `PublicShell` (Site), `admin/novo/layout.tsx` (Portal), `casca-nova.tsx` (telas antigas do Portal), `casca-gestao.tsx` (Gestão VL6) e `casca-avulsa.tsx` (login, pedir acesso, termos, Portal em aprimoramento, link de presença, página não encontrada e Painel da Plataforma).
- Os itens do Site ficam iguais para todos. Com login entram, no fim, o grupo do Portal (`portal-menu.ts`) e o grupo Gestão, com Publicar e os módulos de `buildGestaoAreas`. Desde 01/01/2027 o grupo do Portal são os módulos do documento 41: toca no nome e abre ali mesmo o que há dentro, um por vez; módulo de uma tela só leva direto a ela. Quem monta é o servidor, em `site-session.ts`, já filtrado por permissão.
- Nas telas da Gestão e da Plataforma, o menu abre já rolado até o grupo Gestão.
- Sem menu ficam só os projetores da Cripta, por serem tela de cerimônia, e a página "Você está offline", que é guardada no aparelho e não pode levar nome nem foto.

## Busca

- A lupa fica ao lado do Menu e abre um painel abaixo do topo. Menu e busca nunca ficam abertos juntos.
- Páginas aparecem na hora, sem servidor. A partir de 3 letras, `GET /busca-do-site` responde notícias e Palavra e, com login, Irmãos, agenda, Biblioteca e Memória e telas da Gestão.
- O endereço fica fora de `/api` porque o middleware não passa por lá, e é ele que identifica a Loja no www.
- Sem login, só matérias de categoria pública, por título, subtítulo e data. O corpo não entra na busca, porque pode ser a versão completa, que o Site não mostra.
- Com login vale a trava do Portal (`getCurrentSession`) e cada fonte exige a permissão da própria tela. A busca não abre nada que o Irmão já não pudesse abrir.
- Cota do banco: as listas ficam guardadas por 10 minutos em cada instância (`memoria-curta.ts`), e a digitação espera uma pausa curta. Cadastro novo pode levar até 10 minutos para aparecer.

## Norma

Não se cria outro menu. Tela nova entra numa das cascas acima; atalho novo entra em `portal-menu.ts` ou em `ADMIN_TOOLS`. Teste: `menu-unico.test.ts`.

## Termos de Uso e Política de Privacidade

Sem mudança de texto: a busca só reúne o que cada um já via, não guarda o termo digitado e não cria dado, terceiro nem prazo novo. Registro em `docs/legal/04-sistema-de-versionamento.md`. Não exige novo aceite.

## Nome da Loja no topo (28/12/2026)

Ao lado do brasão, em todas as telas, o nome aparece em duas linhas: "Loja Maçônica" menor em cima e "Verdadeira Luz nº 06" grande embaixo. O nome nunca é cortado; nas telas de 320 px com login, a segunda linha quebra.
