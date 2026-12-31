/**
 * Textos institucionais da página pública, copiados do vl6.com.br (Wix)
 * em 16/12/2026 sem alteração de conteúdo: História, A Maçonaria,
 * ex-Veneráveis (na ordem em que o site mostra) e Contato. Ficam no código,
 * e não no banco, para não gastar leitura do Firestore a cada visita.
 * Ao mudar o texto no site, atualize aqui também.
 */

export interface BlocoInstitucional {
  tipo: 'titulo' | 'paragrafo';
  texto: string;
}

export const HISTORIA_TITULO = 'História';

export const HISTORIA: BlocoInstitucional[] = [
  {
    tipo: 'paragrafo',
    texto: 'Fundada em 31 de julho de 1947',
  },
  {
    tipo: 'paragrafo',
    texto:
      '"Mais de sete décadas preservando os valores da Liberdade, Igualdade e Fraternidade em Rio Verde – Goiás."',
  },
  {
    tipo: 'titulo',
    texto: 'Um legado de Luz, Fraternidade e Construção Moral',
  },
  {
    tipo: 'paragrafo',
    texto:
      '"Uma Loja Maçônica não se mede apenas pelo tempo de sua existência, mas pelas vidas que transforma, pelos valores que preserva e pelo legado que deixa às futuras gerações."',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Há histórias que ultrapassam o simples registro cronológico dos acontecimentos. São narrativas construídas pelo ideal, pela perseverança e pelo compromisso de homens que compreenderam que a verdadeira grandeza reside em servir, ensinar e construir.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Assim é a história da Augusta, Respeitável, Benemérita e Grande Benfeitora Loja Simbólica Verdadeira Luz nº 06, uma das mais tradicionais Oficinas da Maçonaria Goiana e protagonista de uma trajetória marcada pela dedicação aos mais elevados princípios da Ordem.',
  },
  {
    tipo: 'titulo',
    texto: 'A Fundação: o nascimento de um ideal',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 31 de julho de 1947, um grupo de valorosos Irmãos de Rio Verde e Jataí, movidos pelo desejo de fortalecer a Maçonaria Regular em Goiás, fundou a então Augusta e Respeitável Loja Simbólica Verdadeira Luz nº 54, jurisdicionada à Muito Respeitável Grande Loja do Estado de São Paulo. À época, a Potência era conduzida pelo Sereníssimo Grão-Mestre Carlos Reis Filho.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Sob a liderança do primeiro Venerável Mestre, Olinto Pereira de Castro, nascia uma Oficina destinada a se tornar referência para inúmeras gerações de Maçons.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Mais do que fundar uma Loja, aqueles pioneiros ergueram um espaço permanente de aperfeiçoamento moral, estudo, fraternidade e serviço à sociedade.',
  },
  {
    tipo: 'titulo',
    texto: 'Da Verdadeira Luz nº 54 à Verdadeira Luz nº 06',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A história da Loja acompanha a própria evolução da Maçonaria Goiana. Com a fundação da Grande Loja Maçônica do Estado de Goiás, em 9 de julho de 1951, a Oficina passou a integrar oficialmente a nova Potência Estadual, recebendo o número 06, tornando-se a sexta Loja filiada da jurisdição goiana.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Essa mudança representou muito mais do que uma nova numeração.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Foi o reconhecimento da importância histórica da Verdadeira Luz na consolidação da Maçonaria Regular em Goiás, posição que continua honrando até os dias atuais.',
  },
  {
    tipo: 'titulo',
    texto: 'O silêncio das Colunas',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Após seis anos de intensa atividade, a Loja interrompeu seus trabalhos em 19 de outubro de 1953, durante a administração do Venerável Mestre Severino Maurício da Costa.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Entretanto, na Maçonaria, a Luz jamais se extingue. Ela apenas aguarda o momento oportuno para voltar a iluminar o caminho daqueles que continuam acreditando na força da fraternidade.',
  },
  {
    tipo: 'titulo',
    texto: 'O Reerguimento: quando a Luz voltou a brilhar',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Passados quase vinte e cinco anos, um novo grupo de Irmãos assumiu a responsabilidade de reconstruir aquilo que jamais poderia desaparecer.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 20 de setembro de 1977, iniciou-se o movimento de reerguimento da Verdadeira Luz nº 06, conduzido por Irmãos determinados a devolver à cidade de Rio Verde uma de suas mais importantes Oficinas Maçônicas.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O trabalho deu frutos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 22 de abril de 1978, a Loja recebeu sua Carta Constitutiva Provisória, retomando oficialmente suas atividades.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'As primeiras Sessões ocorreram nos Templos das Lojas Coirmãs 28 de Julho, em Jataí, e Estrela Rioverdense, demonstrando que a fraternidade sempre foi um dos maiores patrimônios da Ordem.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Poucos meses depois, em 19 de agosto de 1978, foi inaugurado o Templo da Verdadeira Luz nº 06, em cerimônia presidida pelo Sereníssimo Grão-Mestre Urias de Oliveira Filho.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'No dia seguinte realizou-se a primeira Sessão Magna de Iniciação em sede própria, marco que simbolizou definitivamente o renascimento da Oficina.',
  },
  {
    tipo: 'titulo',
    texto: 'Reconhecimento institucional',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A dedicação de seus membros rapidamente passou a ser reconhecida tanto pela Maçonaria quanto pelo Poder Público e em 21 de fevereiro de 1980, a Loja foi declarada Entidade de Utilidade Pública pelo então Prefeito Municipal Iron Jaime Nascimento, reconhecimento reservado às instituições que prestam relevantes serviços à comunidade rioverdense.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Posteriormente, em 20 de maio de 1982, recebeu sua Carta Constitutiva Definitiva, consolidando sua posição na Grande Loja Maçônica do Estado de Goiás.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 1986, pelos relevantes serviços prestados à sociedade e à Maçonaria Universal, foi agraciada com o título de Benemérita.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Já em 2007, recebeu a mais elevada distinção concedida pela Grande Loja às Oficinas fundadoras da Potência: o honroso título de Benfeitora, passando a ostentar tal denominação.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 2025, recebeu o título de Grande Benfeitora, título que conserva até os dias atuais. São 79 anos de história desde a fundação em 1947, com o reerguimento como marco próprio dessa trajetória, também contado nesse tempo.',
  },
  {
    tipo: 'titulo',
    texto: 'Uma sucessão de líderes comprometidos com a Ordem',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A história da Verdadeira Luz nº 06 também é escrita pelos homens que, ao longo das décadas, receberam o Malhete e assumiram a missão de conduzir os destinos da Oficina.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Cada Venerável Mestre deixou sua contribuição para o fortalecimento institucional da Loja, preservando a regularidade ritualística, incentivando o estudo maçônico, promovendo a beneficência e fortalecendo os laços de fraternidade entre os Irmãos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Mais do que administrar uma Loja, cada gestão tornou-se um elo na corrente iniciática que une o passado, o presente e o futuro.',
  },
  {
    tipo: 'titulo',
    texto: 'Um patrimônio da Maçonaria Goiana',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Ao longo de quase oito décadas, centenas de Irmãos passaram por suas Colunas. Ali foram iniciados, elevados, exaltados e preparados para levar à sociedade os princípios da Liberdade, da Igualdade, da Fraternidade e da Justiça.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Cada Sessão realizada, cada pedra lapidada, cada palavra proferida sob a Abóbada Celeste contribuiu para consolidar a Verdadeira Luz nº 06 como uma das mais respeitadas Oficinas da Grande Loja Maçônica do Estado de Goiás.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Sua história confunde-se com a própria história da Maçonaria em Rio Verde, sendo uma trajetória construída com trabalho silencioso, dedicação permanente e profundo compromisso com os Landmarks, as tradições e os elevados ideais da Ordem.',
  },
  {
    tipo: 'titulo',
    texto: 'O legado continua',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Verdadeira Luz nº 06 não vive apenas de sua gloriosa história. Ela continua sendo construída a cada nova iniciação, a cada Sessão realizada, a cada Irmão que assume o compromisso de tornar-se um homem melhor e contribuir para uma sociedade mais justa e fraterna.',
  },
  {
    tipo: 'paragrafo',
    texto: '"Os homens passam.',
  },
  {
    tipo: 'paragrafo',
    texto: 'As administrações se sucedem.',
  },
  {
    tipo: 'paragrafo',
    texto: 'As gerações se renovam.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Mas os princípios permanecem."',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Hoje, como em 1947, a Verdadeira Luz nº 06 continua sendo um Templo dedicado ao aperfeiçoamento moral, ao estudo, à fraternidade e ao serviço desinteressado.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Porque a verdadeira herança de uma Loja Maçônica não está em suas paredes, nem em seus títulos, mas na Luz que cada geração recebe de seus antecessores e transmite, ainda mais brilhante, àquelas que virão.',
  },
  {
    tipo: 'paragrafo',
    texto:
      '"Que a Verdadeira Luz nº 06 continue iluminando o Oriente de Rio Verde - Goiás e fortalecendo os laços que unem seus Irmãos, perpetuando, por muitas gerações, o legado iniciado em 31 de julho de 1947."',
  },
];

