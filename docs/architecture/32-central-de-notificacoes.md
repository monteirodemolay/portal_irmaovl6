# 32 · Central de Notificações enxuta

Pedido de Luís em 21/12/2026 ("Faça como uma central de notificações mesmo. Abriu ela, já apaga as notificações, sem abri-las"), com as 12 sugestões aprovadas ("Tudo como sugerido") e a prévia aprovada ("Aprovo").

## Tela

- **Endereço único:** `www.vl6.com.br/portal/avisos` (rota `app/admin/novo/teste-irmao/avisos`). `/avisos` e `portal.vl6.com.br/avisos` levam para lá.
- **Abriu, ficou lido:** ao abrir, `markAllNotificationsAsReadAction` marca as não lidas e o sino zera. A lista fica como chegou nesta visita (estado local), para "Novas" não pular de grupo quando o servidor revalida.
- **Grupos:** Para confirmar (exige ciência, fixo no topo até "Estou ciente"), Novas (não lidas até esta abertura), Avisos da Loja em vigor (Aviso oficial ativo que não chegou como notificação, como na tela anterior), Já vistas (mais apagadas).
- **Some sozinha:** a lida sai 15 dias depois da leitura (`expiresAtAfterSeen`, `READ_NOTIFICATION_RETENTION_DAYS`); a que espera ciência mantém o prazo até a confirmação. O job diário arquiva o que venceu e apaga 7 dias depois.
- **Sino:** `SinoNotificacoes`, ao lado da foto, no topo do Site (`site-topo.tsx`), no topo das telas antigas emolduradas (`menu-irmao.tsx`) e na casca antiga da Cripta no projetor. Só atalho com o número; sem painel suspenso.
- **Saíram:** Central antiga (abas, estrela, arquivar, marcar como não lida, busca, foto do topo), tela "Só o que importa", sino com painel, cartão de avisos do painel antigo e a escolha de E-mail, push, WhatsApp e Telegram (nunca enviaram nada; o gateway externo segue `NoopNotificationGateway`).

## O que avisa (regras em `modules/notification/lib/regras-de-aviso.ts`)

| Gatilho                                                                                                                                            | Para quem                    |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Aviso oficial com "Notificar os Irmãos"                                                                                                            | Todos os Irmãos ativos       |
| Termos ou Política com novo aceite                                                                                                                 | Todos, com ciência           |
| Mudança de data ou local e cancelamento de evento nos próximos 30 dias (`eventoNaJanelaDeAviso`)                                                   | Todos                        |
| "É hoje" só de Sessão ou evento de presença indispensável, nunca aniversário ou recesso (`eventoMereceLembreteDoDia`)                              | Todos                        |
| Biblioteca: liberado para retirar, recusado, atrasado (`situacaoDeEmprestimoAvisa`), prazo prorrogado, lembrete do Bibliotecário, reserva liberada | O Irmão do empréstimo        |
| VL6 Business: vaga nova, candidatura, atividade cadastrada pela Administração                                                                      | Quem tem currículo ou é dono |
| Comentário em notícia para moderar                                                                                                                 | `news:manage`                |
| Notícia do site que falhou na importação                                                                                                           | Quem publica notícias        |
| Notificação pessoal                                                                                                                                | Os escolhidos pela Gestão    |
| Cripta sem partes dos Guardiões; relatório mensal de Métricas (dia 1)                                                                              | Administração                |

**Não avisa mais:** evento novo (de qualquer tipo, e o aviso repetido para quem sincroniza o Google, `NotifyConnectedUsersOfNewVl6EventUseCase` removido), mudança em evento a mais de 30 dias, cada registro publicado no Acervo, notícia importada sem problema, empréstimo registrado ou devolvido no balcão e as demais mudanças de situação.

## Limpeza única

Na primeira execução de `/api/cron/notification-daily-tasks` depois da publicação, `limparAvisosCortadosUmaVez` apaga as notificações antigas dos tipos cortados (`notificacaoDeTipoCortado`, pelo título) e grava a marca `systemJobs/central-notificacoes-limpeza-2026-12` com a contagem. Nas execuções seguintes só lê a marca. O resultado sai no log do job (`limpezaCentral`).

## Normas

1. Gatilho novo de notificação só para o que pede ação ou atenção do Irmão. Publicar conteúdo não é motivo para avisar todos.
2. Regra de quem recebe fica em função pura de `regras-de-aviso.ts`, com teste.
3. Nada de canal externo na tela enquanto não houver envio de verdade.

## Termos de Uso e Política de Privacidade

Ajuste informativo, sem novo aceite: inventário (seção 3.6) e tabela de retenção da Política atualizados (lidas somem 15 dias depois da leitura). Registro em `docs/legal/04-sistema-de-versionamento.md`.
