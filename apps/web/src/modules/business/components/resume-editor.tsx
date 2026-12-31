'use client';

import type { BusinessResume } from '@vl6/domain';
import { removerCurriculoAction, salvarCurriculoAction } from '../actions/business-actions';
import { FormBusiness } from './form-status';
import { ListEditor } from './list-editor';
import { ajuda, campo, card, grade2, rotulo, subtitulo } from './ui';
import type { ReactNode } from 'react';

type Curriculo = Omit<
  BusinessResume,
  'createdAt' | 'updatedAt' | 'deletedAt' | 'venceEm' | 'autorizacaoConfirmadaEm'
>;

const NIVEIS = [
  'Ensino médio',
  'Técnico',
  'Graduação',
  'Especialização',
  'MBA',
  'Mestrado',
  'Doutorado',
  'Pós-doutorado',
];

/**
 * Currículo do Irmão: o que já está no perfil (formações, certificados,
 * empregos, competências, resumo e Lattes) aparece só para leitura e se edita
 * lá, num cadastro só (30/12/2026). O indicado não tem perfil e preenche tudo.
 *
 * Currículo no modelo do Lattes, simplificado (seção 12 da especificação):
 * resumo, formação, formação complementar, atuação, idiomas, áreas,
 * produções e informações adicionais. Arquivo anexo opcional (Wix Media,
 * pasta Restrito). Sem IA: preenchimento manual.
 */
