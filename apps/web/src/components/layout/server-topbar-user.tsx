import type { ComponentProps } from 'react';
import type { AuthContext } from '@vl6/domain';
import { TopbarUser } from './topbar-user';

type Props = ComponentProps<typeof TopbarUser> & { authContext: AuthContext };

/**
 * Topo da casca antiga (só a Cripta no projetor ainda usa). O sino é só um
 * atalho com o número de não lidas, então não carrega mais a lista.
 */
export function ServerTopbarUser({ authContext: _authContext, ...props }: Props) {
  return <TopbarUser {...props} />;
}
