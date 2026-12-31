import { redirect } from 'next/navigation';

/** A galeria mora em Gestões (Luís, 31/12/2026); este endereço continua abrindo nela. */
export default function PublicExVeneraveisPage() {
  redirect('/inicio/gestoes#galeria-de-honra');
}
