'use client';

import { useState } from 'react';
import {
  AREA_ATUACAO_KEYS,
  AREA_ATUACAO_LABELS,
  ESPECIALIZACAO_BY_AREA,
  ESPECIALIZACAO_LABELS,
  type AreaAtuacaoKey,
} from '@vl6/shared';
import type { MemberCentralProfile } from '@vl6/domain';
import { Input, Select } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';

/** Área de atuação e especialização, iguais para o Irmão e para a Gestão. */
export function AreaAtuacaoCampos({
  profile,
}: {
  profile: Pick<
    MemberCentralProfile,
    'areaAtuacao' | 'areaAtuacaoOutra' | 'especializacao' | 'especializacaoOutra'
  > | null;
}) {
  const [area, setArea] = useState<AreaAtuacaoKey | ''>(profile?.areaAtuacao ?? '');
  const [especializacao, setEspecializacao] = useState(profile?.especializacao ?? '');
  const opcoes = area ? (ESPECIALIZACAO_BY_AREA[area] ?? []) : [];
  return (
    <>
      <FormField label="Área de atuação" htmlFor="areaAtuacao">
        <Select
          id="areaAtuacao"
          name="areaAtuacao"
          value={area}
          onChange={(event) => {
            setArea(event.target.value as AreaAtuacaoKey);
            setEspecializacao('');
          }}
        >
          <option value="">Selecione</option>
          {AREA_ATUACAO_KEYS.map((key) => (
            <option key={key} value={key}>
              {AREA_ATUACAO_LABELS[key]}
            </option>
          ))}
        </Select>
      </FormField>
      {area === 'outra' && (
        <FormField label="Qual área?" htmlFor="areaAtuacaoOutra">
          <Input
            id="areaAtuacaoOutra"
            name="areaAtuacaoOutra"
            defaultValue={profile?.areaAtuacaoOutra ?? ''}
          />
        </FormField>
      )}
      {area !== 'outra' && opcoes.length > 0 && (
        <FormField label="Especialização" htmlFor="especializacao">
          <Select
            id="especializacao"
            name="especializacao"
            value={especializacao}
            onChange={(event) => setEspecializacao(event.target.value)}
          >
            <option value="">Selecione</option>
            {opcoes.map((key) => (
              <option key={key} value={key}>
                {ESPECIALIZACAO_LABELS[key] ?? key}
              </option>
            ))}
          </Select>
        </FormField>
      )}
      {especializacao === 'outra' && (
        <FormField label="Qual especialização?" htmlFor="especializacaoOutra">
          <Input
            id="especializacaoOutra"
            name="especializacaoOutra"
            defaultValue={profile?.especializacaoOutra ?? ''}
          />
        </FormField>
      )}
    </>
  );
}
