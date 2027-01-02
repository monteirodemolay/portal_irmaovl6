import { redirect } from 'next/navigation';

/** Fotos e vídeos moram na Memória da Loja. */
export default function GaleriaPage() {
  redirect('/admin/novo/teste-irmao/memoria/fotos');
}
