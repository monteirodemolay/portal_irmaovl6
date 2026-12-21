import Link from '@/components/link';
import { card, subtitulo, titulo } from '@/modules/business/components/ui';

export const metadata = { title: 'Regras de uso · VL6 Business' };

/** Regras de uso do VL6 Business (aceite em "Adicionar atividade"). */
export default function RegrasBusinessPage() {
  const regras = [
    'O VL6 Business é fechado aos Irmãos logados. Nada aparece no site público.',
    'Cada Irmão responde pelo que publica: dados verdadeiros, atualizados e sem exageros.',
    'Não há avaliações, notas nem recomendações entre Irmãos. Ninguém julga a competência de ninguém.',
    'Em órgão público, o Irmão mostra só onde trabalha. Nada de oferecer facilidade, agenda pessoal ou “furar fila”. Marcação sempre pelo canal oficial.',
    'Telefone pessoal só aparece se o próprio Irmão autorizar.',
    'Registros e certificações são informados pelo Irmão. O Portal não confere documentos.',
    'Indicados (familiares e pessoas de confiança) só com autorização da pessoa. O cadastro vence em 90 dias.',
    'Portfólio sem nome de cliente, salvo autorização dele.',
    'Benefício ao Irmão vale só com a tela ao vivo do Portal. Print não vale.',
    'A empresa em destaque é sorteada a cada visita. A Administração nunca escolhe destaque.',
    'Os totais da página (visitas, contatos, benefícios) nunca mostram quem visitou.',
    'Qualquer Irmão pode denunciar conteúdo fora destas regras. A Administração analisa e pode retirar a página do ar.',
    'Toda alteração fica registrada no histórico.',
  ];
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link href="/business" className="w-fit text-sm font-bold text-[#43536b] underline">
        ← VL6 Business
      </Link>
      <section className={card}>
        <h1 className={titulo}>Regras de uso do VL6 Business</h1>
        <h2 className={`${subtitulo} mt-4`}>Para o bem de todos</h2>
        <ol className="mt-2 grid list-decimal gap-2 pl-5 text-[15px] leading-relaxed">
          {regras.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ol>
      </section>
    </div>
  );
}
