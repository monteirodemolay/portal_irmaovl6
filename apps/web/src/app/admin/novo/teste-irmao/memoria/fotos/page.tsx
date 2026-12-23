import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { loadMemoriaAlbuns } from '@/modules/archive/lib/memoria-loaders';
import {
  agruparPorAno,
  anosDisponiveis,
  filtrarAlbuns,
  lerTipoAlbum,
  MEMORIA_BASE,
  resumoAlbum,
  type MemoriaAlbumTipo,
} from '@/modules/archive/lib/memoria-portas';
import { formatarData, linkAcao, linkAtivo, safe, vazio, card } from '../../etapa2-ui';
import { CabecalhoPorta, CapaOuMarca, TituloDoAno } from '../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Fotos e vídeos · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

const TIPOS: Array<{ chave: MemoriaAlbumTipo; rotulo: string }> = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'fotos', rotulo: 'Só fotos' },
  { chave: 'videos', rotulo: 'Só vídeos' },
];

function hrefFiltro(tipo: MemoriaAlbumTipo, ano?: number): string {
  const q = new URLSearchParams();
  if (tipo !== 'todos') q.set('tipo', tipo);
  if (ano) q.set('ano', String(ano));
  const s = q.toString();
  return `${MEMORIA_BASE}/fotos${s ? `?${s}` : ''}`;
}

export default async function MemoriaFotosPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; ano?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const tipo = lerTipoAlbum(params.tipo);
  const todos = (await safe(() => loadMemoriaAlbuns(createServerContainer(), session))) ?? [];
  const anos = anosDisponiveis(todos.map((a) => a.data));
  const ano = anos.find((a) => String(a) === params.ano);
  const lista = filtrarAlbuns(todos, tipo).filter((a) => !ano || a.data.getFullYear() === ano);
  const grupos = agruparPorAno(lista, (a) => a.data);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Fotos e vídeos"
        descricao="Cada evento ou notícia com fotos vira um álbum. Toque em um álbum para ver as fotos em tela cheia."
      >
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          {TIPOS.map((t) => (
            <Link
              key={t.chave}
              href={hrefFiltro(t.chave, ano)}
              aria-current={tipo === t.chave ? 'page' : undefined}
              className={tipo === t.chave ? linkAtivo : linkAcao}
            >
              {t.rotulo}
            </Link>
          ))}
        </p>
        {anos.length > 1 ? (
          <p className="m-0 mt-2 flex flex-wrap gap-2">
            <Link href={hrefFiltro(tipo)} className={!ano ? linkAtivo : linkAcao}>
              Todos os anos
            </Link>
            {anos.map((a) => (
              <Link
                key={a}
                href={hrefFiltro(tipo, a)}
                aria-current={ano === a ? 'page' : undefined}
                className={ano === a ? linkAtivo : linkAcao}
              >
                {a}
              </Link>
            ))}
          </p>
        ) : null}
      </CabecalhoPorta>

      {grupos.length === 0 ? (
        <section className={card}>
          <p className={vazio}>
            Nenhum álbum neste recorte. Álbuns de sessões, solenidades e eventos aparecem aqui assim
            que forem publicados.
          </p>
        </section>
      ) : (
        grupos.map((grupo) => (
          <section key={grupo.ano} className={`${card} grid gap-4`}>
            <TituloDoAno ano={grupo.ano} />
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {grupo.itens.map((album) => (
                <Link
                  key={album.key}
                  href={album.href}
                  className="grid min-w-0 content-start gap-2 rounded-2xl border border-[#e7dfca] bg-white p-2 hover:border-[#c9a54a]"
                >
                  <CapaOuMarca
                    src={album.capa}
                    rotulo={album.videos && !album.fotos ? 'Vídeo' : 'Álbum'}
                  />
                  <span className="px-2 font-extrabold leading-snug text-[#0b1f3a]">
                    {album.titulo}
                  </span>
                  <span className="px-2 pb-2 text-sm text-[#43536b]">
                    {[formatarData(album.data), resumoAlbum(album)].filter(Boolean).join(' · ')}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