export const A_MACONARIA_TITULO = 'A Maçonaria';

export const A_MACONARIA: BlocoInstitucional[] = [
  {
    tipo: 'paragrafo',
    texto: 'Maçonaria: tradição, valores e construção humana',
  },
  {
    tipo: 'titulo',
    texto: 'Uma instituição dedicada ao aperfeiçoamento do homem e da sociedade',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria é uma instituição tradicional de caráter filosófico, filantrópico, educativo e fraternal, que reúne homens comprometidos com o aprimoramento pessoal, com a prática das virtudes e com a construção de uma sociedade mais justa, consciente e solidária.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Mais do que uma organização, a Maçonaria propõe um caminho permanente de aprendizado, por meio do estudo, da convivência fraterna, da reflexão e do simbolismo, seus membros são estimulados a trabalhar sobre si mesmos, procurando reconhecer suas imperfeições, desenvolver suas qualidades e transformar princípios como honestidade, justiça, respeito, liberdade, responsabilidade, tolerância, fraternidade e solidariedade em atitudes concretas.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A imagem do construtor ocupa, por isso, lugar central na tradição maçônica, pois se os antigos pedreiros trabalhavam a pedra destinada às grandes construções, a Maçonaria utiliza essa herança de maneira simbólica: cada homem é chamado a trabalhar sua própria existência, aperfeiçoando caráter, conhecimento e conduta para que também possa contribuir positivamente com sua família, sua comunidade e a sociedade.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa ligação com os antigos construtores está entre as principais referências históricas da Maçonaria moderna. Estudos maçônicos situam suas raízes nas corporações de pedreiros e construtores da Europa medieval, embora a origem exata da instituição continue sendo objeto de investigação histórica. A formação da primeira Grande Loja da Inglaterra, em 1717, é considerada um dos grandes marcos da organização da Maçonaria moderna.',
  },
  {
    tipo: 'paragrafo',
    texto: 'De onde vem a Maçonaria?',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Durante a Idade Média, mestres construtores, pedreiros e artesãos especializados percorriam diferentes regiões da Europa trabalhando na construção de igrejas, castelos, fortalezas e grandes edifícios.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Esses trabalhadores reuniam-se em organizações profissionais e transmitiam conhecimentos próprios do ofício. Com o passar dos séculos, especialmente entre os séculos XVII e XVIII, algumas dessas organizações começaram a receber também homens que não exerciam diretamente a profissão de construtor, mas que se interessavam por seus princípios, tradições, conhecimentos e formas de organização.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Gradualmente, a construção material passou a fornecer elementos para uma construção essencialmente moral e intelectual. A pedra, o esquadro, o compasso e outros instrumentos tradicionalmente associados aos construtores passaram a ser utilizados também como símbolos capazes de transmitir ensinamentos sobre equilíbrio, disciplina, retidão, consciência e aperfeiçoamento humano.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em 24 de junho de 1717, quatro Lojas existentes em Londres reuniram-se e constituíram a primeira Grande Loja, marco fundamental para o desenvolvimento da Maçonaria organizada. Poucos anos depois, as Constituições de 1723 contribuíram para consolidar princípios associados à tolerância religiosa, ao mérito, à civilidade, à educação e ao aperfeiçoamento individual e social.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A partir daquele período, a Maçonaria expandiu-se por diversos países e continentes, desenvolvendo diferentes tradições e ritos, mas conservando valores que atravessaram gerações.',
  },
  {
    tipo: 'paragrafo',
    texto: 'A Maçonaria no Brasil',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A presença maçônica no Brasil remonta ao período colonial, embora haja diferentes registros e interpretações históricas sobre suas primeiras manifestações organizadas. A formação do Grande Oriente do Brasil, em 17 de junho de 1822, poucos meses antes da Independência, representa um dos marcos mais importantes da institucionalização da Maçonaria brasileira.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Ao longo dos séculos XIX e XX, maçons participaram individualmente de importantes movimentos políticos, sociais, culturais, educacionais e filantrópicos da história nacional. A historiografia maçônica registra a participação de membros da Ordem em debates relacionados à Independência, à Abolição da Escravatura, à República, à educação e a diferentes iniciativas de desenvolvimento social.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É importante compreender, entretanto, que a Maçonaria não deve ser confundida com partido político, religião ou movimento destinado à imposição de uma determinada visão de sociedade. Sua atuação institucional está fundamentada, sobretudo, na formação moral de seus membros, na fraternidade, na liberdade de consciência e na responsabilidade individual perante a comunidade.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O que a Maçonaria busca?',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria trabalha essencialmente com o ser humano e seu propósito não é determinar aquilo que cada homem deve pensar, mas oferecer instrumentos para que ele aprenda a pensar com maior consciência, responsabilidade e equilíbrio. Em suas atividades, o maçom é constantemente convidado a estudar, refletir, ouvir, dialogar e aperfeiçoar seu comportamento.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Entre os princípios cultivados ao longo dessa caminhada estão:',
  },
  {
    tipo: 'paragrafo',
    texto: 'a busca permanente pelo conhecimento;',
  },
  {
    tipo: 'paragrafo',
    texto: 'o respeito às diferenças;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a liberdade de consciência;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a responsabilidade pelos próprios atos;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a prática da justiça;',
  },
  {
    tipo: 'paragrafo',
    texto: 'o respeito à família e à comunidade;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a valorização do trabalho;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a fraternidade entre os homens;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a solidariedade com aqueles que necessitam;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a tolerância;',
  },
  {
    tipo: 'paragrafo',
    texto: 'a honestidade e a integridade;',
  },
  {
    tipo: 'paragrafo',
    texto: 'o compromisso com o desenvolvimento moral e intelectual.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em diferentes tradições maçônicas contemporâneas, valores como integridade, amizade, respeito e serviço são apresentados como fundamentos da atuação de seus membros na vida privada e na sociedade.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Homens melhores para uma sociedade melhor',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Uma das maneiras mais simples de compreender a proposta maçônica está na ideia de que o aperfeiçoamento da sociedade começa pelo aperfeiçoamento das pessoas que dela fazem parte. A Maçonaria não promete homens perfeitos. Propõe homens conscientes de que precisam continuar aprendendo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Dentro de uma Loja Maçônica convivem pessoas de diferentes profissões, gerações, experiências e formas de compreender o mundo. Ali, títulos profissionais, patrimônio ou posição social não substituem aquilo que verdadeiramente se espera de cada integrante: caráter, respeito, dedicação e disposição para evoluir.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O aprendizado maçônico não termina quando uma sessão é encerrada. Ele deve aparecer na relação do homem com sua família, na maneira como desempenha sua profissão, na honestidade de suas escolhas, na forma como trata outras pessoas e na responsabilidade que assume perante a comunidade em que vive.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É nesse sentido que a antiga expressão “formar homens de bem” permanece atual. Em 2026, formar homens de bem significa também estimular cidadãos capazes de compreender seu tempo, respeitar diferenças, exercer suas responsabilidades, combater a intolerância, valorizar a ciência e o conhecimento, cuidar da família, proteger os mais vulneráveis e colocar sua capacidade a serviço do bem comum.',
  },
  {
    tipo: 'paragrafo',
    texto: 'A Loja Maçônica: espaço de trabalho e fraternidade',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A unidade fundamental da organização maçônica é a Loja, é nela que os maçons se reúnem regularmente para realizar seus trabalhos, estudar, desenvolver atividades administrativas, refletir sobre temas morais e filosóficos e fortalecer os vínculos de fraternidade. Cada reunião segue uma organização tradicional.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Existem cargos, funções, cerimônias, símbolos e procedimentos transmitidos entre gerações. Esses elementos constituem parte da identidade cultural da Maçonaria e oferecem uma metodologia própria para a transmissão de seus ensinamentos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Por essa razão, determinadas cerimônias, sinais, formas de reconhecimento e conteúdos tradicionais permanecem reservados aos membros, sem que isso signifique que a existência, os objetivos ou os valores da Maçonaria sejam secretos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A instituição é publicamente conhecida, possui organizações formalmente constituídas e mantém templos, entidades e atividades em diversas comunidades. O caráter reservado de parte de suas tradições está relacionado à experiência interna de seus membros e à preservação de seus métodos simbólicos de ensino.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Fraternidade que ultrapassa as paredes do Templo',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A fraternidade maçônica não deve permanecer restrita às reuniões, ela encontra sentido quando aquilo que é aprendido dentro do Templo produz consequências positivas fora dele.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Historicamente, a filantropia tornou-se uma das características reconhecidas da Maçonaria. Organizações maçônicas de diferentes países participam de ações assistenciais, culturais, educacionais, comunitárias e de apoio humanitário. A própria evolução das instituições maçônicas demonstra a transformação de antigos mecanismos de assistência entre membros em estruturas destinadas também ao apoio de comunidades mais amplas.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Mas a contribuição maçônica não ocorre somente por meio de doações, também se vê quando seus integrantes participam responsavelmente da vida de suas comunidades.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O professor que educa com consciência.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O profissional que exerce sua atividade com ética.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O empresário que respeita seus colaboradores.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O servidor que compreende a responsabilidade de sua função.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O pai que educa pelo exemplo.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O cidadão que respeita a lei e os direitos dos demais.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em cada uma dessas situações existe uma oportunidade de colocar em prática aquilo que a Maçonaria procura ensinar.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Tradição e futuro',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria é uma instituição secular, construída ao longo de gerações e sustentada por princípios, símbolos, práticas e valores que atravessaram diferentes períodos da história. Essa permanência, entretanto, não significa apego ao passado de forma estática. A tradição maçônica se preserva justamente porque consegue manter seus fundamentos ao mesmo tempo em que dialoga com as transformações da sociedade.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Ao longo de mais de três séculos de Maçonaria moderna, diferentes gerações enfrentaram contextos políticos, sociais, culturais e tecnológicos muito distintos. Em cada época, coube aos maçons conservar aquilo que constitui a essência da instituição — a fraternidade, o aperfeiçoamento moral, o estudo, a liberdade de consciência, o respeito e a responsabilidade — e encontrar novas formas de transmitir esses valores aos homens de seu tempo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Verdadeira Luz nº 06 procura seguir esse mesmo caminho. Sua história é formada por gerações que ajudaram a construir, preservar e fortalecer a Loja, cada uma utilizando os recursos disponíveis em seu período. Preservar essa trajetória significa valorizar seus rituais, sua memória, seus documentos, suas histórias e as pessoas que fizeram parte dela, sem deixar de reconhecer que a continuidade de uma instituição também depende de sua capacidade de acompanhar as mudanças do mundo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Por isso, tradição e inovação não são conceitos opostos. A adoção de novas tecnologias, de meios modernos de comunicação e de ferramentas de gestão não altera os princípios que orientam a vida maçônica. Ao contrário, quando utilizadas com responsabilidade, essas ferramentas podem contribuir para proteger e transmitir aquilo que foi construído ao longo de décadas.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A tecnologia permite preservar fotografias, documentos, atas, livros e registros históricos que antes estavam sujeitos à deterioração ou ao esquecimento. Também possibilita organizar informações, recuperar a memória de antigos membros, registrar acontecimentos importantes e tornar esse patrimônio acessível às futuras gerações.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Da mesma forma, novos meios de comunicação aproximam os Irmãos, fortalecem a relação entre diferentes gerações e permitem que a Loja organize melhor suas atividades, seus eventos, suas ações sociais e sua produção cultural. Também tornam possível apresentar à sociedade, de maneira responsável e transparente, aquilo que pode ser publicamente conhecido sobre a Maçonaria, seus valores, sua história e sua contribuição para a comunidade.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa modernização, contudo, não significa transformar a Maçonaria em uma instituição diferente daquela que recebeu das gerações anteriores. O propósito continua sendo o mesmo: proporcionar um ambiente de estudo, reflexão, fraternidade e desenvolvimento humano, no qual cada integrante seja constantemente estimulado a aperfeiçoar sua conduta e sua relação com a sociedade.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Na Verdadeira Luz nº 06, olhar para o futuro significa, portanto, cuidar do passado e trabalhar no presente. Significa utilizar os instrumentos de cada época para preservar uma história iniciada por aqueles que vieram antes e garantir que ela possa ser compreendida e continuada por aqueles que ainda virão.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Os meios podem mudar. As formas de comunicar, organizar e preservar podem evoluir. Mas os valores que sustentam a instituição permanecem.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É dessa maneira que tradição e futuro se encontram: não pela substituição de um pelo outro, mas pela capacidade de fazer com que uma herança construída ao longo de gerações continue viva, compreensível e relevante no tempo presente.',
  },
  {
    tipo: 'paragrafo',
    texto: 'A relação com a família',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A vivência maçônica acontece diretamente entre os membros da Loja, mas seus reflexos naturalmente alcançam a família e a comunidade. Afinal, o desenvolvimento buscado pelo maçom não se limita ao espaço do Templo: ele deve se manifestar também na forma como conduz sua vida, cumpre suas responsabilidades e se relaciona com os demais.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Por essa razão, a família ocupa um lugar importante na trajetória maçônica. Esposas, filhos e demais familiares acompanham, de diferentes maneiras, a caminhada de cada Irmão e muitas vezes participam de momentos sociais, culturais, comemorativos e filantrópicos promovidos pela Loja. Essa convivência fortalece vínculos e amplia o sentimento de pertencimento em torno da instituição.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Com o tempo, a Loja torna-se mais do que um espaço destinado às reuniões maçônicas. Ela passa a ser também um ambiente de aproximação entre famílias, construção de amizades duradouras e formação de memórias que atravessam gerações. Crianças crescem acompanhando relações de amizade e respeito. Jovens conhecem exemplos de responsabilidade e cidadania. E aqueles que um dia chegaram como novos integrantes, mais tarde, tornam-se responsáveis por acolher e orientar os que vêm depois. Assim, a experiência maçônica também se transforma em continuidade e legado.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Nesse contexto, a família é um dos primeiros espaços em que os ensinamentos da Maçonaria se traduzem em atitudes concretas. O respeito, o equilíbrio, a responsabilidade e a fraternidade ganham verdadeiro sentido quando se fazem presentes na vida cotidiana.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É assim que a Maçonaria ultrapassa os limites do Templo: quando seus ensinamentos se tornam conduta, exemplo e legado.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Juventude, formação e continuidade',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria sempre compreendeu que nenhuma obra permanece de pé se não houver quem esteja preparado para continuá-la. Por isso, a atenção às novas gerações não representa apenas uma preocupação com o futuro das instituições maçônicas, mas um compromisso mais amplo com a formação de homens e mulheres capazes de participar da sociedade com responsabilidade, consciência e espírito de serviço.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É nesse contexto que se inserem as organizações juvenis e paramaçônicas historicamente apoiadas pela Maçonaria. Elas possuem identidade, estrutura e objetivos próprios, mas compartilham um ambiente no qual princípios como respeito, disciplina, liderança, solidariedade, responsabilidade e convivência fraterna encontram espaço para serem exercitados desde cedo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Ordem DeMolay, fundada em 1919 e apoiada pela Maçonaria desde sua origem, constitui um dos exemplos mais conhecidos dessa atuação. No Brasil, a própria instituição apresenta como finalidade a formação de bons cidadãos e o desenvolvimento de liderança, capacidade de expressão, responsabilidade, respeito às regras e serviço à comunidade entre jovens de 12 a 21 anos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa ligação não significa formar “pequenos maçons”, tampouco antecipar a experiência maçônica. A própria Ordem DeMolay deixa claro que possui princípios, rituais e estrutura próprios e que a Maçonaria atua como instituição apoiadora. O propósito é oferecer aos jovens oportunidades concretas de amadurecimento, participação e aprendizado, respeitando a família, suas convicções e sua própria formação.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Esse entendimento encontra correspondência, inclusive, com princípios estabelecidos pela legislação brasileira. O art. 227 da Constituição Federal atribui à família, à sociedade e ao Estado a responsabilidade de assegurar à criança, ao adolescente e ao jovem condições para seu desenvolvimento e sua convivência familiar e comunitária. O Estatuto da Criança e do Adolescente – Lei nº 8.069/1990, em seus arts. 3º e 4º, também assegura oportunidades voltadas ao desenvolvimento físico, mental, moral, espiritual e social, destacando a responsabilidade conjunta da família, da comunidade, da sociedade e do poder público.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A participação da Maçonaria nesse ambiente deve ser compreendida justamente sob essa perspectiva de contribuição social. Uma Loja pode apoiar iniciativas que auxiliem jovens a descobrir suas próprias capacidades, assumir responsabilidades, aprender a trabalhar coletivamente, respeitar regras e desenvolver consciência sobre o papel que ocupam em suas famílias e comunidades.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Há, nesse processo, um aspecto especialmente importante: formar pelo exemplo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O jovem observa muito antes de compreender integralmente aquilo que lhe é explicado. Por isso, a responsabilidade das gerações mais experientes não se limita a transmitir discursos sobre ética, fraternidade ou cidadania. É necessário demonstrar esses princípios por meio da própria conduta. O respeito ensina respeito. A responsabilidade inspira responsabilidade. O serviço voluntário demonstra, de maneira muito mais profunda do que qualquer discurso, que viver em sociedade também significa preocupar-se com aquilo que acontece além dos interesses individuais.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa relação entre experiência e continuidade também explica a importância da convivência entre diferentes gerações. Os mais jovens encontram orientação e referências; os mais experientes são constantemente lembrados de sua responsabilidade como exemplos. Dessa convivência nasce uma cadeia de transmissão que não depende apenas de livros ou cerimônias, mas da presença, da palavra e da atitude.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Para a Maçonaria, portanto, continuidade não significa simplesmente fazer com que uma nova geração repita aquilo que a anterior realizou. Cada tempo apresenta seus próprios desafios. Novas tecnologias, novas formas de relacionamento, transformações familiares, mudanças culturais e diferentes perspectivas de futuro exigem capacidade de diálogo e adaptação. O que permanece são os fundamentos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Cabe a cada geração compreender esses princípios e encontrar maneiras de aplicá-los ao mundo que recebeu. Assim, apoiar a juventude significa muito mais do que assegurar a continuidade de uma organização. Significa reconhecer que toda sociedade precisa preparar aqueles que um dia assumirão responsabilidades em suas famílias, em suas profissões, em suas comunidades e nas instituições das quais participarem.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A verdadeira continuidade maçônica não está apenas em conservar aquilo que recebemos. Está em formar pessoas capazes de compreender seu valor, aperfeiçoá-lo e, no tempo certo, entregá-lo à geração seguinte.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Conhecimento como instrumento de transformação',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria sempre reconheceu no conhecimento uma das principais ferramentas de aperfeiçoamento humano. Estudar, refletir, ouvir e confrontar ideias fazem parte de uma caminhada que não se encerra na iniciação, nem se limita às cerimônias realizadas em Loja.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Uma Oficina Maçônica não deve ser apenas o lugar onde tradições são preservadas. Deve ser também um espaço vivo de formação, no qual experiências são compartilhadas, questões são debatidas com respeito e cada Irmão é estimulado a ampliar sua compreensão sobre si mesmo, sobre a sociedade e sobre o tempo em que vive.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Por isso, o universo de reflexão maçônica é amplo. História, filosofia, ética, ciência, cidadania, cultura, família, saúde, comportamento humano e questões sociais podem integrar esse processo de aprendizado, sempre com o propósito de contribuir para a formação de homens mais conscientes de suas responsabilidades.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Nesse ambiente, o conhecimento não é tratado como instrumento de superioridade. Ao contrário, quanto mais se estuda, maior tende a ser a percepção daquilo que ainda precisa ser compreendido. A dúvida responsável, a capacidade de ouvir e a disposição para rever entendimentos também fazem parte da maturidade intelectual.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A própria tradição maçônica reforça essa ideia ao valorizar o estudo progressivo e a busca constante pela verdade. Não se pretende oferecer respostas definitivas para todas as questões da vida, mas estimular o homem a desenvolver discernimento, equilíbrio e capacidade de reflexão.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Esse compromisso também se manifesta na realização de palestras, trabalhos, estudos e momentos de formação. Ao trazer para dentro da Loja temas que dialogam com a realidade contemporânea, a Maçonaria preserva sua essência sem se afastar do mundo que a cerca.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Na Verdadeira Luz nº 06, esse entendimento encontra espaço na construção de uma Loja que valoriza a memória, mas também o aprendizado contínuo. Cada geração recebe conhecimentos acumulados pelas anteriores e acrescenta a eles novas experiências, novas perspectivas e novos desafios.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É assim que uma instituição secular permanece intelectualmente viva: não pela repetição automática de fórmulas, mas pela capacidade de estudar seus fundamentos, compreender seu tempo e transformar conhecimento em conduta.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Liberdade de pensamento e respeito às diferenças',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Homens podem possuir profissões, experiências, convicções pessoais e maneiras diferentes de interpretar muitos aspectos da sociedade. Essa diversidade não enfraquece a fraternidade; ao contrário, oferece a oportunidade de exercitar aquilo que a Maçonaria considera essencial à vida em comum: ouvir, ponderar, discordar com equilíbrio e reconhecer no outro a mesma dignidade que se deseja para si.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A fraternidade não exige pensamento idêntico. Exige maturidade para conviver com diferenças sem transformar divergência em ruptura. Por isso, a liberdade de consciência ocupa lugar relevante na tradição maçônica. Desde os primeiros documentos da Maçonaria moderna, consolidou-se a ideia de que homens de diferentes origens e entendimentos poderiam reunir-se em um mesmo espaço, desde que orientados por princípios de respeito, civilidade e compromisso moral.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Esse espírito permanece atual e, em Loja, o valor de uma opinião não deve decorrer da posição social de quem a expressa, de sua profissão ou de qualquer distinção externa. O ambiente maçônico convida cada Irmão a considerar argumentos com serenidade, exercer prudência na palavra e compreender que o verdadeiro diálogo começa quando existe disposição para ouvir.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Há nisso um ensinamento profundamente maçônico, pois o silêncio, tão presente na formação iniciática, não representa ausência de pensamento. Ele ensina observação, domínio de si e respeito ao momento da palavra. Antes de falar, aprende-se a ouvir; antes de julgar, procura-se compreender; antes de reagir, busca-se ponderar. Esse exercício possui enorme valor fora do Templo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Em uma sociedade frequentemente marcada pela polarização, pela pressa nas conclusões e pela dificuldade de convivência com opiniões distintas, preservar a capacidade de diálogo torna-se também uma forma de responsabilidade cidadã. A Maçonaria não pretende eliminar diferenças, mas ensinar que elas podem existir sem destruir os vínculos que unem os homens.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A tolerância, nesse sentido, não significa concordância automática ou indiferença diante de tudo. Significa reconhecer que a própria consciência possui limites e que o outro também percorre seu caminho de compreensão. Exige firmeza de princípios sem intolerância, convicção sem arrogância e liberdade sem desprezo pela liberdade alheia.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A imagem da construção ajuda a compreender esse princípio, como uma obra sólida não é formada por elementos absolutamente iguais, mas por partes distintas que encontram equilíbrio dentro de uma mesma estrutura. Da mesma forma, uma Loja reúne homens diferentes, cada qual com sua história, sua experiência e sua maneira de enxergar o mundo, unidos pelo esforço de construir algo que ultrapassa individualidades.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É nesse ponto que a fraternidade deixa de ser apenas uma palavra, se manifestando quando o Irmão consegue discordar sem diminuir, corrigir sem humilhar, ensinar sem se colocar acima e aprender sem considerar isso uma fraqueza. Manifesta-se também quando o interesse coletivo consegue ocupar espaço maior que vaidades pessoais. Essa postura exige trabalho constante sobre si mesmo. Talvez por isso a Maçonaria recorra, há séculos, à metáfora da pedra a ser desbastada: antes de pretender corrigir o mundo, o homem é convidado a reconhecer suas próprias arestas.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A liberdade de pensamento, portanto, não é apenas um direito dentro da experiência maçônica. É também uma responsabilidade. Pensar livremente exige estudo, prudência, consciência das consequências da palavra e respeito pela dignidade daqueles que pensam de maneira diferente.',
  },
  {
    tipo: 'paragrafo',
    texto: 'O compromisso com a sociedade',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria não existe separada da sociedade. Cada Loja está inserida em uma comunidade, participa de sua história e reúne homens que, fora do Templo, exercem responsabilidades como pais, profissionais, trabalhadores, educadores, empresários, servidores e cidadãos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É nesse sentido que a trajetória da Verdadeira Luz nº 06 também se confunde, em muitos momentos, com a própria história de Rio Verde. Ao longo das gerações, seus membros participaram da vida da cidade em diferentes áreas, levando consigo uma formação baseada na responsabilidade, na fraternidade, na ética e no compromisso com o próximo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O escritor e historiador maçônico José Castellani defendia justamente essa dimensão ética da Maçonaria: uma fraternidade não pode limitar seus princípios à convivência interna; deve fazer com que eles se reflitam na conduta de seus integrantes e, por consequência, na sociedade da qual fazem parte.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Esse compromisso pode se manifestar de diferentes maneiras. Está na solidariedade e na beneficência, no apoio à educação e à cultura, na preservação da memória, na valorização da família, na formação das novas gerações e no incentivo à participação responsável na vida comunitária.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Entretanto, a contribuição mais profunda da Maçonaria talvez seja menos visível. Ela começa no próprio homem. Albert Pike escreveu, no século XIX, que entre os deveres da Maçonaria estaria contribuir para elevar o nível moral e intelectual da sociedade e que servir ao semelhante constitui parte essencial do dever maçônico. A ideia continua atual: nenhuma transformação coletiva é duradoura se não houver também transformação individual.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Quando um homem aprende a moderar seus impulsos, cumprir sua palavra, reconhecer seus próprios erros, respeitar quem pensa diferente e compreender as consequências de seus atos, o trabalho maçônico ultrapassa as paredes da Loja.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É por isso que a atuação social da Maçonaria não pode ser medida apenas pelas ações que realiza ou pelos recursos que mobiliza. Ela também se mede pela qualidade humana daqueles que forma.',
  },
  {
    tipo: 'paragrafo',
    texto: 'Construindo o futuro',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Falar do futuro da Maçonaria é, antes de tudo, falar da responsabilidade que recebemos no presente. Nenhuma instituição atravessa o tempo apenas por conservar o que foi feito. Ela permanece viva quando consegue reconhecer o valor de sua história, compreender as exigências de cada época e preparar novos homens para dar continuidade à obra.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'A Maçonaria chegou até aqui porque, em diferentes momentos de sua trajetória, soube preservar aquilo que não pode ser perdido: a busca sincera pelo conhecimento, o aperfeiçoamento moral, o respeito à liberdade, a convivência fraterna e o compromisso com o bem comum. Esses princípios não pertencem somente ao passado. Ao contrário, tornam-se ainda mais necessários quando a sociedade se mostra dividida, quando as relações se tornam apressadas e quando a informação, nem sempre acompanhada de sabedoria, ocupa todos os espaços.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O futuro que desejamos não será construído por discursos grandiosos, mas pela conduta diária de cada irmão. Ele começará na maneira como ouvimos, na disposição para aprender, na coragem de reconhecer nossos próprios erros e na firmeza com que defendemos aquilo que é justo. Também será percebido na forma como acolhemos os que chegam, orientamos os mais jovens e honramos os que trabalharam antes de nós. A força de uma instituição não está apenas em sua história, mas na verdade com que seus membros vivem os valores que ela ensina.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Nesse sentido, uma Loja Maçônica é muito mais do que o lugar onde os irmãos se reúnem. Ela é uma escola permanente de convivência, responsabilidade e consciência. Em seu ambiente, cada homem é chamado a sair um pouco de si mesmo, a rever certezas, a respeitar diferenças e a compreender que o crescimento individual só alcança seu verdadeiro significado quando se transforma em benefício para os outros.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Na Verdadeira Luz nº 06, essa compreensão ganha um peso particular. Desde 31 de julho de 1947, irmãos de diferentes gerações receberam a responsabilidade de conservar e fortalecer esta Loja. Cada geração encontrou circunstâncias próprias, dificuldades que não existiam antes e mudanças que exigiram novas respostas. Ainda assim, todas estiveram ligadas por uma mesma consciência: "a de que não eram proprietárias da obra, mas passageiras responsáveis por ela".',
  },
  {
    tipo: 'paragrafo',
    texto:
      'É essa consciência que deve orientar nosso olhar para o futuro. Os homens passam, os cargos mudam, as administrações se renovam e os tempos trazem novas necessidades. A Loja, porém, permanece como uma herança viva. Não uma herança imóvel, que deva ser protegida do mundo, mas uma herança que precisa ser compreendida, cuidada e colocada a serviço do tempo em que vivemos.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Por isso, modernizar não significa abandonar a tradição. Significa encontrar meios honestos e eficazes para que os princípios continuem sendo entendidos e praticados. A Maçonaria deve acompanhar as transformações do mundo sem permitir que a pressa do mundo determine seu caráter. Pode utilizar novos conhecimentos, novas ferramentas e novas formas de comunicação, mas não deve perder a profundidade do encontro, a qualidade do estudo, o valor da palavra empenhada e a presença fraterna que se manifesta nas horas importantes.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O futuro também exigirá uma Maçonaria mais consciente de sua responsabilidade diante da sociedade. Não basta que seus membros conheçam bons princípios; é necessário que sejam reconhecidos por sua retidão, por sua serenidade e pela disposição de servir. A comunidade não espera da Maçonaria promessas vazias, mas homens capazes de agir com equilíbrio, cumprir seus deveres e contribuir, de maneira concreta, para um ambiente mais digno e mais humano.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa tarefa começa dentro de cada um. Antes de pretendermos transformar o mundo, precisamos aceitar o trabalho silencioso de transformar nossa própria maneira de pensar e agir. O futuro da Maçonaria será tão forte quanto forem fortes a honestidade de seus membros, a união entre os irmãos e a disposição de cada um para trocar o interesse pessoal por uma finalidade maior.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Também será necessário cuidar da formação daqueles que virão depois. Uma instituição que não transmite sua experiência perde a memória; uma instituição que não escuta os mais novos perde o futuro. As gerações devem encontrar-se com respeito, sem que a idade seja motivo de distância. Os mais antigos têm o dever de ensinar com generosidade, e os mais jovens têm o dever de receber esse conhecimento com humildade, acrescentando a ele a energia e a visão de seu próprio tempo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Construir o futuro com a Maçonaria, portanto, não é esperar que os próximos anos resolvam aquilo que hoje deixamos de fazer. É assumir, agora, a parte que nos cabe. É estudar com seriedade, trabalhar com lealdade, servir sem buscar reconhecimento e permanecer unidos mesmo quando surgirem divergências. É compreender que a fraternidade não se prova somente nas palavras de estima, mas principalmente na presença, na solidariedade e na disposição de estender a mão quando um irmão, uma família ou a própria comunidade necessitar.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Se formos capazes de manter vivos esses compromissos, a Maçonaria continuará encontrando seu lugar no futuro. Não porque permanecerá imune às mudanças, mas porque saberá atravessá-las sem perder sua essência. Continuará sendo um espaço de formação de homens livres e responsáveis, de convivência respeitosa e de trabalho em favor de algo que ultrapassa a existência de cada um.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Essa é a responsabilidade que atravessa a história da Verdadeira Luz nº 06: receber com respeito aquilo que foi construído, trabalhar com dignidade durante o tempo em que a obra estiver sob nossos cuidados e entregá-la aos que vierem depois com novos motivos para honrá-la. Não precisamos entregar uma instituição perfeita, porque nenhuma obra humana o é. Precisamos, sim, entregá-la íntegra, viva, unida e preparada para continuar servindo.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'O futuro não será apenas aquilo que encontraremos adiante. Será, sobretudo, aquilo que formos capazes de construir a partir das escolhas que fazemos hoje. E, se cada irmão compreender que sua conduta contribui para o destino da Loja e da própria Maçonaria, então poderemos olhar para os anos que virão com confiança.',
  },
  {
    tipo: 'paragrafo',
    texto:
      'Mudarão os homens, os tempos e os instrumentos. Permanecerá o compromisso de formar consciências, fortalecer laços e servir ao bem. É assim que a Maçonaria continuará construindo o futuro: não pela força das aparências, mas pela firmeza dos homens que, em silêncio e com perseverança, escolhem trabalhar por um mundo melhor.',
  },
];

