import { redirect } from 'next/navigation';

/**
 * "Enviar arquivos" só encaminhava para outras telas. O envio agora é um tipo
 * de publicação em "Nova publicação"; o endereço antigo continua funcionando.
 */
export default function EnviarArquivosPage() {
  redirect('/admin/novo/publicar');
}
