import { permanentRedirect } from 'next/navigation';

/** Endereço antigo da página de Gestões: agora é /inicio/gestao. */
export default function GestoesRedirect() {
  permanentRedirect('/inicio/gestao');
}