export const EX_VENERAVEIS: string[] = [
  'Helton José Chacarosque da Silva',
  'Timóteo David Marcelino de Oliveira',
  'Célio Fernando de Paula',
  'Fernando Veríssimo',
  'Ricardo Abou Rjeili',
  'Dino Moraes de Sousa',
  'João Mário Vieira de Paula e Silva',
  'Irumuara Interaminense Uliana',
  'Bruno Langoni Salgado',
  'Arício Vieira da Silva',
  'Fernando Rodrigues de Sousa',
  'Sebastião Lázaro Pereira',
  'Edivaldo Conceição de Melo',
  'Ricardo Hahimoto de Menezes',
  'Eduardo Rodrigues Lima',
  'Vinícius Bozzolan de Lima',
  'Cícero Otaviano Teixeira',
  'Parisi Mário Vitório',
];

export const CONTATO = {
  nomeOficial: 'Loja Simbólica Verdadeira Luz 06',
  cnpj: '02.454.130/0001-20',
  endereco: 'Rua Raul Seabra, 71, Centro, Rio Verde, GO 75.901-300',
  telefone: '(64) 99284-0747',
  whatsappHref: 'https://wa.me/5564992840747',
  telefoneHref: 'tel:+5564992840747',
  email: 'arls006@gleg.org.br',
  reunioes: 'Segunda-feira, às 20:00',
  aviso:
    'Este espaço é destinado ao contato institucional com a Loja Maçônica Verdadeira Luz nº 06. Mensagens relacionadas à administração, eventos e informações serão respondidas oportunamente. Solicitações de admissão à Ordem não são tratadas por este canal.',
  instagram: 'https://www.instagram.com/lojavl6',
  facebook: 'https://www.facebook.com/lojavl6/',
  youtube: 'https://www.youtube.com/@lojavl6',
} as const;

