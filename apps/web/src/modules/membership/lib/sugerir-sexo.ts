/**
 * Sugestão de sexo pelo primeiro nome, só para pré-preencher a tela
 * "Filhos: filho ou filha" (19/12/2026). Nunca grava sozinha: a pessoa
 * confere e salva. Nome que não dá para afirmar volta `null` e aparece
 * como dúvida na tela.
 */
const FEMININOS = new Set(
  [
    'ana', 'maria', 'julia', 'júlia', 'beatriz', 'isabel', 'isabela', 'isabella', 'raquel', 'rachel',
    'ester', 'esther', 'ruth', 'rute', 'agnes', 'inês', 'ines', 'liz', 'lis', 'beatris',
    'alice', 'clarice', 'eunice', 'beatrice', 'helen', 'ellen', 'karen', 'caren', 'carmem', 'carmen',
    'miriam', 'mirian', 'lilian', 'lílian', 'vivian', 'evelyn', 'evelin', 'jaqueline', 'jacqueline',
    'raissa', 'raíssa', 'thais', 'thaís', 'tais', 'taís', 'lais', 'laís', 'nicole', 'gabrielle',
    'michelle', 'michele', 'danielle', 'daniele', 'rafaelle', 'adele', 'cristiane', 'christiane',
    'eliane', 'viviane', 'tatiane', 'luciane', 'simone', 'ivone', 'yvone', 'denise', 'elise', 'louise',
    'heloise', 'heloisa', 'heloísa', 'manoela', 'manuela', 'mel', 'yasmin', 'jasmin', 'yasmim', 'noemi',
    'abigail', 'ingrid', 'astrid', 'mabel', 'gislaine', 'kauane', 'eloá', 'eloa', 'sofia', 'sophia',
    'cecília', 'cecilia', 'luíza', 'luiza', 'lívia', 'livia', 'laura', 'lara', 'clara', 'bia', 'joyce',
    'kelly', 'nathaly', 'nataly', 'kemilly', 'kamilly', 'emilly', 'emily', 'emilli', 'milly', 'stephany',
    'stefany', 'tiffany', 'brenda', 'kethelyn', 'ketelyn', 'aline', 'caroline', 'carolina', 'jade',
    'agatha', 'ágatha', 'elisabeth', 'elizabeth', 'judith', 'judite', 'dulce', 'beth', 'ariane', 'mariane',
    'rayane', 'kassiane', 'giovanna', 'giovana', 'pietra', 'valentina', 'antonella', 'rafaela', 'gabriela',
    'fernanda', 'amanda', 'larissa', 'vitória', 'vitoria', 'victoria', 'letícia', 'leticia', 'marília',
    'nívea', 'nivea', 'kátia', 'katia', 'deise', 'daisy', 'lorena', 'helena', 'milena', 'michelli',
    'michely', 'tamires', 'dolores', 'mercedes', 'lourdes', 'graziele', 'gisele', 'giselle', 'rose',
  ],
);

const MASCULINOS = new Set(
  [
    'luca', 'lucca', 'luka', 'nicola', 'joshua', 'jonas', 'elias', 'isaías', 'isaias', 'matias', 'thomas',
    'tomás', 'tomas', 'lucas', 'mateus', 'matheus', 'marcos', 'carlos', 'luis', 'luís', 'luiz', 'davi',
    'david', 'levi', 'enzo', 'heitor', 'arthur', 'artur', 'bernardo', 'eduardo', 'gustavo', 'rafael',
    'gabriel', 'miguel', 'samuel', 'daniel', 'manuel', 'manoel', 'emanuel', 'ismael', 'natanael',
    'joel', 'abel', 'raul', 'saul', 'paulo', 'pedro', 'joão', 'joao', 'josé', 'jose', 'antônio', 'antonio',
    'benjamin', 'benjamim', 'kevin', 'ryan', 'ruan', 'kauã', 'kaua', 'kauê', 'kaue', 'caio', 'theo',
    'téo', 'teo', 'noah', 'noé', 'noe', 'ian', 'yan', 'john', 'william', 'wiliam', 'edward', 'erick',
    'eric', 'henrique', 'felipe', 'filipe', 'vinícius', 'vinicius', 'otávio', 'otavio', 'augusto',
    'bruno', 'diego', 'rodrigo', 'thiago', 'tiago', 'leonardo', 'ricardo', 'murilo', 'hugo', 'vitor',
    'victor', 'vítor', 'igor', 'júnior', 'junior', 'athos', 'nicolas', 'nícolas', 'nicollas', 'apolo',
    'ravi', 'ravy', 'heitor', 'lorenzo', 'pietro', 'joaquim', 'francisco', 'guilherme', 'fernando',
    'alexandre', 'andré', 'andre', 'jorge', 'sérgio', 'sergio', 'márcio', 'marcio', 'flávio', 'flavio',
  ],
);

/** Nomes usados nos dois sexos: sempre dúvida. */
const AMBIGUOS = new Set(['ariel', 'darci', 'darcy', 'juraci', 'jaci', 'alison', 'allison', 'andrea', 'andréa', 'eli', 'sacha', 'sasha', 'dominique', 'cris', 'chris', 'kim', 'jean', 'gil', 'iris', 'íris']);

export function sugerirSexo(nome: string): 'M' | 'F' | null {
  const partes = nome.trim().toLocaleLowerCase('pt-BR').split(/\s+/);
  if (partes.some((p) => ['filho', 'júnior', 'junior', 'neto', 'sobrinho'].includes(p))) return 'M';
  if (partes.some((p) => ['filha', 'neta', 'sobrinha'].includes(p))) return 'F';
  const primeiro = nome.trim().split(/\s+/)[0]?.toLocaleLowerCase('pt-BR') ?? '';
  if (!primeiro || AMBIGUOS.has(primeiro)) return null;
  if (FEMININOS.has(primeiro) && !MASCULINOS.has(primeiro)) return 'F';
  if (MASCULINOS.has(primeiro) && !FEMININOS.has(primeiro)) return 'M';
  if (FEMININOS.has(primeiro) && MASCULINOS.has(primeiro)) return null;
  if (/(a|ah)$/.test(primeiro)) return 'F';
  if (/(ane|iane|ine|ele|elle|ely|elly|ily|illy|yn|lyn|ice)$/.test(primeiro)) return 'F';
  if (/(o|os|son|el|or|er|im|ur|us|on|ão)$/.test(primeiro)) return 'M';
  return null;
}
