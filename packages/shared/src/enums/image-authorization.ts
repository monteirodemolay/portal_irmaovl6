/**
 * Autorização de uso de imagem exigida para publicar foto de entidade
 * paramaçônica. Quem publica declara a base da autorização; a declaração fica
 * registrada com autor e data. Foto com pessoa menor de idade só entra com
 * autorização do responsável legal.
 */
export const IMAGE_AUTHORIZATION_KINDS = [
  'responsavel_legal',
  'adulto_proprio',
  'sem_pessoas_identificaveis',
] as const;
export type ImageAuthorizationKind = (typeof IMAGE_AUTHORIZATION_KINDS)[number];

export const IMAGE_AUTHORIZATION_LABELS: Record<ImageAuthorizationKind, string> = {
  responsavel_legal: 'Autorização do responsável legal (menores de idade)',
  adulto_proprio: 'Autorização das pessoas adultas que aparecem',
  sem_pessoas_identificaveis: 'Sem pessoas identificáveis na foto',
};