/**
 * Linha do Tempo pública: a página do site atual está vazia, então os
 * marcos saem da própria História acima, com as mesmas datas e palavras.
 */
export const LINHA_DO_TEMPO: { data: string; texto: string }[] = [
  {
    data: '31/07/1947',
    texto:
      'Fundação da Augusta e Respeitável Loja Simbólica Verdadeira Luz nº 54, por Irmãos de Rio Verde e Jataí, sob o primeiro Venerável Mestre, Olinto Pereira de Castro.',
  },
  {
    data: '09/07/1951',
    texto:
      'Com a fundação da Grande Loja Maçônica do Estado de Goiás, a Oficina passa a integrar a nova Potência e recebe o número 06.',
  },
  {
    data: '19/10/1953',
    texto:
      'A Loja interrompe seus trabalhos, durante a administração do Venerável Mestre Severino Maurício da Costa.',
  },
  { data: '20/09/1977', texto: 'Início do movimento de reerguimento da Verdadeira Luz nº 06.' },
  {
    data: '22/04/1978',
    texto: 'A Loja recebe sua Carta Constitutiva Provisória e retoma oficialmente suas atividades.',
  },
  {
    data: '19/08/1978',
    texto:
      'Inauguração do Templo da Verdadeira Luz nº 06, em cerimônia presidida pelo Sereníssimo Grão-Mestre Urias de Oliveira Filho. No dia seguinte, a primeira Sessão Magna de Iniciação em sede própria.',
  },
  {
    data: '21/02/1980',
    texto:
      'A Loja é declarada Entidade de Utilidade Pública pelo então Prefeito Municipal Iron Jaime Nascimento.',
  },
  { data: '20/05/1982', texto: 'Recebe sua Carta Constitutiva Definitiva.' },
  {
    data: '1986',
    texto:
      'Agraciada com o título de Benemérita, pelos relevantes serviços prestados à sociedade e à Maçonaria Universal.',
  },
  {
    data: '2007',
    texto:
      'Recebe o título de Benfeitora, a mais elevada distinção concedida pela Grande Loja às Oficinas fundadoras da Potência.',
  },
  { data: '2025', texto: 'Recebe o título de Grande Benfeitora.' },
  {
    data: '23/11/2026',
    texto:
      'O Templo passa a levar o nome de Templo Ivan Damasceno, em homenagem registrada nas notícias da Loja.',
  },
];

