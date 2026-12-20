import { redirect } from 'next/navigation';

/** Negócios antigos da Central saíram (20/12/2026): empresas ficam no VL6 Business. */
export default function NegociosAntigosPage() {
  redirect('/business');
}
