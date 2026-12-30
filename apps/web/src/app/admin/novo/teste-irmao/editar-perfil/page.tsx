import { IrParaMeuPerfil } from './ir-para-meu-perfil';

export const metadata = { title: 'Meu perfil · Portal do Irmão' };

/**
 * Endereço antigo do Editar perfil. A edição mora no Meu perfil, pela
 * canetinha (30/12/2026). Avisos do sino e links salvos com âncora
 * (#familia, #privacidade...) abrem direto a parte certa.
 */
export default function EditarPerfilPage() {
  return <IrParaMeuPerfil />;
}
