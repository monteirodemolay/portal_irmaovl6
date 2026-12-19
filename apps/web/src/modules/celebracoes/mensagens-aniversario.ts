/**
 * Banco de mensagens de aniversário de nascimento (aprovado por Luís em
 * 19/12/2026, documento "Mensagens de aniversário dos Irmãos"). Iniciação
 * não usa banco: a faixa mostra só os anos de Iniciação. `{nome}` vira o
 * nome do aniversariante e `{irmao}` o nome do Irmão ligado ao familiar.
 * Nenhuma mensagem cita idade, para servir a quem não tem o ano cadastrado.
 */
export const MENSAGENS_IRMAOS: readonly string[] = [
  'Meu Irmão {nome}, a Loja Verdadeira Luz nº 6 celebra hoje mais um ano da sua vida. Que o Grande Arquiteto do Universo lhe conceda saúde, paz e força para seguir trabalhando pela Ordem. Tríplice e fraternal abraço.',
  'Querido Ir. {nome}, neste dia do seu aniversário os seus Irmãos se unem em votos de felicidade. Que a Luz que o senhor recebeu continue a iluminar o seu lar e os seus caminhos.',
  'Ir. {nome}, que este novo ano seja bem esquadrejado: retidão nas atitudes, equilíbrio nas decisões e alegria no convívio com os seus. Feliz aniversário!',
  'Meu Irmão, que o Grande Arquiteto do Universo lhe dê Sabedoria para conduzir, Força para realizar e Beleza para adornar cada dia deste novo ano. Parabéns, Ir. {nome}!',
  'Ir. {nome}, mais uma pedra se assenta na construção da sua vida. Que ela seja firme e bem talhada, como o senhor tem sido entre nós. Feliz aniversário.',
  'Feliz aniversário, Ir. {nome}! Que o compasso continue a guardá-lo nos justos limites e o esquadro a manter a retidão das suas ações. Receba o abraço fraterno de todo o Quadro da Loja.',
  'Ir. {nome}, os Irmãos da Verdadeira Luz nº 6 erguem hoje os seus votos de saúde, prosperidade e paz. Que o seu lar seja sempre um templo de harmonia.',
  'Meu Irmão {nome}, que o ciclo que hoje começa traga dias de trabalho fecundo, noites de descanso merecido e muitas alegrias ao lado da família. Parabéns pelo seu dia!',
  'Ir. {nome}, do Oriente ao Ocidente, a Loja inteira se alegra com o seu aniversário. Conte sempre com os seus Irmãos. Tríplice e fraternal abraço.',
  'Querido Ir. {nome}, que o Grande Arquiteto do Universo abençoe o seu novo ano de vida e nos permita tê-lo entre Colunas, sob a mesma Luz, por muitos e muitos anos.',
  'Ir. {nome}, a cada ano a pedra bruta se torna mais polida. Que este aniversário marque mais um passo no seu aperfeiçoamento e na sua felicidade.',
  'Meu Irmão {nome}, hoje o malhete descansa e a Loja levanta um brinde à sua saúde. Feliz aniversário!',
  'Ir. {nome}, que a Fé o sustente, a Esperança o anime e a Caridade continue a marcar a sua passagem por onde o senhor andar. Feliz aniversário.',
  'Parabéns, Ir. {nome}! Que neste novo ano não lhe faltem pão na mesa, paz no coração e Irmãos ao seu lado.',
  'Ir. {nome}, receba neste dia os votos sinceros da Augusta e Respeitável Loja Verdadeira Luz nº 6. Que o seu caminho continue reto, seguro e iluminado.',
  'Querido Ir. {nome}, a vida é a grande obra que cada um de nós constrói. Que a sua siga firme sobre a pedra angular da virtude. Feliz aniversário!',
  'Ir. {nome}, em nome de todos os Irmãos, desejamos que o seu novo ano tenha a força e a estabilidade das Colunas do Templo. Parabéns!',
  'Meu Irmão {nome}, que o prumo continue a lhe indicar o caminho reto e o nível a lembrar que entre nós todos somos iguais. Felicidades neste seu dia.',
  'Ir. {nome}, aniversário é tempo de olhar o trabalho feito e planejar o que ainda falta construir. Que não lhe faltem forças para a obra. Parabéns!',
  'Feliz aniversário, Ir. {nome}! Que o calor fraterno que o senhor encontra em Loja se estenda por todo o seu ano e por toda a sua casa.',
  'Meu Irmão {nome}, a Cadeia de União hoje se fecha em sua intenção: saúde, paz, prosperidade e longos anos de vida. Parabéns!',
  'Ir. {nome}, que a régua de 24 polegadas o ajude a dividir bem as horas deste novo ano entre o trabalho, o descanso, a família e o serviço ao próximo. Feliz aniversário.',
  'Querido Ir. {nome}, que o Grande Arquiteto do Universo guarde os seus passos, ilumine as suas decisões e fortaleça a sua saúde neste novo ano. Os seus Irmãos estão com o senhor.',
  'Ir. {nome}, que a acácia, símbolo da vida que se renova, inspire o seu novo ano. Parabéns pelo seu aniversário!',
  'Meu Irmão {nome}, que o seu novo ano seja como uma sessão bem trabalhada: aberta com harmonia, conduzida com Sabedoria e encerrada com alegria. Felicidades!',
  'Ir. {nome}, a Loja Verdadeira Luz nº 6 agradece por tê-lo entre os seus obreiros e lhe deseja um feliz aniversário, cercado do carinho da família.',
  'Parabéns, Ir. {nome}! Que a Luz que buscamos juntos em Loja nunca se apague no seu coração e no seu lar.',
  'Ir. {nome}, que a tolerância, a fraternidade e a justiça que cultivamos no Templo sejam a marca do seu novo ano. Feliz aniversário!',
  'Querido Ir. {nome}, mais um ano de vida é mais um ano de trabalho na construção do Templo interior. Que o Grande Arquiteto do Universo abençoe a sua obra. Parabéns!',
  'Ir. {nome}, receba neste dia o abraço fraterno do Venerável Mestre e de todos os Irmãos do Quadro. Que o senhor tenha saúde e paz para festejar ainda muitos aniversários. Tríplice e fraternal abraço.',
];

