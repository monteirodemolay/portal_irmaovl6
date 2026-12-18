'use client';

import { useState } from 'react';
import {
  BUSINESS_PAGE_KINDS,
  BUSINESS_PAGE_KIND_LABELS,
  type BusinessPage,
  type BusinessPageKind,
} from '@vl6/domain';
import {
  adicionarPortfolioAction,
  consultarCnpjAction,
  enviarCatalogoAction,
  enviarLogoAction,
  removerPortfolioAction,
  salvarPaginaAction,
} from '../actions/business-actions';
import { FormBusiness } from './form-status';
import { ListEditor } from './list-editor';
import { ajuda, botaoSecundario, campo, card, grade2, rotulo, subtitulo } from './ui';

type PaginaEditavel = Omit<BusinessPage, 'createdAt' | 'updatedAt' | 'deletedAt'>;

function Campo({
  nome,
  label,
  valor,
  dica,
  area,
  tipo = 'text',
  placeholder,
  obrigatorio,
}: {
  nome: string;
  label: string;
  valor?: string | number | null;
  dica?: string;
  area?: boolean;
  tipo?: string;
  placeholder?: string;
  obrigatorio?: boolean;
}) {
  return (
    <label className={rotulo}>
      {label}
      {area ? (
        <textarea
          name={nome}
          defaultValue={valor ?? ''}
          placeholder={placeholder}
          className={`${campo} min-h-28`}
        />
      ) : (
        <input
          name={nome}
          type={tipo}
          defaultValue={valor ?? ''}
          placeholder={placeholder}
          className={campo}
          required={obrigatorio}
        />
      )}
      {dica && <span className={ajuda}>{dica}</span>}
    </label>
  );
}

/**
 * Editor da vitrine (seção 19 da especificação v3). Só nome, tipo e um
 * contato são essenciais; o resto é opcional e some da página se vazio.
 */
