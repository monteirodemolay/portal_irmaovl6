'use client';

import { useRef, useState, type ReactNode } from 'react';
import {
  updateMyIdentityAction,
  updateMyPhotoAction,
  updateMyPhotoAdjustmentAction,
  updateMyProfileAction,
} from '@/modules/membership/actions/self-profile-actions';
import {
  updateCentralProfileAction,
  updatePublicationSettingsAction,
} from '@/modules/central/actions/central-actions';
import { salvarCunhadaAction } from '@/modules/family-legacy/actions/cunhada-actions';
import { GRAUS_FILOSOFICOS, iconeGrau } from '@/lib/membership/graus-filosoficos';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { UFS } from '@/lib/business/ufs';
import type { DadosDoCurriculo } from '@/lib/membership/curriculo-unico';
import type { MemberCentralProfile, OrigemMaconicaDTO } from '@vl6/domain';
import type { MemberDegree } from '@vl6/shared';
import { AreaAtuacaoCampos } from '@/modules/central/components/area-atuacao-campos';
import { CertificatesEditor } from '@/modules/central/components/certificates-editor';
import { EducationHistoryEditor } from '@/modules/central/components/education-history-editor';
import { EmploymentHistoryEditor } from '@/modules/central/components/employment-history-editor';
import { AfiliacoesTab } from '@/modules/central/components/meu-espaco/afiliacoes-tab';
import type { ParteDoPerfil } from '@/lib/membership/partes-do-perfil';

export interface EditarPerfilDados {
  /** Perfil já somado ao que estava só no currículo do VL6 Business. */
  curriculo: DadosDoCurriculo;
  /** Páginas do Business em que o Irmão já aparece. */
  paginasVinculadas: string[];
  curriculoBusiness: { id: string; mostraPerfil: boolean } | null;
  nomeCompleto: string;
  fotoUrl: string | null;
  fotoAjuste: { zoom: number; x: number; y: number } | null;
  grau: MemberDegree;
  grauFilosofico: number | null;
  mostrarGrauFilosofico: boolean;
  email: string;
  telefone: string;
  whatsapp: string;
  dataNascimento: string;
  dataIniciacao: string;
  dataElevacao: string;
  dataExaltacao: string;
  profissao: string;
  /** Empresa do campo antigo que ainda não passou para "Onde trabalhou". */
  empresaDoCadastro: string | null;
  estadoCivil: string;
  conjugeNome: string;
  /** Foto da cunhada, guardada em Família e Legado, nunca no cadastro do Irmão. */
  fotoCunhadaUrl: string | null;
  /** Cunhada visível no perfil para os Irmãos (vínculo "Irmãos autenticados"). */
  cunhadaVisivelIrmaos: boolean;
  conjugeDataNascimento: string;
  dataCasamento: string;
  filhos: Array<{
    id: string;
    nome: string;
    aniversarioDia: number;
    aniversarioMes: number;
    whatsapp?: string | null;
    sexo?: 'M' | 'F' | null;
  }>;
  conjugeWhatsapp: string;
  endereco: Record<string, string>;
  autorizaDivulgacaoExterna: boolean;
  apresentacao: string;
  interesses: string;
  formacao: string;
  resumoProfissional: string;
  competencias: string;
  servicos: string;
  links: Record<string, string>;
  /** Conteúdo da Central, para os campos com lista (histórico, cursos, instituições). */
  central: MemberCentralProfile | null;
  situacaoProfissional: string;
  /** Loja de iniciação, para quem veio de outra Loja; `null` iniciou na nossa. */
  origem: OrigemMaconicaDTO | null;
  grauIngresso: MemberDegree | null;
  blocks: Record<string, boolean> | null;
  contacts: Record<string, boolean> | null;
  linksVisibilidade: Record<string, boolean> | null;
  /** Campos que só a Secretaria altera, mostrados com cadeado (ficha única, 20/12/2026). */
  cim: string;
  situacaoRotulo: string;
  cidadeExibicao: string;
  lojasVisitadas: string;
  interessesMaconicos: string;
  /** Escolha única de quem vê a família; ausente vale mostrar. */
  familiaVisivel: boolean;
  /** Grau filosófico lançado pela Secretaria nas Jornadas, se houver. */
  grauDaSecretaria: number | null;
  temHonrarias: boolean;
}