/** Familiares não são maçons: linguagem fraterna, sem termos ritualísticos. */
export const MENSAGENS_FAMILIARES: readonly string[] = [
  'Querida Cunhada {nome}, a Loja Verdadeira Luz nº 6 celebra o seu aniversário e deseja a você um ano de saúde, paz e muitas alegrias. Parabéns!',
  '{nome}, os Irmãos da Verdadeira Luz nº 6 e suas famílias desejam a você um dia muito feliz e um novo ano cheio de bênçãos.',
  'Querida Cunhada {nome}, obrigado por caminhar ao lado do Ir. {irmao} e por fazer parte da nossa família. Feliz aniversário!',
  '{nome}, que o novo ano traga saúde, conquistas e muitos momentos felizes em família. Parabéns, da Loja Verdadeira Luz nº 6!',
  'Feliz aniversário, {nome}! Que Deus abençoe o seu caminho e lhe dê um ano de muita luz.',
  '{nome}, hoje a família Verdadeira Luz nº 6 está em festa com você. Muitas felicidades!',
  'Querida Cunhada {nome}, que a alegria que você leva às nossas confraternizações volte em dobro neste novo ano. Parabéns!',
  '{nome}, parabéns pelo seu aniversário! Que os seus sonhos se realizem e que a sua família continue unida e feliz.',
  '{nome}, feliz aniversário! O Ir. {irmao} e toda a Loja Verdadeira Luz nº 6 torcem pelo seu futuro. Muita saúde e muitas alegrias!',
  '{nome}, que este novo ano seja leve, alegre e cheio de saúde. Receba o carinho de toda a família Verdadeira Luz nº 6.',
];

/** Índices das mensagens que chamam a pessoa de Cunhada (só para cônjuge). */
const SO_CUNHADA = new Set([0, 2, 6]);

function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

/**
 * Escolhe uma mensagem fixa por pessoa e por ano: não muda ao recarregar e
 * avança um passo a cada ano, então não se repete no ano seguinte.
 */
export function escolherMensagemAniversario(input: {
  chave: string;
  ano: number;
  nome: string;
  tipo: 'irmao' | 'conjuge' | 'filho';
  irmaoNome?: string;
}): string {
  const base = hash(input.chave);
  let texto: string;
  if (input.tipo === 'irmao') {
    texto = MENSAGENS_IRMAOS[(base + input.ano) % MENSAGENS_IRMAOS.length]!;
  } else {
    const opcoes = MENSAGENS_FAMILIARES.map((m, i) => ({ m, i })).filter(
      ({ i }) => input.tipo === 'conjuge' || !SO_CUNHADA.has(i),
    );
    texto = opcoes[(base + input.ano) % opcoes.length]!.m;
  }
  return texto
    .replaceAll('{nome}', input.tipo === 'irmao' ? primeiroNome(input.nome) : input.nome)
    .replaceAll('{irmao}', primeiroNome(input.irmaoNome ?? ''));
}
