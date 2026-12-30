'use client';

import { useState } from 'react';
import { MAX_CERTIFICADOS } from '@vl6/shared';
import type { CentralCertificateEntry } from '@vl6/domain';
import { Button, Input } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import { deMesAno, mesAnoPorExtenso, paraMesAno } from '@/lib/membership/periodo-do-curriculo';
import { ItemDoCurriculo, MesAno } from './curriculo-item';

interface CertificadoDraft {
  id: string;
  nome: string;
  organizacao: string;
  cargaHoraria: string;
  emissao: string;
  validade: string;
  credencialId: string;
  credencialUrl: string;
}

function toDraft(c: CentralCertificateEntry): CertificadoDraft {
  return {
    id: c.id,
    nome: c.nome,
    organizacao: c.organizacao ?? '',
    cargaHoraria: c.cargaHoraria ?? '',
    emissao: paraMesAno(c.dataEmissao, c.emissaoSemMes),
    validade: paraMesAno(c.dataValidade, c.validadeSemMes),
    credencialId: c.credencialId ?? '',
    credencialUrl: c.credencialUrl ?? '',
  };
}

function emBranco({ id: _id, ...resto }: CertificadoDraft): boolean {
  return Object.values(resto).every((v) => !v.trim());
}

/** "Licenças e certificados" no modelo do LinkedIn: só o nome é obrigatório. */
export function CertificatesEditor({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue: CentralCertificateEntry[];
}) {
  const [items, setItems] = useState<CertificadoDraft[]>(() => defaultValue.map(toDraft));
  const [aberto, setAberto] = useState<string | null>(null);

  function update(id: string, patch: Partial<CertificadoDraft>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function adicionar() {
    const novo: CertificadoDraft = {
      id: crypto.randomUUID(),
      nome: '',
      organizacao: '',
      cargaHoraria: '',
      emissao: '',
      validade: '',
      credencialId: '',
      credencialUrl: '',
    };
    setItems((current) => [novo, ...current.filter((item) => !emBranco(item))]);
    setAberto(novo.id);
  }

  const payload = items
    .filter((item) => !emBranco(item))
    .map((item) => {
      const emissao = deMesAno(item.emissao);
      const validade = deMesAno(item.validade);
      const url = item.credencialUrl.trim();
      return {
        id: item.id,
        nome: item.nome.trim(),
        organizacao: item.organizacao.trim() || null,
        cargaHoraria: item.cargaHoraria.trim() || null,
        dataEmissao: emissao.data,
        emissaoSemMes: emissao.semMes,
        dataValidade: validade.data,
        validadeSemMes: validade.semMes,
        credencialId: item.credencialId.trim() || null,
        // Quem cola "site.com/abc" não precisa saber do https.
        credencialUrl: url ? (/^[a-z][a-z0-9+.-]*:/i.test(url) ? url : `https://${url}`) : null,
      };
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {items.length < MAX_CERTIFICADOS && (
        <Button type="button" variant="outline" className="w-fit" onClick={adicionar}>
          + Adicionar certificado
        </Button>
      )}
      {items.map((item) => (
        <ItemDoCurriculo
          key={item.id}
          titulo={item.nome}
          subtitulo={item.organizacao}
          detalhe={
            [
              item.emissao ? `emitido em ${mesAnoPorExtenso(item.emissao)}` : null,
              item.validade ? `vale até ${mesAnoPorExtenso(item.validade)}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || null
          }
          aberto={aberto === item.id || (!emBranco(item) && !item.nome.trim())}
          podeConcluir={Boolean(item.nome.trim())}
          onAbrir={() => setAberto(item.id)}
          onConcluir={() => setAberto(null)}
          onRemover={() => setItems((current) => current.filter((i) => i.id !== item.id))}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Nome do certificado ou licença" htmlFor={`cert-nome-${item.id}`}>
              <Input
                id={`cert-nome-${item.id}`}
                placeholder="Ex.: Formação de pregoeiros"
                required={!emBranco(item)}
                maxLength={160}
                value={item.nome}
                onChange={(e) => update(item.id, { nome: e.target.value })}
              />
            </FormField>
            <FormField label="Quem emitiu" htmlFor={`cert-org-${item.id}`}>
              <Input
                id={`cert-org-${item.id}`}
                list="formacao-instituicoes-conhecidas"
                maxLength={160}
                value={item.organizacao}
                onChange={(e) => update(item.id, { organizacao: e.target.value })}
              />
            </FormField>
            <MesAno
              id={`cert-emissao-${item.id}`}
              rotulo="Emissão"
              valor={item.emissao}
              onChange={(emissao) => update(item.id, { emissao })}
            />
            <MesAno
              id={`cert-validade-${item.id}`}
              rotulo="Validade, se houver"
              anosAFrente={20}
              valor={item.validade}
              onChange={(validade) => update(item.id, { validade })}
            />
            <FormField label="Carga horária (opcional)" htmlFor={`cert-carga-${item.id}`}>
              <Input
                id={`cert-carga-${item.id}`}
                placeholder="Ex.: 40 h"
                maxLength={20}
                value={item.cargaHoraria}
                onChange={(e) => update(item.id, { cargaHoraria: e.target.value })}
              />
            </FormField>
            <FormField label="Código da credencial (opcional)" htmlFor={`cert-id-${item.id}`}>
              <Input
                id={`cert-id-${item.id}`}
                maxLength={100}
                value={item.credencialId}
                onChange={(e) => update(item.id, { credencialId: e.target.value })}
              />
            </FormField>
            <FormField label="Link da credencial (opcional)" htmlFor={`cert-url-${item.id}`}>
              <Input
                id={`cert-url-${item.id}`}
                inputMode="url"
                maxLength={490}
                value={item.credencialUrl}
                onChange={(e) => update(item.id, { credencialUrl: e.target.value })}
              />
            </FormField>
          </div>
        </ItemDoCurriculo>
      ))}
      <input type="hidden" name={name} value={JSON.stringify(payload)} />
    </div>
  );
}