/**
 * Complementos do modelo do Claude aprovados por Luís em 16/12/2026.
 * Conteúdo fixo no código, sem leitura do banco: lema da Gestão,
 * galeria de ex-Veneráveis com a Gestão de cada um e as entidades
 * paramaçônicas com página própria. Logos das paramaçônicas ainda
 * faltam e não são redesenhados: `logoUrl` fica nulo até o arquivo
 * original chegar, e a página mostra só nome e Instagram.
 */
export const GESTAO_LEMA = 'Fortalecendo Laços, Construindo o Futuro';

export const EX_VENERAVEIS_GESTOES: { gestao: string; nome: string; nota?: string }[] = [
  { gestao: '2025/2026', nome: 'Helton José Chacarosque da Silva' },
  { gestao: '2024/2025', nome: 'Timóteo David Marcelino de Oliveira' },
  { gestao: '2023/2024', nome: 'Célio Fernando de Paula' },
  { gestao: '2022/2023', nome: 'Fernando Veríssimo' },
  { gestao: '2021/2022', nome: 'Ricardo Abou Rjeili' },
  { gestao: '2020/2021', nome: 'Dino Moraes de Sousa' },
  { gestao: '2019/2020', nome: 'João Mário Vieira de Paula e Silva' },
  { gestao: '2018/2019', nome: 'Irumuara Interaminense Uliana' },
  { gestao: '2017/2018', nome: 'Bruno Langoni Salgado' },
  { gestao: '2016/2017', nome: 'Arício Vieira da Silva' },
  { gestao: '2015/2016', nome: 'Fernando Rodrigues de Sousa' },
  { gestao: '2014/2015', nome: 'Sebastião Lázaro Pereira' },
  { gestao: '2013/2014', nome: 'Edivaldo Conceição de Melo' },
  {
    gestao: '2012/2013',
    nome: 'Ricardo Hahimoto de Menezes',
    nota: 'Assumiu no meio do mandato, em novembro de 2012.',
  },
  { gestao: '2012/2013', nome: 'Eduardo Rodrigues Lima' },
  { gestao: '2011/2012', nome: 'Vinícius Bozzolan de Lima' },
  { gestao: '2010/2011', nome: 'Cícero Otaviano Teixeira' },
  { gestao: '2009/2010', nome: 'Parisi Mário Vitório' },
];