const card =
  'min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5 shadow-[0_18px_45px_rgba(11,31,58,0.08)]';
const label = 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1 text-sm font-bold text-[#0b1f3a]';
const input =
  'min-h-11 w-full min-w-0 rounded-xl border border-[#d8cfb4] bg-white px-3 py-2 text-[15px] font-normal text-[#24344d]';
const btn = 'min-h-11 rounded-full bg-[#0b1f3a] px-5 py-2 text-sm font-extrabold text-[#f3d98b]';
const btnGhost =
  'min-h-11 rounded-full border border-[#c9a227] px-5 py-2 text-sm font-extrabold text-[#0b1f3a]';

function Campo({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <label className={label}>
      {nome}
      {children}
    </label>
  );
}

function dataBr(iso: string): string {
  if (!iso) return '';
  const [ano, mes, dia] = iso.split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : iso;
}

/** Campo que só a Secretaria altera: aparece travado, com cadeado. */
function CampoTravado({ nome, valor }: { nome: string; valor: string }) {
  return (
    <div className={label}>
      <span className="flex flex-wrap items-center gap-2">
        {nome}
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8a6a1f]">
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="5" y="11" width="14" height="10" rx="2" />
            <path d="M8 11V7a4 4 0 0 1 8 0v4" />
          </svg>
          Só a Secretaria altera
        </span>
      </span>
      <input
        aria-label={nome}
        value={valor || 'Não informado'}
        readOnly
        className={`${input} bg-[#f2ecdc]`}
      />
    </div>
  );
}

const ROTULOS_PRIVACIDADE: Record<string, string> = {
  'blocks.apresentacao': 'Mostrar a apresentação',
  'blocks.informacoesPessoais': 'Mostrar informações pessoais (aniversário e cidade)',
  'blocks.profissional': 'Mostrar trabalho e formação',
  'blocks.empresa': 'Mostrar empresas',
  'blocks.informacoesMaconicas': 'Mostrar informações maçônicas',
  'blocks.competencias': 'Mostrar competências',
  'blocks.servicos': 'Mostrar serviços',
  'blocks.afiliacoes': 'Mostrar afiliações',
  'blocks.endereco': 'Mostrar o endereço completo',
  'blocks.memoriaFotografica': 'Mostrar minhas fotos do Acervo',
  'contacts.telefone': 'Mostrar o telefone',
  'contacts.whatsapp': 'Mostrar o WhatsApp',
  'contacts.email': 'Mostrar o e-mail',
  'externalLinks.whatsapp': 'Mostrar o WhatsApp nas redes',
  'externalLinks.instagram': 'Mostrar o Instagram',
  'externalLinks.facebook': 'Mostrar o Facebook',
  'externalLinks.linkedin': 'Mostrar o LinkedIn',
  'externalLinks.lattes': 'Mostrar o Currículo Lattes',
  'externalLinks.site': 'Mostrar o site',
};

