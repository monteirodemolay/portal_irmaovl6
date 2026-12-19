import {
  BookOpen,
  CalendarDays,
  Feather,
  GraduationCap,
  KeyRound,
  Landmark,
  Megaphone,
  PenLine,
  ScrollText,
  Settings,
  Users,
} from '@vl6/ui';
import type { AdminWorkspaceArea } from '@/modules/admin/lib/admin-tool-directory';

const ICONES = {
  publicar: PenLine,
  irmaos: Users,
  agenda: CalendarDays,
  comunicacao: Megaphone,
  biblioteca: BookOpen,
  acervo: Landmark,
  conhecimento: GraduationCap,
  auditoria: ScrollText,
  acessos: KeyRound,
  sistema: Settings,
  palavra: Feather,
} as const;

/** Ícone do card de um módulo da Gestão VL6. */
export function IconeModulo({ modulo }: { modulo: AdminWorkspaceArea | 'palavra' }) {
  const Icone = ICONES[modulo];
  return <Icone size={30} strokeWidth={1.6} aria-hidden="true" />;
}
