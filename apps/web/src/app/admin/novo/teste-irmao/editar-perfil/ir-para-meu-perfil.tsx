'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from '@/components/link';
import { MEU_PERFIL_PATH, editarMeuPerfil } from '@/lib/membership/portal-paths';
import { parteDaAncora } from '@/lib/membership/partes-do-perfil';

/** A âncora só existe no navegador, por isso o desvio é feito aqui. */
export function IrParaMeuPerfil() {
  const router = useRouter();
  useEffect(() => {
    const parte = parteDaAncora(window.location.hash);
    router.replace(parte ? editarMeuPerfil(parte) : MEU_PERFIL_PATH);
  }, [router]);
  return (
    <p className="m-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 text-[15px] text-[#43536b]">
      A edição agora fica no próprio perfil.{' '}
      <Link href={MEU_PERFIL_PATH} className="font-extrabold text-[#8a6a1f] underline">
        Abrir o Meu perfil
      </Link>
    </p>
  );
}