export interface ParamaconicaPublica {
  slug: string;
  nome: string;
  chamada: string;
  texto: string[];
  instagramHandle: string | null;
  instagramUrl: string | null;
  logoUrl: string | null;
}

export const PARAMACONICAS: ParamaconicaPublica[] = [
  {
    slug: 'fraternidade-feminina',
    nome: 'Fraternidade Feminina',
    chamada: 'A família Verdadeira Luz, presente nas ações e nas celebrações da Loja.',
    texto: [
      'A Fraternidade Feminina reúne as esposas e familiares dos Irmãos da Verdadeira Luz nº 06 e caminha ao lado da Loja nas ações sociais, nas celebrações e no cuidado com a família maçônica.',
      'É parte viva da Oficina: onde a Loja celebra, acolhe e serve à comunidade de Rio Verde, a Fraternidade está presente.',
    ],
    instagramHandle: null,
    instagramUrl: null,
    logoUrl: null,
  },
  {
    slug: 'demolay',
    nome: 'Ordem DeMolay',
    chamada: 'Juventude, formação e continuidade, com o Capítulo de Rio Verde.',
    texto: [
      'A Ordem DeMolay forma jovens nos valores da Maçonaria, com liderança, serviço e fraternidade, sob o patrocínio de Lojas como a Verdadeira Luz nº 06.',
      'Acompanhe as atividades do Capítulo pelo Instagram @caprioverde350.',
    ],
    instagramHandle: '@caprioverde350',
    instagramUrl: 'https://www.instagram.com/caprioverde350',
    logoUrl: null,
  },
  {
    slug: 'filhas-de-jo',
    nome: 'Filhas de Jó',
    chamada: 'Formação e fraternidade para as jovens da família maçônica.',
    texto: [
      'As Filhas de Jó reúnem jovens da família maçônica em um caminho de formação, liderança e serviço, ligado à vida da Verdadeira Luz nº 06.',
      'Acompanhe as atividades do Bethel pelo Instagram @bethel08go.',
    ],
    instagramHandle: '@bethel08go',
    instagramUrl: 'https://www.instagram.com/bethel08go',
    logoUrl: null,
  },
];
