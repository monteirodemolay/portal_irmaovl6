import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Os negócios antigos da Central foram descontinuados (20/12/2026). Empresas,
// serviços e vagas dos Irmãos ficam no VL6 Business.
export default function NegociosIrmaoPage() {
  redirect('/business');
}
