/**
 * Endereços definitivos de entrada do Portal do Irmão e da Gestão VL6
 * (itens 1, 11 e 17 da verificação de 18/12/2026).
 *
 * As telas novas ainda moram nas rotas de construção
 * (`/admin/novo/teste-irmao` e `/admin/novo`): mover a árvore agora
 * quebraria os links internos já salvos e colidiria com as demais
 * frentes de correção. Por isso o middleware redireciona (307, temporário)
 * o endereço limpo para a rota de construção, preservando subrota e
 * query. Os links antigos de construção continuam funcionando como
 * estão. Na virada definitiva, a árvore muda de lugar e estes redirects
 * somem; até lá, o endereço limpo é a porta oficial de entrada.
 *
 * `/gestao` NÃO é usado para a Gestão VL6: esse endereço já é a página
 * pública da Gestão vigente no Site (www.vl6.com.br/gestao) e o Site
 * público deslogado fica incólume. A Gestão fechada entra por
 * `/gestao-vl6`.
 *
 * Nada aqui destrava o Portal: quem não é Luís ou Dino continua caindo
 * no aviso de aprimoramento pela trava existente
 * (`portal-construction-lock.ts`, conferida no layout do clone e no
 * layout do membro).
 */
export const PORTAL_IRMAO_PATH = '/portal';
export const GESTAO_VL6_PATH = '/gestao-vl6';

export const PORTAL_IRMAO_CONSTRUCTION_PATH = '/admin/novo/teste-irmao';
export const GESTAO_VL6_CONSTRUCTION_PATH = '/admin/novo';

/** Link direto de publicação da Palavra, mantido como está no Portal. */
export const PALAVRA_PUBLICAR_PATH = '/palavra-do-veneravel/publicar';

/**
 * Botão Portal do Irmão do Site público: destino absoluto no Portal, já
 * com o retorno para as Boas-vindas novas depois do login. Sem sessão,
 * a pessoa só vê a tela de login; nenhum dado fechado vai para o HTML
 * público.
 */
export const PORTAL_LOGIN_HREF = `https://portal.vl6.com.br/login?redirect=${encodeURIComponent(
  PORTAL_IRMAO_PATH,
)}`;
