# 34 · Legado da família e Legado da Loja

Pedido de Luís em 21/12/2026 ("Vamos desenhar o legado, interligando os irmãos"), com as 15 escolhas "tudo como sugerido", a regra dos laços ajustada ("Pode ajustar") e a prévia de 5 telas aprovada ("Pode construir"). Lema: "Fortalecendo Laços, Construindo o Futuro".

## O que foi reaproveitado

O banco do módulo Família e Legado (`modules/family-legacy`) já existia: `familyPersons`, `familyRelationships`, `personFraternalRecords` e `deriveKinships` (avô, neto, tio, primo, sogro, genro e cunhado calculados pela cadeia). O editor antigo ficou sem tela desde a ficha única (20/12/2026); agora o cadastro mora no Editar perfil do Portal.

## Telas

- **Editar perfil, "Legado da família"** (`editar-perfil/legado-familia-editor.tsx`, logo após a seção 5): lista da rede com a situação de cada laço e Excluir; "Laços que outros Irmãos informaram" com Confirmar e Excluir laço; "Acrescentar parente" com Quem é, De quem, Irmão da Loja ou de fora, aviso "é a mesma pessoa?", sexo (quando a escolha não diz), datas, cidade, foto, vínculo maçônico, quem vê e a segunda confirmação ("Confirmo" ou "Voltar e corrigir").
- **Perfil, aba "Família e Legado"** (`familia-legado-painel.tsx`): grupos Ascendentes, Cônjuge, Descendentes, Irmãos e Outros; marcas Irmão da Loja, vínculo maçônico, In Memoriam, "Informado por" e "Confirmado pelos dois"; Parentes na Loja; Filiação maçônica; pop-up padronizado para quem é de fora.
- **Ver a árvore** (`/portal/arvore/[memberId]`): uma linha por geração.
- **Legado da Loja** (`/portal/legado`, menu Irmãos): famílias com mais de um Irmão, gerações de maçons, padrinhos e afilhados, busca de parentes.
- **Comunidade:** a busca mostra também familiares de fora ("Familiares no Legado").
- **Secretaria:** no perfil do Irmão, quem tem `member:update` vê todos os laços, até os excluídos, e pode remover.

## Regras dos laços

1. Segunda confirmação de quem cadastra antes de gravar.
2. Laço entre Irmãos vale na hora (`pending`, mostrado como "Informado por").
3. O Irmão citado recebe notificação só para ele (`irmaoAAvisarDoLaco`, `regras-de-aviso.ts`) e confirma (`confirmed`) ou exclui.
4. Quem cadastrou, o Irmão citado e quem gerencia o familiar excluem a qualquer momento (`SoftDeleteFamilyRelationshipUseCase`). Exclusão pelo Irmão citado grava `declined`: some dos perfis e o mesmo laço não pode ser recadastrado (`DECLINED_MESSAGE`); só a Secretaria remove o registro (`asSecretaria`).
5. Falecido não exclui; correção por quem cadastrou ou pela Secretaria.
6. Sem confirmação automática por prazo.
7. Padrinho e afilhado (`sponsor_of`) só entre dois Irmãos; não entra na cadeia de parentesco.

## Visibilidade

Laço e pessoa precisam estar em `members` ou `archive`; o Irmão com `familiaVisivelIrmaos === false` não mostra a família aos outros; menor de idade nunca aparece aos outros Irmãos; nada vai ao site público. O rótulo usa `genderizeKinshipLabel` com o `sexo` do familiar.

## Próximos passos (fases aprovadas)

Fase 2, Memória em portas no Portal novo; fase 3, Constelação refeita e com laços de família; fase 4, Coleções, Exposições e Contribuir.

## Atualização de 30/12/2026: página da pessoa e elos de ligação

- Todo familiar tem página própria: `/comunidade/pessoa/[personId]` (`carregar-pessoa.ts` aplica a visibilidade no servidor). Use sempre `hrefDaPessoa(kind, id)` para criar o link de um Irmão ou familiar.
- Homônimos: `nomesParecidos` e `nascimentosIncompativeis` só geram sugestão. `DecideFamilyPersonLinkUseCase` grava a decisão (mesma pessoa, outra pessoa, desfazer), por quem cadastrou, pelo Irmão apontado ou pela Secretaria. Cadastros nunca são juntados.
- Paramaçônicas: `vinculos-paramaconicos.tsx` reúne os integrantes de cada entidade e os vínculos da pessoa, com os cargos e o link da entidade.
- A Secretaria registra parente, foto e vínculo em nome da Loja (`sourceKind: lodge_record`).