export function PageEditor({
  page,
  categorias,
}: {
  page: PaginaEditavel | null;
  categorias: string[];
}) {
  const [tipo, setTipo] = useState<BusinessPageKind>(page?.tipo ?? 'empresa');
  const [cnpjMsg, setCnpjMsg] = useState<string | null>(null);
  const publico = tipo === 'orgao' || tipo === 'instituicao';

  async function buscarCnpj() {
    const input = document.querySelector<HTMLInputElement>('input[name="cnpj"]');
    if (!input?.value) return setCnpjMsg('Digite o CNPJ.');
    setCnpjMsg('Consultando…');
    const r = await consultarCnpjAction(input.value);
    if (!r.ok) return setCnpjMsg(r.erro);
    const razao = document.querySelector<HTMLInputElement>('input[name="razaoSocial"]');
    const cidade = document.querySelector<HTMLInputElement>('input[name="cidade"]');
    const nome = document.querySelector<HTMLInputElement>('input[name="nome"]');
    if (razao) razao.value = r.nome;
    if (cidade && r.cidade && !cidade.value) cidade.value = r.cidade;
    if (nome && !nome.value) nome.value = r.nome;
    setCnpjMsg('Dados encontrados. Confira antes de salvar.');
  }

  return (
    <div className="grid min-w-0 gap-4">
      <FormBusiness
        action={salvarPaginaAction}
        rotuloBotao={page ? 'Salvar página' : 'Criar página'}
        className="grid min-w-0 gap-4"
      >
        {page && <input type="hidden" name="pageId" value={page.id} />}

        <section className={card}>
          <h2 className={subtitulo}>Identificação</h2>
          <div className={`${grade2} mt-3`}>
            <label className={rotulo}>
              Tipo
              <select
                name="tipo"
                value={tipo}
                onChange={(e) => setTipo(e.target.value as BusinessPageKind)}
                className={campo}
              >
                {BUSINESS_PAGE_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {BUSINESS_PAGE_KIND_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <Campo nome="nome" label="Nome" valor={page?.nome} obrigatorio />
            <label className={rotulo}>
              Categoria
              <input
                name="categoria"
                list="vl6b-categorias"
                defaultValue={page?.categoria ?? ''}
                className={campo}
                placeholder="Escolha ou escreva uma nova"
              />
              <datalist id="vl6b-categorias">
                {categorias.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <span className={ajuda}>Não achou? Escreva a nova; ela entra na lista na hora.</span>
            </label>
            <Campo nome="cidade" label="Cidade" valor={page?.cidade} placeholder="Rio Verde" />
            {!publico && (
              <label className={rotulo}>
                CNPJ (opcional)
                <span className="flex min-w-0 gap-2">
                  <input
                    name="cnpj"
                    defaultValue={page?.cnpj ?? ''}
                    className={`${campo} flex-1`}
                    inputMode="numeric"
                  />
                  <button type="button" onClick={buscarCnpj} className={botaoSecundario}>
                    Buscar
                  </button>
                </span>
                <span className={ajuda}>
                  {cnpjMsg ?? 'Busca a razão social e a cidade na base pública. Você confere.'}
                </span>
              </label>
            )}
            {!publico && (
              <Campo nome="razaoSocial" label="Razão social" valor={page?.razaoSocial} />
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Contato</h2>
          <div className={`${grade2} mt-3`}>
            <Campo nome="telefone" label="Telefone" valor={page?.telefone} tipo="tel" />
            <Campo nome="whatsapp" label="WhatsApp da empresa" valor={page?.whatsapp} tipo="tel" />
            <Campo nome="email" label="E-mail" valor={page?.email} tipo="email" />
            <Campo nome="site" label="Site" valor={page?.site} placeholder="exemplo.com.br" />
            <Campo nome="endereco" label="Endereço" valor={page?.endereco} />
            <Campo
              nome="horario"
              label="Horário"
              valor={page?.horario}
              placeholder="Seg. a sex., 8h às 18h"
            />
            <Campo
              nome="instagram"
              label="Instagram"
              valor={page?.instagram}
              placeholder="@empresa"
            />
            <Campo nome="facebook" label="Facebook" valor={page?.facebook} />
            <Campo nome="linkedin" label="LinkedIn" valor={page?.linkedin} />
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Sobre</h2>
          <div className="mt-3 grid gap-3">
            {!publico && (
              <Campo
                nome="linhaFornecimento"
                label="O que a empresa oferece (linha de fornecimento)"
                valor={page?.linhaFornecimento}
                area
                placeholder="Ex.: ferramentas, cimento, elétrica e hidráulica"
                dica="É a forma principal de dizer o que vocês vendem ou fazem. Entra na busca. Não precisa cadastrar item por item."
              />
            )}
            <Campo
              nome="sobre"
              label="Apresentação"
              valor={page?.sobre}
              area
              placeholder="História, como trabalham, para quem"
            />
            <div className={grade2}>
              <Campo nome="fundacao" label="Ano de fundação" valor={page?.fundacao} tipo="number" />
              <Campo
                nome="regioesAtendidas"
                label="Cidades ou regiões atendidas"
                valor={page?.regioesAtendidas}
              />
              <Campo nome="diferenciais" label="Diferenciais" valor={page?.diferenciais} />
              <Campo nome="missao" label="Missão" valor={page?.missao} />
            </div>
          </div>
        </section>

        {!publico && (
          <section className={card}>
            <h2 className={subtitulo}>Benefício ao Irmão</h2>
            <p className={ajuda}>Aparece só para Irmão logado, com a tela de benefício ao vivo.</p>
            <div className={`${grade2} mt-3`}>
              <Campo
                nome="beneficioPercentual"
                label="Desconto (%)"
                valor={page?.beneficio?.percentual}
                tipo="number"
              />
              <Campo
                nome="beneficioCondicao"
                label="Ou condição especial"
                valor={page?.beneficio?.condicao}
                placeholder="Entrega grátis"
              />
            </div>
            <div className="mt-3">
              <Campo
                nome="beneficioTexto"
                label="Como usar"
                valor={page?.beneficio?.texto}
                placeholder="Apresente a tela Benefício VL6 no caixa."
              />
            </div>
          </section>
        )}

        <section className={card}>
          <h2 className={subtitulo}>Registros e certificações</h2>
          <p className={ajuda}>
            CNPJ, conselho (CREA, CRC, CRM), alvarás, ISO, selos, revenda autorizada. Aparece como
            “informado pelo Irmão”.
          </p>
          <div className="mt-3">
            <ListEditor
              nome="registros"
              inicial={page?.registros ?? []}
              rotuloAdicionar="Adicionar registro"
              campos={[
                { chave: 'tipo', rotulo: 'Tipo', placeholder: 'CREA-GO' },
                { chave: 'descricao', rotulo: 'Número ou descrição', placeholder: '123456/D' },
              ]}
            />
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Equipe</h2>
          <p className={ajuda}>
            Só nome e função, sem contato. Os Irmãos vinculados aparecem sozinhos.
          </p>
          <div className="mt-3">
            <ListEditor
              nome="equipe"
              inicial={page?.equipe ?? []}
              rotuloAdicionar="Adicionar pessoa"
              campos={[
                { chave: 'nome', rotulo: 'Nome' },
                { chave: 'funcao', rotulo: 'Função' },
              ]}
            />
          </div>
        </section>

        {publico && (
          <section className={card}>
            <h2 className={subtitulo}>Unidades</h2>
            <p className={ajuda}>Ex.: Secretaria de Saúde com UBS Centro e Hospital Municipal.</p>
            <div className="mt-3">
              <ListEditor
                nome="unidades"
                inicial={page?.unidades ?? []}
                rotuloAdicionar="Adicionar unidade"
                campos={[
                  { chave: 'nome', rotulo: 'Unidade' },
                  { chave: 'endereco', rotulo: 'Endereço' },
                ]}
              />
            </div>
          </section>
        )}

        {!publico && (
          <section className={card}>
            <h2 className={subtitulo}>Produtos e serviços (opcional)</h2>
            <p className={ajuda}>
              Só se quiser destacar alguns. Sem preço, aparece “Sob orçamento”.
            </p>
            <div className="mt-3">
              <ListEditor
                nome="produtos"
                max={200}
                inicial={(page?.produtos ?? []).map((p) => ({ ...p, preco: p.preco ?? '' }))}
                rotuloAdicionar="Adicionar produto ou serviço"
                campos={[
                  { chave: 'nome', rotulo: 'Nome' },
                  { chave: 'preco', rotulo: 'Preço (vazio = sob orçamento)', placeholder: '38,90' },
                  { chave: 'descricao', rotulo: 'Descrição', largo: true },
                ]}
              />
            </div>
          </section>
        )}
      </FormBusiness>

      {page && (
        <>
          <section className={card}>
            <h2 className={subtitulo}>Logo</h2>
            <FormBusiness
              action={enviarLogoAction}
              rotuloBotao="Enviar logo"
              className="mt-3 grid gap-2"
            >
              <input type="hidden" name="pageId" value={page.id} />
              <input type="file" name="logo" accept="image/*" required className={campo} />
              <span className={ajuda}>
                JPG, PNG, WEBP, SVG ou GIF até 8 MB. Guardada no Wix Media.
              </span>
            </FormBusiness>
          </section>

          {!publico && (
            <section className={card}>
              <h2 className={subtitulo}>Portfólio ({page.portfolio.length} de 12)</h2>
              <p className={ajuda}>
                Trabalhos feitos: obras, projetos, eventos. Sem nome de cliente, salvo autorização
                dele.
              </p>
              {page.portfolio.length > 0 && (
                <ul className="mt-3 grid gap-2">
                  {page.portfolio.map((item) => (
                    <li
                      key={item.id}
                      className="flex min-w-0 items-center justify-between gap-2 rounded-2xl bg-[#fbf8f0] p-2 text-sm"
                    >
                      <span className="min-w-0 break-words">
                        <b>{item.titulo}</b> · {item.tipo === 'video' ? 'vídeo' : 'foto'}
                      </span>
                      <FormBusiness
                        action={removerPortfolioAction}
                        rotuloBotao="Remover"
                        classeBotao="text-sm font-bold text-[#8a1c1c] underline"
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="pageId" value={page.id} />
                        <input type="hidden" name="itemId" value={item.id} />
                      </FormBusiness>
                    </li>
                  ))}
                </ul>
              )}
              {page.portfolio.length < 12 && (
                <FormBusiness
                  action={adicionarPortfolioAction}
                  rotuloBotao="Incluir no portfólio"
                  className="mt-3 grid gap-2"
                  resetar
                >
                  <input type="hidden" name="pageId" value={page.id} />
                  <div className={grade2}>
                    <Campo
                      nome="titulo"
                      label="Título"
                      placeholder="Galpão rural, 1.200 m²"
                      obrigatorio
                    />
                    <Campo nome="ano" label="Ano" placeholder="2025" />
                  </div>
                  <Campo nome="descricao" label="Uma linha de descrição" />
                  <label className={rotulo}>
                    Foto
                    <input type="file" name="foto" accept="image/*" className={campo} />
                  </label>
                  <Campo
                    nome="video"
                    label="ou link do YouTube"
                    placeholder="https://youtu.be/..."
                  />
                </FormBusiness>
              )}
            </section>
          )}

          {!publico && (
            <section className={card}>
              <h2 className={subtitulo}>Catálogo ou apresentação em PDF</h2>
              {page.catalogoUrl && (
                <FormBusiness
                  action={enviarCatalogoAction}
                  rotuloBotao="Remover catálogo"
                  classeBotao="text-sm font-bold text-[#8a1c1c] underline"
                  className="mt-2 grid gap-2"
                >
                  <input type="hidden" name="pageId" value={page.id} />
                  <input type="hidden" name="remover" value="1" />
                  <p className="text-sm">
                    Atual:{' '}
                    <a
                      className="font-bold underline"
                      href={page.catalogoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {page.catalogoNome ?? 'Catálogo'}
                    </a>
                  </p>
                </FormBusiness>
              )}
              <FormBusiness
                action={enviarCatalogoAction}
                rotuloBotao="Enviar PDF"
                className="mt-3 grid gap-2"
              >
                <input type="hidden" name="pageId" value={page.id} />
                <Campo nome="catalogoNome" label="Nome do arquivo" placeholder="Catálogo 2026" />
                <input
                  type="file"
                  name="catalogo"
                  accept="application/pdf"
                  required
                  className={campo}
                />
                <span className={ajuda}>PDF até 20 MB. Guardado no Wix Media.</span>
              </FormBusiness>
            </section>
          )}
        </>
      )}
    </div>
  );
}
