# 30 · Site único: Portal do Irmão dentro do site oficial

Pedido e aprovação de Luís em 20/12/2026: "o mesmo site sem login e com login", com o Portal do Irmão no menu do site, passagem imperceptível e as telas atuais mantidas.

## Como fica

- **Sem login:** o site em www.vl6.com.br continua igual. "Portal do Irmão" (botão e item do menu) abre o login em pop-up na própria página, com a mesma autenticação de antes (Firebase, MFA quando ativado, recuperação por e-mail).
- **Com login (ajuste de Luís em 20/12/2026):** a mesma página, o mesmo topo e o mesmo menu, com todos os itens do site na mesma ordem e com os mesmos destinos. Ao final do menu, no mesmo formato, entram as áreas do Irmão; a foto do Irmão aparece à direita, com o número de avisos não lidos. No computador, com login, o topo deixa de acompanhar a rolagem, porque o menu fica mais longo.
- **Áreas acrescentadas** (`modules/public-home/lib/portal-menu.ts`), sob "Portal do Irmão · Ir∴ Nome": Início do Portal; Agenda e presença, Avisos, Palavra e Notícias; Comunidade, VL6 Business, Galeria de Honra; Biblioteca, Conhecimento, Memória da Loja, Contribuir com fotos; Meu perfil, Cartas, Conta e privacidade; Sair. Depois, sob "Gestão", só as portas que cada um tem permissão para abrir.
- **Telas do Portal do Irmão:** usam o mesmo topo (`SiteHeader`) e o mesmo rodapé (`PublicFooter`) do site.

- **Desde 28/12/2026** as telas antigas do Portal, a Gestão VL6, o Painel da Plataforma e as telas avulsas também usam este topo, agora com a lupa de busca (documento 40).

## Endereços

- No www, o Portal fica em `/portal` e `/portal/<área>`, servido pela rota atual `/admin/novo/teste-irmao/<área>` (reescrita no middleware). Quem abrir a rota antiga no www é levado ao endereço limpo.
- Área fechada sem login no www volta para `/?entrar=<destino>`: o pop-up abre sozinho e, depois do login, segue para o destino. `/login` no www faz o mesmo.
- `portal.vl6.com.br` continua funcionando com os mesmos endereços (links de presença, app instalado, links salvos). DNS não muda.

## Sessão

- No domínio vl6.com.br, o cookie `__vl6_session` passa a valer para `.vl6.com.br` (www e portal). Quem entrou antes da mudança tem o cookie movido para o domínio na primeira visita (marca `__vl6_sessao_dominio`), sem novo login. Sair apaga as duas formas do cookie.
- Fora do domínio (prévias da Vercel, desenvolvimento) o cookie continua restrito ao endereço.

## Prévia

Nas prévias da Vercel, abrir o endereço com `?como=www` faz a prévia se comportar como o www (e `?como=portal` volta ao normal). Só vale em hosts `.vercel.app` e `localhost`.
