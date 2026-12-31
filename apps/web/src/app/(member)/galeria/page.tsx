import { redirect } from 'next/navigation';

/** Fotos e vídeos moram na Memória da Loja; os álbuns antigos seguem em /galeria/[albumId]. */
export default function GaleriaPage() {
  redirect('/admin/novo/teste-irmao/memoria/fotos');
}
