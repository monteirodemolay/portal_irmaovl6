import type { Role } from '@vl6/domain';

/**
 * Papel de fábrica `admin`/`super_admin`/`bibliotecario`, ou papel
 * customizado com alguma permissão além de leitura. Usado tanto pro gate de
 * `/admin/*` quanto pra decidir se a seção "Administração" aparece na
 * sidebar — nunca escondida só por CSS. `bibliotecario` entra nesta lista
 * (ao contrário de `paramaconica`/`membro`) porque, apesar de sistêmico,
 * tem uma permissão de escrita de verdade (`libraryItem:manage`) e precisa
 * mesmo do painel administrativo. Isso sozinho NÃO restringe a quê dentro
 * do `/admin` ele chega — ver `isAdminPathAllowed` logo abaixo, que fecha
 * essa outra metade do problema.
 */
export function isAdminTier(role: Role | null): boolean {
  if (!role) return false;
  if (role.sistemico) return ['admin', 'super_admin', 'bibliotecario'].includes(role.chave);
  return role.permissoes.some((permission) => !permission.endsWith(':read'));
}

/**
 * Papéis "administrativos restritos" (sistêmicos, mas fora de
 * `admin`/`super_admin`) só podem entrar nos prefixos de `/admin` listados
 * aqui — o resto do painel devolve 404 pra eles mesmo sendo admin-tier.
 *
 * Por quê isso não pode ficar só a cargo do `requirePagePermission` de cada
 * página, como o resto do RBAC: o Bibliotecário carrega todas as permissões
 * de leitura de `membro` (pra funcionar como Irmão normal no Portal — ver
 * `DEFAULT_ROLE_PERMISSIONS.bibliotecario`), e essas MESMAS chaves
 * (`member:read`, `boardTerm:read`, `event:read`, `announcement:read`,
 * `news:read`...) são o que destrava as seções "Pessoas & Loja" e
 * "Conteúdo" do painel administrativo (nav-items.tsx) — não dá pra tirar
 * essas permissões sem quebrar o Portal dele. Por isso o gate por caminho
 * aqui, além do gate por permissão de cada página.
 */
// Só os PREFIXOS DE SUBÁRVORE — nunca `/admin` puro aqui: como o teste
// abaixo usa `startsWith(prefix + '/')`, incluir `/admin` na lista liberaria
// literalmente qualquer rota administrativa (toda rota começa com
// `/admin/`), anulando a própria restrição. A raiz `/admin` (o dashboard)
// é tratada à parte, como igualdade exata, dentro da função.
const RESTRICTED_ADMIN_SUBTREES: Partial<Record<string, string[]>> = {
  // `/admin/novo` é a Gestão VL6 (Hoje e áreas): lista só destinos já
  // filtrados por permissão e por este mesmo gate de caminho.
  // `/admin/enviar` e `/admin/avancado` só redirecionam para a Gestão VL6.
  bibliotecario: [
    '/admin/novo',
    '/admin/acervo',
    // Lixeira única: a página mostra a ele só os livros.
    '/admin/lixeira',
    '/admin/configuracoes',
    '/admin/enviar',
    '/admin/avancado',
  ],
};

// Permissão pessoal de todo Irmão (editar o próprio perfil na Central).
// Ela é escrita, mas não é função de Gestão: um papel customizado montado
// sobre o conjunto de `membro` não vira administração só por carregá-la.
const PERSONAL_PERMISSIONS = new Set(['memberCentral:update']);

/**
 * Quem vê a porta da Gestão VL6 (`/admin/novo`) nos menus do Irmão e do
 * Site logado: administração da Loja, Bibliotecário (cuja função é a
 * Biblioteca administrativa) ou papel customizado com alguma permissão
 * de trabalho além de leitura e além da permissão pessoal acima. Ver a
 * Gestão não abre a Administração geral, que tem filtro próprio abaixo;
 * dentro da Gestão, cada ferramenta continua filtrada pela permissão dela.
 */
export function canSeeGestao(role: Role | null): boolean {
  if (!role) return false;
  if (role.sistemico) return ['admin', 'super_admin', 'bibliotecario'].includes(role.chave);
  return role.permissoes.some(
    (permission) => !permission.endsWith(':read') && !PERSONAL_PERMISSIONS.has(permission),
  );
}

/**
 * Quem vê e entra na Administração geral (conta teste em `/admin/novo/administracao`,
 * fila e tarefas da Loja inteira): só administração da Loja. Bibliotecário
 * e papel customizado com uma escrita qualquer (publicar notícia, cuidar
 * da Biblioteca, comunicação) não veem essa porta; o trabalho deles
 * continua acessível pela Gestão e pelos itens próprios de cada permissão.
 * Papel customizado só entra com `tenant:manage`, a permissão de
 * administrar a Loja, que é o que a fila geral pressupõe.
 */
export function canSeeAdministracao(role: Role | null): boolean {
  if (!role) return false;
  if (role.sistemico) return ['admin', 'super_admin'].includes(role.chave);
  return role.permissoes.includes('tenant:manage');
}

export function isAdminPathAllowed(role: Role | null, pathname: string): boolean {
  if (!role) return false;
  const subtrees = role.sistemico ? RESTRICTED_ADMIN_SUBTREES[role.chave] : undefined;
  if (!subtrees) return true;
  if (pathname === '/admin') return true;
  return subtrees.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