/** Âncora estável por seção (ex.: #familia, #privacidade-e-avisos) para links vindos do Meu perfil. */
function ancoraDe(titulo: string): string {
  // O número da seção ("5. Família") não entra na âncora: links antigos
  // como #familia continuam funcionando.
  return titulo
    .replace(/^\d+\.\s*/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function Secao({
  titulo,
  children,
  action,
  parte,
  somente,
}: {
  titulo: string;
  parte: ParteDoPerfil;
  /** Parte aberta pela canetinha no Meu perfil; as outras não são montadas. */
  somente?: ParteDoPerfil;
  children: ReactNode;
  action: (formData: FormData) => Promise<{ error: string | null; success?: string | null }>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  /** Desfazer remonta os campos: listas (histórico, cursos) também voltam. */
  const [versao, setVersao] = useState(0);
  if (somente && somente !== parte) return null;
  return (
    <form
      ref={formRef}
      id={ancoraDe(titulo)}
      className={`${card} scroll-mt-20`}
      action={async (formData) => {
        setSalvando(true);
        setMsg(null);
        const result = await action(formData);
        setSalvando(false);
        setMsg(result.error ?? result.success ?? 'Alterações salvas com sucesso.');
      }}
    >
      <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">
        {somente ? titulo.replace(/^\d+\.\s*/, '') : titulo}
      </h2>
      <div
        key={versao}
        className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:[grid-template-columns:repeat(2,minmax(0,1fr))]"
      >
        {children}
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={salvando} className={btn}>
          {salvando ? 'Salvando…' : 'Salvar seção'}
        </button>
        <button
          type="button"
          className={btnGhost}
          onClick={() => {
            formRef.current?.reset();
            setVersao((v) => v + 1);
            setMsg('Alterações desta seção desfeitas.');
          }}
        >
          Desfazer
        </button>
        {msg ? <span className="text-sm font-bold text-[#43536b]">{msg}</span> : null}
      </div>
    </form>
  );
}

export function EditarPerfilForm({
  dados,
  depoisDaFamilia,
  somente,
}: {
  dados: EditarPerfilDados;
  somente?: ParteDoPerfil;
  /** Legado da família (21/12/2026), com formulários próprios, logo depois da seção 5. */
  depoisDaFamilia?: ReactNode;
}) {
  const [popupFoto, setPopupFoto] = useState(false);
  const [zoom, setZoom] = useState(dados.fotoAjuste?.zoom ?? 1);
  const [posX, setPosX] = useState(dados.fotoAjuste?.x ?? 50);
  const [posY, setPosY] = useState(dados.fotoAjuste?.y ?? 12);
  const [novaFoto, setNovaFoto] = useState<File | null>(null);
  const [previa, setPrevia] = useState<string | null>(dados.fotoUrl);
  const [msgFoto, setMsgFoto] = useState<string | null>(null);
  const [grauSel, setGrauSel] = useState(dados.grauFilosofico ?? '');
  const ehMestre = dados.grau === 'mestre';

  async function usarFoto() {
    setMsgFoto(null);
    if (novaFoto) {
      const fd = new FormData();
      fd.set('foto', novaFoto);
      const result = await updateMyPhotoAction({ error: null }, fd);
      if (result.error) {
        setMsgFoto(result.error);
        return;
      }
    }
    const fd = new FormData();
    fd.set('zoom', String(zoom));
    fd.set('x', String(posX));
    fd.set('y', String(posY));
    const result = await updateMyPhotoAdjustmentAction({ error: null }, fd);
    setMsgFoto(result.error ?? 'Foto ajustada com sucesso.');
    if (!result.error) setPopupFoto(false);
  }

  const blocks = dados.blocks ?? {};
  const contacts = dados.contacts ?? {};
  const linksVis = dados.linksVisibilidade ?? {};
  const check = (nome: string, valor: boolean | undefined) => (
    <label className="flex min-h-11 items-center gap-2 text-[15px] font-bold text-[#0b1f3a]">
      <input type="checkbox" name={nome} defaultChecked={valor ?? false} className="h-5 w-5" />
      {ROTULOS_PRIVACIDADE[nome] ?? nome.split('.').pop()}
    </label>
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      {/* Foto com ícone discreto e pop-up de ajuste */}
      <section
        id="foto"
        hidden={!!somente && somente !== 'identificacao'}
        className="relative scroll-mt-20 overflow-hidden rounded-[2rem] bg-[#0b1f3a]"
      >
        {previa ? (
          <img
            src={previa}
            alt=""
            referrerPolicy="no-referrer"
            style={{
              objectPosition: `${posX}% ${posY}%`,
              transform: zoom > 1 ? `scale(${zoom})` : undefined,
            }}
            className="h-[300px] w-full max-w-full object-cover [mask-image:linear-gradient(to_bottom,#000_62%,transparent_100%)]"
          />
        ) : (
          <div className="flex h-[220px] items-center justify-center text-[#f3d98b]">
            Sem foto de perfil
          </div>
        )}
        <button
          type="button"
          aria-label="Alterar foto de perfil"
          onClick={() => setPopupFoto(true)}
          className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#c9a227] text-lg text-[#0b1f3a] shadow"
        >
          📷
        </button>
        <div className="px-6 pb-6 pt-1 text-white">
          <strong className="font-display text-2xl">{dados.nomeCompleto}</strong>
          <p className="m-0 mt-1 text-[15px] text-[#e8e2d2]">{MEMBER_DEGREE_LABELS[dados.grau]}</p>
          {msgFoto ? <p className="m-0 mt-2 text-sm font-bold text-[#f3d98b]">{msgFoto}</p> : null}
        </div>
      </section>

      {popupFoto ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center"
          role="dialog"
          aria-label="Ajustar foto de perfil"
        >
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5">
            <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">Ajustar foto</h2>
            <p className="mt-1 text-sm leading-relaxed text-[#43536b]">
              Movimente e dê zoom para o rosto aparecer inteiro no perfil.
            </p>
            <div className="relative mt-4 overflow-hidden rounded-2xl bg-[#0b1f3a]">
              {previa ? (
                <img
                  src={previa}
                  alt=""
                  style={{ objectPosition: `${posX}% ${posY}%`, transform: `scale(${zoom})` }}
                  className="h-[280px] w-full max-w-full object-cover [mask-image:linear-gradient(to_bottom,#000_62%,transparent_100%)]"
                />
              ) : null}
            </div>
            <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
              <Campo nome="Escolher outra foto">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className={input}
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    setNovaFoto(file);
                    if (file) setPrevia(URL.createObjectURL(file));
                  }}
                />
              </Campo>
              <Campo nome="Zoom">
                <input
                  type="range"
                  min="1"
                  max="3"
                  step="0.05"
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                />
              </Campo>
              <Campo nome="Movimentar para os lados">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={posX}
                  onChange={(e) => setPosX(Number(e.target.value))}
                />
              </Campo>
              <Campo nome="Movimentar para cima e para baixo">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={posY}
                  onChange={(e) => setPosY(Number(e.target.value))}
                />
              </Campo>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <button type="button" className={btn} onClick={usarFoto}>
                Usar esta foto
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => {
                  setZoom(dados.fotoAjuste?.zoom ?? 1);
                  setPosX(dados.fotoAjuste?.x ?? 50);
                  setPosY(dados.fotoAjuste?.y ?? 12);
                  setNovaFoto(null);
                  setPrevia(dados.fotoUrl);
                }}
              >
                Restaurar ajuste
              </button>
              <button type="button" className={btnGhost} onClick={() => setPopupFoto(false)}>
                Cancelar
              </button>
            </div>
            {msgFoto ? <p className="mt-3 text-sm font-bold text-[#43536b]">{msgFoto}</p> : null}
          </div>
        </div>
      ) : null}

      <Secao
        titulo="1. Foto e identificação"
        parte="identificacao"
        somente={somente}
        action={(fd) => updateMyIdentityAction({ error: null }, fd)}
      >
        <Campo nome="Nome completo">
          <input name="nomeCompleto" defaultValue={dados.nomeCompleto} required className={input} />
        </Campo>
        <Campo nome="E-mail de contato">
          <input name="email" type="email" defaultValue={dados.email} className={input} />
        </Campo>
        <CampoTravado nome="CIM" valor={dados.cim} />
        <CampoTravado nome="Situação na Loja" valor={dados.situacaoRotulo} />
        <p className="m-0 text-[13px] text-[#687386] sm:col-span-2">
          A foto você troca pelo ícone da câmera, logo acima.
        </p>
      </Secao>

      <Secao
        titulo="2. Dados pessoais"
        parte="pessoais"
        somente={somente}
        action={(fd) => updateMyIdentityAction({ error: null }, fd)}
      >
        <Campo nome="Data de nascimento">
          <input
            name="dataNascimento"
            type="date"
            defaultValue={dados.dataNascimento}
            className={input}
          />
        </Campo>
      </Secao>

      <Secao
        titulo="3. Contatos e redes"
        parte="contatos"
        somente={somente}
        action={async (fd) => {
          const cadastro = await updateMyProfileAction({ error: null }, fd);
          if (cadastro.error) return cadastro;
          return updateCentralProfileAction({ error: null }, fd);
        }}
      >
        <Campo nome="WhatsApp">
          <input name="whatsapp" inputMode="tel" defaultValue={dados.whatsapp} className={input} />
        </Campo>
        <Campo nome="Outro telefone, opcional">
          <input name="telefone" inputMode="tel" defaultValue={dados.telefone} className={input} />
        </Campo>
        {(['instagram', 'facebook', 'linkedin', 'lattes', 'site'] as const).map((rede) => (
          <Campo
            key={rede}
            nome={
              {
                instagram: 'Instagram',
                facebook: 'Facebook',
                linkedin: 'LinkedIn',
                lattes: 'Currículo Lattes',
                site: 'Site',
              }[rede]
            }
          >
            <input
              name={`link${rede[0]!.toUpperCase()}${rede.slice(1)}`}
              defaultValue={dados.links[rede]}
              className={input}
            />
          </Campo>
        ))}
        <p className="m-0 text-[13px] text-[#687386] sm:col-span-2">
          O WhatsApp fica só aqui. Quem vê cada contato você escolhe na Privacidade.
        </p>
      </Secao>

      <Secao
        titulo="4. Endereço"
        parte="endereco"
        somente={somente}
        action={async (fd) => {
          const cadastro = await updateMyProfileAction({ error: null }, fd);
          if (cadastro.error) return cadastro;
          return updateCentralProfileAction({ error: null }, fd);
        }}
      >
        <Campo nome="CEP">
          <input
            name="cep"
            inputMode="numeric"
            defaultValue={dados.endereco.cep}
            className={input}
          />
        </Campo>
        <Campo nome="Rua ou avenida">
          <input name="logradouro" defaultValue={dados.endereco.logradouro} className={input} />
        </Campo>
        <Campo nome="Número">
          <input name="enderecoNumero" defaultValue={dados.endereco.numero} className={input} />
        </Campo>
        <Campo nome="Bairro">
          <input name="bairro" defaultValue={dados.endereco.bairro} className={input} />
        </Campo>
        <Campo nome="Cidade">
          <input name="cidade" defaultValue={dados.endereco.cidade} className={input} />
        </Campo>
        <Campo nome="Estado">
          <select name="estado" defaultValue={dados.endereco.estado} className={input}>
            <option value="">Selecione</option>
            {dados.endereco.estado && !UFS.some((uf) => uf.sigla === dados.endereco.estado) ? (
              <option value={dados.endereco.estado}>{dados.endereco.estado}</option>
            ) : null}
            {UFS.map((uf) => (
              <option key={uf.sigla} value={uf.sigla}>
                {uf.sigla} · {uf.nome}
              </option>
            ))}
          </select>
        </Campo>
        <Campo nome="Cidade mostrada no perfil">
          <input
            name="cidadeExibicao"
            defaultValue={dados.cidadeExibicao}
            placeholder="Ex.: Rio Verde, GO"
            className={input}
          />
        </Campo>
        <Campo nome="País">
          <input name="pais" defaultValue={dados.endereco.pais || 'Brasil'} className={input} />
        </Campo>
      </Secao>

      <Secao
        titulo="5. Família"
        parte="familia"
        somente={somente}
        action={async (fd) => {
          const cadastro = await updateMyProfileAction({ error: null }, fd);
          if (cadastro.error) return cadastro;
          // Uma escolha só para a família: a mesma caixa decide a cunhada
          // com foto (Família e Legado) e os filhos (cadastro).
          if (fd.get('mostrarFamiliaIrmaos') === 'on') fd.set('mostrarCunhadaIrmaos', 'on');
          const cunhada = await salvarCunhadaAction({ error: null }, fd);
          return cunhada.error
            ? cunhada
            : { error: null, success: cunhada.success ?? cadastro.success ?? null };
        }}
      >
        <Campo nome="Estado civil">
          <select name="estadoCivil" defaultValue={dados.estadoCivil} className={input}>
            <option value="">Não informado</option>
            <option value="solteiro">Solteiro</option>
            <option value="casado">Casado</option>
            <option value="uniao_estavel">União estável</option>
            <option value="separado_judicialmente">Separado judicialmente</option>
            <option value="divorciado">Divorciado</option>
            <option value="viuvo">Viúvo</option>
          </select>
        </Campo>
        <Campo nome="Cunhada (nome)">
          <input name="conjugeNome" defaultValue={dados.conjugeNome} className={input} />
        </Campo>
        <Campo nome="Nascimento da cunhada">
          <input
            name="conjugeDataNascimento"
            type="date"
            defaultValue={dados.conjugeDataNascimento}
            className={input}
          />
        </Campo>
        <div className="flex min-w-0 items-center gap-3 sm:col-span-2">
          {dados.fotoCunhadaUrl ? (
            <img
              src={dados.fotoCunhadaUrl}
              alt="Foto da cunhada"
              referrerPolicy="no-referrer"
              className="h-16 w-16 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#c9a227] text-xs font-bold text-[#8a6d12]">
              Sem foto
            </span>
          )}
          <div className="min-w-0 flex-1">
            <Campo
              nome={dados.fotoCunhadaUrl ? 'Trocar foto da cunhada' : 'Foto da cunhada, opcional'}
            >
              <input
                name="fotoCunhada"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className={input}
              />
            </Campo>
          </div>
        </div>
        <Campo nome="Data de casamento">
          <input
            name="dataCasamento"
            type="date"
            defaultValue={dados.dataCasamento}
            className={input}
          />
        </Campo>
        <Campo nome="WhatsApp da cunhada, opcional">
          <input
            name="conjugeWhatsapp"
            type="tel"
            inputMode="tel"
            defaultValue={dados.conjugeWhatsapp}
            placeholder="(64) 9 0000-0000"
            className={input}
          />
        </Campo>
        {dados.filhos.map((filho) => (
          <div key={filho.id} className="contents">
            <Campo nome={`WhatsApp de ${filho.nome}, opcional`}>
              <input
                name={`filhoWhatsapp_${filho.id}`}
                type="tel"
                inputMode="tel"
                defaultValue={filho.whatsapp ?? ''}
                placeholder="(64) 9 0000-0000"
                className={input}
              />
            </Campo>
            <Campo nome={`${filho.nome}: filho ou filha?`}>
              <select
                name={`filhoSexo_${filho.id}`}
                defaultValue={filho.sexo ?? ''}
                className={input}
              >
                <option value="">Não informado</option>
                <option value="M">Filho</option>
                <option value="F">Filha</option>
              </select>
            </Campo>
          </div>
        ))}
        <p className="m-0 text-[13px] text-[#687386] sm:col-span-2">
          Os números da família servem só para a Loja enviar os parabéns no aniversário. Não
          aparecem para os outros Irmãos.
        </p>
        <label className="flex min-h-11 items-center gap-2 text-[15px] font-bold text-[#0b1f3a] sm:col-span-2">
          <input
            type="checkbox"
            name="mostrarFamiliaIrmaos"
            defaultChecked={dados.familiaVisivel}
            className="h-5 w-5"
          />
          Mostrar a cunhada (com foto), os filhos e o Legado da família aos Irmãos no meu perfil
        </label>
        <input type="hidden" name="familiaVisivel.__present" value="1" />
        <input type="hidden" name="filhos" value={JSON.stringify(dados.filhos)} />
      </Secao>

      {!somente || somente === 'familia' ? depoisDaFamilia : null}

      <Secao
        titulo="6. Maçonaria"
        parte="maconaria"
        somente={somente}
        action={(fd) => updateMyIdentityAction({ error: null }, fd)}
      >
        <CampoTravado nome="Grau na Loja Simbólica" valor={MEMBER_DEGREE_LABELS[dados.grau]} />
        <CampoTravado nome="CIM" valor={dados.cim} />
        <CampoTravado nome="Data de Iniciação" valor={dataBr(dados.dataIniciacao)} />
        <CampoTravado nome="Data de Elevação" valor={dataBr(dados.dataElevacao)} />
        <CampoTravado nome="Data de Exaltação" valor={dataBr(dados.dataExaltacao)} />
        <CampoTravado
          nome="Loja em que iniciou"
          valor={
            dados.origem
              ? [dados.origem.loja, dados.origem.oriente, dados.origem.potencia]
                  .filter(Boolean)
                  .join(' · ')
              : 'Verdadeira Luz nº 6'
          }
        />
        {dados.origem ? (
          <CampoTravado
            nome="Ingresso na nossa Loja"
            valor={[
              dados.origem.dataIngresso
                ? dataBr(new Date(dados.origem.dataIngresso).toISOString().slice(0, 10))
                : null,
              dados.grauIngresso ? `como ${MEMBER_DEGREE_LABELS[dados.grauIngresso]}` : null,
            ]
              .filter(Boolean)
              .join(', ')}
          />
        ) : null}
        {dados.grauDaSecretaria ? (
          <CampoTravado
            nome="Grau filosófico (lançado pela Secretaria)"
            valor={`${dados.grauDaSecretaria}º`}
          />
        ) : ehMestre ? (
          <>
            <Campo nome="Grau filosófico, opcional">
              <select
                name="grauFilosofico"
                value={grauSel}
                onChange={(e) => setGrauSel(e.target.value ? Number(e.target.value) : '')}
                className={input}
              >
                <option value="">Não selecionar</option>
                {GRAUS_FILOSOFICOS.map((item) => (
                  <option key={item.grau} value={item.grau}>
                    {item.grau}º · {item.nome} · {item.corpo}
                  </option>
                ))}
              </select>
            </Campo>
            <div className="flex items-center gap-3">
              {grauSel ? (
                <img src={iconeGrau(Number(grauSel))} alt="" className="h-14 w-14 object-contain" />
              ) : null}
              <label className="flex min-h-11 items-center gap-2 text-[15px] font-bold text-[#0b1f3a]">
                <input
                  type="checkbox"
                  name="mostrarGrauFilosofico"
                  defaultChecked={dados.mostrarGrauFilosofico}
                  className="h-5 w-5"
                />
                Mostrar no meu perfil
              </label>
            </div>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-[#43536b] sm:col-span-2">
            Grau filosófico é liberado para Mestre Maçom.
          </p>
        )}
        <p className="m-0 text-[13px] text-[#687386] sm:col-span-2">
          Grau, CIM, datas maçônicas, Loja em que iniciou, cargo e honrarias são lançados pelo
          Secretário. Se algo estiver errado, fale com ele.
          {dados.temHonrarias ? ' Suas honrarias e títulos aparecem no Meu perfil.' : ''}
        </p>
      </Secao>

      <Secao
        titulo="7. Trabalho e formação"
        parte="trabalho"
        somente={somente}
        action={async (fd) => {
          // Competências e serviços: o Irmão digita separado por vírgula.
          for (const campo of ['competencias', 'servicos'] as const) {
            const texto = String(fd.get(`${campo}Texto`) ?? '');
            fd.set(
              campo,
              JSON.stringify(
                texto
                  .split(',')
                  .map((item) => item.trim())
                  .filter(Boolean),
              ),
            );
          }
          const cadastro = await updateMyProfileAction({ error: null }, fd);
          if (cadastro.error) return cadastro;
          return updateCentralProfileAction({ error: null }, fd);
        }}
      >
        <Campo nome="Profissão">
          <input name="profissao" defaultValue={dados.profissao} className={input} />
        </Campo>
        {dados.empresaDoCadastro ? (
          <p className="m-0 rounded-2xl bg-[#fbf7ec] p-4 text-sm text-[#0b1f3a] sm:col-span-2">
            O cadastro diz que você trabalha em {dados.empresaDoCadastro}. Informe em Onde trabalhou
            se ainda for o caso.
          </p>
        ) : null}
        <Campo nome="Situação profissional">
          <select
            name="situacaoProfissional"
            defaultValue={dados.situacaoProfissional}
            className={input}
          >
            <option value="">Não informada</option>
            <option value="ativo">Em atividade</option>
            <option value="aposentado">Aposentado</option>
            <option value="estudante">Estudante</option>
          </select>
        </Campo>
        <AreaAtuacaoCampos profile={dados.central} />
        <Campo nome="Formação principal, em uma linha">
          <input name="formacao" defaultValue={dados.formacao} className={input} />
        </Campo>
        <Campo nome="Resumo profissional">
          <textarea
            name="resumoProfissional"
            defaultValue={dados.resumoProfissional}
            rows={3}
            maxLength={3100}
            className={input}
          />
        </Campo>
        <Campo nome="Competências">
          <input
            name="competenciasTexto"
            defaultValue={dados.competencias}
            placeholder="Separe por vírgula"
            className={input}
          />
        </Campo>
        <Campo nome="Serviços">
          <input
            name="servicosTexto"
            defaultValue={dados.servicos}
            placeholder="Separe por vírgula"
            className={input}
          />
        </Campo>
        <div className="grid min-w-0 gap-2 sm:col-span-2">
          <span className="text-sm font-bold text-[#0b1f3a]">Onde trabalhou</span>
          <EmploymentHistoryEditor
            name="historicoProfissional"
            defaultValue={dados.curriculo.historicoProfissional}
            paginasVinculadas={dados.paginasVinculadas}
          />
        </div>
        <div className="grid min-w-0 gap-2 sm:col-span-2">
          <span className="text-sm font-bold text-[#0b1f3a]">Formações</span>
          <EducationHistoryEditor
            name="formacaoAcademica"
            defaultValue={dados.curriculo.formacaoAcademica}
          />
        </div>
        <div className="grid min-w-0 gap-2 sm:col-span-2">
          <span className="text-sm font-bold text-[#0b1f3a]">Licenças e certificados</span>
          <CertificatesEditor name="certificados" defaultValue={dados.curriculo.certificados} />
        </div>
        {dados.curriculoBusiness ? (
          <div className="grid min-w-0 gap-2 rounded-2xl bg-[#fbf7ec] p-4 sm:col-span-2">
            <input type="hidden" name="curriculoUnificado" value={dados.curriculoBusiness.id} />
            <label className="flex min-w-0 items-start gap-3 text-[15px] font-bold text-[#0b1f3a]">
              <input
                type="checkbox"
                name="curriculoMostraPerfil"
                defaultChecked={dados.curriculoBusiness.mostraPerfil}
                className="mt-0.5 h-5 w-5 shrink-0"
              />
              Mostrar estes dados no meu currículo do VL6 Business
            </label>
            <p className="m-0 text-[13px] text-[#687386]">
              Seu currículo usa este cadastro, sem digitar de novo. Marcado, todo Irmão logado que
              abrir o currículo vê estes dados, mesmo com a parte profissional fechada na
              Privacidade.
            </p>
          </div>
        ) : null}
      </Secao>

      {!somente || somente === 'trabalho' ? <AfiliacoesTab profile={dados.central} /> : null}

      <Secao
        titulo="8. Apresentação"
        parte="apresentacao"
        somente={somente}
        action={(fd) => updateCentralProfileAction({ error: null }, fd)}
      >
        <Campo nome="Apresentação">
          <textarea
            name="apresentacao"
            defaultValue={dados.apresentacao}
            rows={4}
            className={`${input} sm:col-span-2`}
          />
        </Campo>
        <Campo nome="Interesses">
          <input name="interesses" defaultValue={dados.interesses} className={input} />
        </Campo>
        <Campo nome="Lojas visitadas">
          <input name="lojasVisitadas" defaultValue={dados.lojasVisitadas} className={input} />
        </Campo>
        <Campo nome="Interesses maçônicos">
          <input
            name="interessesMaconicos"
            defaultValue={dados.interessesMaconicos}
            className={input}
          />
        </Campo>
      </Secao>

      <Secao
        titulo="9. Privacidade"
        parte="privacidade"
        somente={somente}
        action={async (fd) => {
          const visibilidade = await updatePublicationSettingsAction({ error: null }, fd);
          if (visibilidade.error) return visibilidade;
          return updateMyIdentityAction({ error: null }, fd);
        }}
      >
        <input type="hidden" name="blocks.__present" value="1" />
        <input type="hidden" name="contacts.__present" value="1" />
        <input type="hidden" name="externalLinks.__present" value="1" />
        {Object.keys(blocks).map((key) => (
          <span key={key}>{check(`blocks.${key}`, blocks[key])}</span>
        ))}
        {Object.keys(contacts).map((key) => (
          <span key={key}>{check(`contacts.${key}`, contacts[key])}</span>
        ))}
        {Object.keys(linksVis).map((key) => (
          <span key={key}>{check(`externalLinks.${key}`, linksVis[key])}</span>
        ))}
        <label className="flex min-h-11 items-start gap-2 text-[15px] font-bold text-[#0b1f3a] sm:col-span-2">
          <input
            type="checkbox"
            name="autorizaDivulgacaoExterna"
            defaultChecked={dados.autorizaDivulgacaoExterna}
            className="mt-0.5 h-5 w-5"
          />
          <span>
            Autorizo aparecer em publicações da Loja no Instagram e no WhatsApp (nome, foto e
            aniversário)
          </span>
          {/* Desmarcada, a caixa não vai no envio: este campo depois dela grava "não". */}
          <input type="hidden" name="autorizaDivulgacaoExterna" value="off" />
        </label>
        {Object.keys(blocks).length === 0 ? (
          <p className="text-sm leading-relaxed text-[#43536b] sm:col-span-2">
            Perfil ainda não publicado para os Irmãos. Salvar aqui guarda a configuração de
            visibilidade.
          </p>
        ) : null}
      </Secao>
    </div>
  );
}