export function ResumeEditor({
  resume,
  tipo,
  doPerfil = null,
  mostraPerfil = false,
  correcao = false,
}: {
  resume: Curriculo | null;
  tipo: 'irmao' | 'indicado';
  /** Resumo do que vem do perfil do Irmão, só para leitura. */
  doPerfil?: ReactNode;
  mostraPerfil?: boolean;
  /** Administração corrigindo o currículo de outro Irmão. */
  correcao?: boolean;
}) {
  const indicado = tipo === 'indicado';
  return (
    <div className="grid min-w-0 gap-4">
      <FormBusiness
        action={salvarCurriculoAction}
        rotuloBotao={indicado ? 'Salvar indicado' : 'Salvar currículo'}
        className="grid min-w-0 gap-4"
      >
        {resume && <input type="hidden" name="resumeId" value={resume.id} />}
        <input type="hidden" name="tipo" value={tipo} />

        {indicado && (
          <section className={card}>
            <h2 className={subtitulo}>Quem você indica</h2>
            <div className={`${grade2} mt-3`}>
              <label className={rotulo}>
                Nome completo
                <input
                  name="indicadoNome"
                  required
                  defaultValue={resume?.indicadoNome ?? ''}
                  className={campo}
                />
              </label>
              <label className={rotulo}>
                Parentesco ou relação
                <input
                  name="indicadoParentesco"
                  defaultValue={resume?.indicadoParentesco ?? ''}
                  className={campo}
                  placeholder="Sobrinho, cunhada, pessoa de confiança"
                />
              </label>
            </div>
            {correcao ? (
              <p className={ajuda}>A correção não renova o prazo de 90 dias do cadastro.</p>
            ) : (
              <label className="mt-3 flex min-h-11 items-start gap-2 text-sm">
                <input type="checkbox" name="autorizacao" required className="mt-1 h-5 w-5" />
                <span>
                  Confirmo que a pessoa autorizou este cadastro. Vale 90 dias; ao salvar de novo,
                  renova.
                </span>
              </label>
            )}
          </section>
        )}

        <section className={card}>
          <h2 className={subtitulo}>Resumo</h2>
          <div className="mt-3 grid gap-3">
            <label className={rotulo}>
              Título profissional
              <input
                name="titulo"
                defaultValue={resume?.titulo ?? ''}
                className={campo}
                placeholder="Administrador, analista de licitações"
              />
            </label>
            {indicado && (
              <label className={rotulo}>
                Resumo
                <textarea
                  name="resumo"
                  defaultValue={resume?.resumo ?? ''}
                  className={`${campo} min-h-28`}
                />
              </label>
            )}
          </div>
        </section>

        {!indicado && (
          <section className={card}>
            <h2 className={subtitulo}>{correcao ? 'Do perfil do Irmão' : 'Do seu perfil'}</h2>
            <div className="mt-3 grid min-w-0 gap-3">{doPerfil}</div>
            {!correcao && (
              <>
                <label className="mt-3 flex min-h-11 items-start gap-2 text-sm font-bold">
                  <input
                    type="checkbox"
                    name="usaDadosDoPerfil"
                    defaultChecked={mostraPerfil}
                    className="mt-0.5 h-5 w-5 shrink-0"
                  />
                  Mostrar estes dados no currículo
                </label>
                <p className={ajuda}>
                  Marcado, todo Irmão logado que abrir o currículo vê estes dados, mesmo com a parte
                  profissional fechada na Privacidade do perfil.
                </p>
              </>
            )}
          </section>
        )}

        <section className={card}>
          <h2 className={subtitulo}>Disponibilidade para trabalho</h2>
          <div className={`${grade2} mt-3`}>
            <label className={rotulo}>
              Situação
              <select
                name="disponibilidade"
                defaultValue={resume?.disponibilidade ?? (indicado ? 'disponivel' : 'nao')}
                className={campo}
              >
                <option value="nao">Não estou buscando</option>
                <option value="aberto">Aberto a oportunidades</option>
                <option value="disponivel">Disponível para trabalho</option>
              </select>
            </label>
            <label className={rotulo}>
              Quem vê
              <select
                name="visibilidade"
                defaultValue={resume?.visibilidadeDisponibilidade ?? 'irmaos'}
                className={campo}
              >
                <option value="irmaos">Todos os Irmãos</option>
                <option value="recrutadores">Só quem publica vagas</option>
              </select>
            </label>
            <label className={rotulo}>
              Áreas de interesse
              <input
                name="areasInteresse"
                defaultValue={resume?.areasInteresse ?? ''}
                className={campo}
              />
            </label>
            <label className={rotulo}>
              Cidades
              <input
                name="cidadesInteresse"
                defaultValue={resume?.cidadesInteresse ?? ''}
                className={campo}
              />
            </label>
            <label className={rotulo}>
              Modalidade
              <input
                name="modalidadeInteresse"
                defaultValue={resume?.modalidadeInteresse ?? ''}
                className={campo}
                placeholder="Presencial, híbrido, remoto"
              />
            </label>
          </div>
        </section>

        {indicado && (
          <>
            <section className={card}>
              <h2 className={subtitulo}>Formação acadêmica</h2>
              <div className="mt-3">
                <ListEditor
                  nome="formacao"
                  inicial={resume?.formacao ?? []}
                  rotuloAdicionar="Adicionar formação"
                  campos={[
                    {
                      chave: 'nivel',
                      rotulo: 'Nível',
                      tipo: 'select',
                      opcoes: NIVEIS.map((n) => ({ valor: n, rotulo: n })),
                    },
                    { chave: 'curso', rotulo: 'Curso' },
                    { chave: 'instituicao', rotulo: 'Instituição' },
                    { chave: 'ano', rotulo: 'Ano de conclusão' },
                  ]}
                />
              </div>
            </section>

            <section className={card}>
              <h2 className={subtitulo}>Formação complementar</h2>
              <div className="mt-3">
                <ListEditor
                  nome="complementar"
                  inicial={resume?.complementar ?? []}
                  rotuloAdicionar="Adicionar curso"
                  campos={[
                    { chave: 'curso', rotulo: 'Curso' },
                    { chave: 'instituicao', rotulo: 'Instituição' },
                    { chave: 'cargaHoraria', rotulo: 'Carga horária', placeholder: '40 h' },
                    { chave: 'ano', rotulo: 'Ano' },
                  ]}
                />
              </div>
            </section>

            <section className={card}>
              <h2 className={subtitulo}>Atuação profissional</h2>
              <div className="mt-3">
                <ListEditor
                  nome="atuacao"
                  inicial={resume?.atuacao ?? []}
                  rotuloAdicionar="Adicionar experiência"
                  campos={[
                    { chave: 'organizacao', rotulo: 'Organização' },
                    { chave: 'cargo', rotulo: 'Cargo' },
                    { chave: 'inicio', rotulo: 'Início (AAAA-MM)', placeholder: '2018-03' },
                    { chave: 'fim', rotulo: 'Fim (vazio = atual)', placeholder: '2021-12' },
                    { chave: 'descricao', rotulo: 'Descrição', tipo: 'area', largo: true },
                  ]}
                />
              </div>
            </section>
          </>
        )}

        <section className={card}>
          <h2 className={subtitulo}>Idiomas</h2>
          <div className="mt-3">
            <ListEditor
              nome="idiomas"
              inicial={resume?.idiomas ?? []}
              rotuloAdicionar="Adicionar idioma"
              campos={[
                { chave: 'idioma', rotulo: 'Idioma' },
                {
                  chave: 'nivel',
                  rotulo: 'Nível',
                  placeholder: 'Compreende, fala, lê e escreve bem',
                },
              ]}
            />
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>{indicado ? 'Áreas e aptidões' : 'Áreas de atuação'}</h2>
          <div className={`${grade2} mt-3`}>
            <label className={rotulo}>
              Áreas de atuação
              <input
                name="areas"
                defaultValue={resume?.areas.join(', ') ?? ''}
                className={campo}
                placeholder="Separe por vírgula"
              />
            </label>
            {indicado && (
              <label className={rotulo}>
                Aptidões
                <input
                  name="aptidoes"
                  defaultValue={resume?.aptidoes.join(', ') ?? ''}
                  className={campo}
                  placeholder="Licitações, Excel, oratória"
                />
              </label>
            )}
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Produções e eventos</h2>
          <div className="mt-3">
            <ListEditor
              nome="producoes"
              inicial={resume?.producoes ?? []}
              rotuloAdicionar="Adicionar produção ou evento"
              campos={[
                { chave: 'descricao', rotulo: 'Descrição', largo: true },
                { chave: 'ano', rotulo: 'Ano' },
              ]}
            />
          </div>
        </section>

        <section className={card}>
          <h2 className={subtitulo}>Informações adicionais e anexos</h2>
          <div className="mt-3 grid gap-3">
            <label className={rotulo}>
              Informações adicionais
              <textarea
                name="infoAdicionais"
                defaultValue={resume?.infoAdicionais ?? ''}
                className={`${campo} min-h-20`}
                placeholder="Disponível para viagens, CNH categoria AB"
              />
            </label>
            <label className={rotulo}>
              Currículo em arquivo (opcional)
              <input type="file" name="arquivo" accept=".pdf,.doc,.docx" className={campo} />
              <span className={ajuda}>
                PDF ou Word até 10 MB. Guardado no Wix Media, pasta Restrito, e aberto só por Irmão
                logado.
                {resume?.arquivoNome ? ` Atual: ${resume.arquivoNome}.` : ''}
              </span>
            </label>
            {resume?.arquivoNome && (
              <label className="flex min-h-11 items-center gap-2 text-sm">
                <input type="checkbox" name="removerArquivo" value="1" className="h-5 w-5" />{' '}
                Remover o arquivo atual
              </label>
            )}
          </div>
        </section>
      </FormBusiness>

      {resume && (
        <FormBusiness
          action={removerCurriculoAction}
          rotuloBotao={
            indicado ? 'Remover indicado' : correcao ? 'Remover currículo' : 'Remover meu currículo'
          }
          classeBotao="text-sm font-bold text-[#8a1c1c] underline"
        >
          <input type="hidden" name="resumeId" value={resume.id} />
        </FormBusiness>
      )}
    </div>
  );
}
