import Link from '@/components/link';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { ResetPanel } from './reset-panel';

export const metadata = {
  title: 'Ensaios da Cripta | Portal VL6',
  robots: { index: false, follow: false },
};

const ENSAIOS = [
  {
    href: '/admin/cripta/ensaios/demonstracao',
    titulo: 'Demonstração',
    texto: 'Apresenta a Cripta a um Irmão, com conteúdo fictício.',
  },
  {
    href: '/admin/cripta/ensaios/laboratorio',
    titulo: 'Laboratório',
    texto: 'Testa a guarda e a abertura de uma carta fictícia, só neste aparelho.',
  },
];

/** Tudo o que é ensaio fica aqui, separado da administração da Cripta (documento 41). */
export default async function EnsaiosDaCriptaPage() {
  await requirePagePermission('tenant:manage');
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <div>
        <h1 className="vl6-titulo-tela">Ensaios da Cripta</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          Para treinar e demonstrar. A Demonstração e o Laboratório não usam cartas reais.
        </p>
      </div>
      <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
        {ENSAIOS.map((ensaio) => (
          <li key={ensaio.href} className="min-w-0">
            <Link href={ensaio.href} className={`${ui.link} block h-full`}>
              <span className={ui.linkTitulo}>{ensaio.titulo}</span>
              <span className={ui.linkTexto}>{ensaio.texto}</span>
            </Link>
          </li>
        ))}
      </ul>
      <section className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-3">
        <p className="m-0 text-sm font-semibold text-red-800">
          Daqui para baixo, apaga dados de verdade e não tem volta. Não faz parte do ciclo anual.
        </p>
        <ResetPanel />
      </section>
    </div>
  );
}
