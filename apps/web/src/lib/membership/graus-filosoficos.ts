// Graus filosóficos do Rito Escocês Antigo e Aceito (4º ao 33º), lista
// fechada aprovada por Luís em 17/12/2026. Ícones do kit fornecido por ele
// (1, 2, 3, 4, 14, 18, 30, 31, 32 e 33) salvos na mídia do Wix; os demais
// usam selo numerado VL6 em /graus/grau-NN.svg até o ícone correspondente
// ser fornecido. Nunca usar ícone de outro grau como substituto.
export interface GrauFilosofico {
  grau: number;
  nome: string;
  corpo: string;
  icone: string;
}

const WIX = 'https://static.wixstatic.com/media/';
const KIT: Record<number, string> = {
  1: `${WIX}fda302_e6f3dc8ae3644a54b7e8af34d606f3e7~mv2.png`,
  2: `${WIX}fda302_98b1868be12648ec8e783fe7304071bb~mv2.png`,
  3: `${WIX}fda302_006ad71207a54e1f8b0e4aad6cb6edba~mv2.png`,
  4: `${WIX}fda302_48ec1e96fe5145948bafa89cb695ee5a~mv2.png`,
  14: `${WIX}fda302_fd332b0d47f34d80842578dd21c81422~mv2.png`,
  18: `${WIX}fda302_d3e6513e59324bfd98f2f64849c30b2c~mv2.png`,
  30: `${WIX}fda302_17c95a646e5a41668ce03f86327976ee~mv2.png`,
  31: `${WIX}fda302_4eb523924ba549249ef2da9b3ee67f73~mv2.png`,
  32: `${WIX}fda302_41c7625854734fa99406a08647123e04~mv2.png`,
  33: `${WIX}fda302_49eb5716716448e6b02c533198050e57~mv2.png`,
};

export function iconeGrau(grau: number): string {
  return KIT[grau] ?? `/graus/grau-${String(grau).padStart(2, '0')}.svg`;
}

const NOMES: Array<[number, string, string]> = [
  [4, 'Mestre Secreto', 'Loja de Perfeição'],
  [5, 'Mestre Perfeito', 'Loja de Perfeição'],
  [6, 'Secretário Íntimo', 'Loja de Perfeição'],
  [7, 'Preboste e Juiz', 'Loja de Perfeição'],
  [8, 'Intendente dos Edifícios', 'Loja de Perfeição'],
  [9, 'Cavaleiro Eleito dos Nove', 'Loja de Perfeição'],
  [10, 'Ilustre Eleito dos Quinze', 'Loja de Perfeição'],
  [11, 'Sublime Cavaleiro Eleito', 'Loja de Perfeição'],
  [12, 'Grão-Mestre Arquiteto', 'Loja de Perfeição'],
  [13, 'Cavaleiro do Real Arco', 'Loja de Perfeição'],
  [14, 'Grande Eleito, Perfeito e Sublime Maçom', 'Loja de Perfeição'],
  [15, 'Cavaleiro do Oriente', 'Capítulo Rosa-Cruz'],
  [16, 'Príncipe de Jerusalém', 'Capítulo Rosa-Cruz'],
  [17, 'Cavaleiro do Oriente e do Ocidente', 'Capítulo Rosa-Cruz'],
  [18, 'Cavaleiro Rosa-Cruz', 'Capítulo Rosa-Cruz'],
  [19, 'Grande Pontífice', 'Conselho de Kadosh'],
  [20, 'Mestre Ad Vitam', 'Conselho de Kadosh'],
  [21, 'Noaquita ou Cavaleiro Prussiano', 'Conselho de Kadosh'],
  [22, 'Cavaleiro do Real Machado', 'Conselho de Kadosh'],
  [23, 'Chefe do Tabernáculo', 'Conselho de Kadosh'],
  [24, 'Príncipe do Tabernáculo', 'Conselho de Kadosh'],
  [25, 'Cavaleiro da Serpente de Bronze', 'Conselho de Kadosh'],
  [26, 'Príncipe da Mercê', 'Conselho de Kadosh'],
  [27, 'Grande Comendador do Templo', 'Conselho de Kadosh'],
  [28, 'Cavaleiro do Sol', 'Conselho de Kadosh'],
  [29, 'Grande Escocês de Santo André', 'Conselho de Kadosh'],
  [30, 'Cavaleiro Kadosh', 'Conselho de Kadosh'],
  [31, 'Grande Inspetor Inquisidor Comendador', 'Consistório'],
  [32, 'Sublime Príncipe do Real Segredo', 'Consistório'],
  [33, 'Soberano Grande Inspetor Geral', 'Supremo Conselho'],
];

export const GRAUS_FILOSOFICOS: GrauFilosofico[] = NOMES.map(([grau, nome, corpo]) => ({
  grau,
  nome,
  corpo,
  icone: iconeGrau(grau),
}));

export function grauFilosoficoValido(grau: number | null): grau is number {
  return grau !== null && GRAUS_FILOSOFICOS.some((item) => item.grau === grau);
}

export function nomeGrauFilosofico(grau: number): string {
  return GRAUS_FILOSOFICOS.find((item) => item.grau === grau)?.nome ?? '';
}

/** Ícone do grau simbólico colocado pela Loja (1 Aprendiz, 2 Companheiro, 3 Mestre). */
export function iconeGrauSimbolico(grau: string): string {
  return iconeGrau(grau === 'aprendiz' ? 1 : grau === 'companheiro' ? 2 : 3);
}

export interface SeloDoGrau {
  numero: number;
  icone: string;
  nome: string;
  oficial: boolean;
}

const NOMES_SIMBOLICOS: Record<string, [number, string]> = {
  aprendiz: [1, 'Aprendiz Maçom'],
  companheiro: [2, 'Companheiro Maçom'],
  mestre: [3, 'Mestre Maçom'],
};

/**
 * Selo exibido no perfil: o grau filosófico quando o Irmão é Mestre e
 * autorizou mostrar (quem chama já deve passar `null` sem autorização), senão
 * o grau simbólico colocado pela Loja. `oficial` diz se o ícone é do kit;
 * os demais usam o selo numerado VL6 de reserva.
 */
export function seloDoGrau(grauSimbolico: string, grauFilosofico: number | null): SeloDoGrau {
  if (grauSimbolico === 'mestre' && grauFilosoficoValido(grauFilosofico)) {
    return {
      numero: grauFilosofico,
      icone: iconeGrau(grauFilosofico),
      nome: `${grauFilosofico}º ${nomeGrauFilosofico(grauFilosofico)}`,
      oficial: grauFilosofico in KIT,
    };
  }
  const [numero, nome] = NOMES_SIMBOLICOS[grauSimbolico] ?? NOMES_SIMBOLICOS.mestre!;
  return { numero, icone: iconeGrau(numero), nome, oficial: true };
}
