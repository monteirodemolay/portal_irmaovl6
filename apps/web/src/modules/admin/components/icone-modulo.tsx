import {
  BookOpen,
  Briefcase,
  CalendarDays,
  Feather,
  GraduationCap,
  Handshake,
  Landmark,
  Lock,
  Megaphone,
  PenLine,
  Settings,
  Users,
} from '@vl6/ui';
import type { AdminWorkspaceArea } from '@/modules/admin/lib/admin-tool-directory';

const ICONES = {
  irmaos: Users,
  agenda: CalendarDays,
  comunicacao: Megaphone,
  biblioteca: BookOpen,
  memoria: Landmark,
  conhecimento: GraduationCap,
  business: Briefcase,
  paramaconicas: Handshake,
  cripta: Lock,
  administracao: Settings,
  publicar: PenLine,
  palavra: Feather,
} as const;

/** Ícone do card de um módulo da Gestão VL6. */
export function IconeModulo({ modulo }: { modulo: AdminWorkspaceArea | 'palavra' | 'publicar' }) {
  const Icone = ICONES[modulo];
  return <Icone size={30} strokeWidth={1.6} aria-hidden="true" />;
}
