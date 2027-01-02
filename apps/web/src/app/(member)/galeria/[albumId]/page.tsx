import { redirect } from 'next/navigation';

/** Os álbuns antigos saíram em 02/01/2027, sem nenhum álbum guardado. Link salvo abre a Memória. */
export default function AlbumAntigoPage() {
  redirect('/admin/novo/teste-irmao/memoria/fotos');
}
