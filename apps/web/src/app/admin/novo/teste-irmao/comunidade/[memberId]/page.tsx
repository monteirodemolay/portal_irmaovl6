import Link from 'next/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { FotoIrmao } from '../../foto-irmao';
import {
  AbasEtapa2,
  card,
  formatarData,
  linkAcao,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Perfil do Irmão · Portal do Irmão · Verdadeira Luz nº 06' };

// Perfil do outro Irmão no desenho aprovado: foto quadrada, cargo, Gestão,
// vínculos, família e legado. O caso de uso existente já entrega só o bloco
// autorizado. Endereço, CIM, ano de nascimento e observações internas nunca
// são exibidos aqui, mesmo quando o registro os guarda.
export default async function PerfilIrmaoPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { memberId } = await params;
  const container = createServerContainer();

  const resultado = await safe(() =>
    container.useCases.getPublicMemberProfile.execute(ctx, memberId),
  );
  const perfil = resultado?.ok ? resultado.value : null;

  if (!perfil) {
    return (
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <section className={card}>
          <span className={selo}>Perfil do Irmão</span>
          <p className={vazio}>
            Este perfil não está disponível para o seu acesso ou o cadastro
            não foi encontrado.
          </p>
          <p className="m-0 mt-3">
            <Link href="/admin/novo/teste-irmao/comunidade" className={linkAcao}>
              Voltar à Comunidade
            </Link>
          </p>
        </section>
      </div>
    );
  }

  const memoriam = perfil.situacao === 'falecido';
  const cargos = perfil.trajetoria?.cargos ?? [];
  const cargoAtual = cargos.find((c) => !c.dataFim) ?? null;
  const iniciacao = formatarData(perfil.dataIniciacao);
  const contatos: { rotulo: string; valor: string; href?: string }[] = [];
  if (!memoriam && perfil.contatos?.telefone)
    contatos.push({ rotulo: 'Telefone', valor: perfil.contatos.telefone });
  if (!memoriam && perfil.contatos?.whatsapp)
    contatos.push({ rotulo: 'WhatsApp', valor: perfil.contatos.whatsapp });
  if (!memoriam && perfil.contatos?.email)
    contatos.push({ rotulo: 'E-mail', valor: perfil.contatos.email });
  if (!memoriam && perfil.redes?.instagram)
    contatos.push({ rotulo: 'Instagram', valor: perfil.redes.instagram });
  if (!memoriam && perfil.redes?.facebook)
    contatos.push({ rotulo: 'Facebook', valor: perfil.redes.facebook });
  if (!memoriam && perfil.redes?.linkedin)
    contatos.push({ rotulo: 'LinkedIn', valor: perfil.redes.linkedin });
  if (!memoriam && perfil.redes?.lattes)
    contatos.push({ rotulo: 'Currículo Lattes', valor: perfil.redes.lattes });
  if (!memoriam && perfil.redes?.site)
    contatos.push({ rotulo: 'Site', valor: perfil.redes.site });

  const negocios = (perfil.negocios ?? []).filter((n) => n.status === 'published');

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className="min-w-0 overflow-hidden rounded-3xl bg-[#0b1f3a] shadow-[0_18px_45px_rgba(11,31,58,0.18)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <FotoIrmao fotoUrl={perfil.fotoUrl} nome={perfil.nomeCompleto} tamanho="hero" esmaecida />
          <div className="min-w-0 p-5 sm:p-7">
            <span className={selo}>{memoriam ? 'In Memoriam' : 'Perfil do Irmão'}</span>
            <h1 className="font-display mt-3 text-3xl font-bold leading-tight text-white [overflow-wrap:anywhere]">
              {perfil.nomeCompleto}
            </h1>
            <p className="mt-2 text-[15px] font-bold text-[#f3d98b]">
              {cargoAtual
                ? `${cargoAtual.cargo} · ${cargoAtual.gestaoNome}`
                : MEMBER_DEGREE_LABELS[perfil.grau]}
            </p>
            <p className="mt-2 text-[15px] leading-relaxed text-[#d8e0ee]">
              {MEMBER_DEGREE_LABELS[perfil.grau]}
              {iniciacao ? ` · Iniciação em ${iniciacao}` : ''}
              {perfil.loja ? ` · ${perfil.loja}` : ''}
            </p>
            {perfil.profissional?.profissao ? (
              <p className="mt-2 text-[15px] leading-relaxed text-[#d8e0ee]">
                {perfil.profissional.profissao}
                {perfil.profissional.empresa ? ` · ${perfil.profissional.empresa}` : ''}
              </p>
            ) : null}
            {memoriam && perfil.mensagemHomenagem ? (
              <p className="mt-3 text-[15px] italic leading-relaxed text-[#d8e0ee]">
                {perfil.mensagemHomenagem}
              </p>
            ) : null}
            <p className="m-0 mt-4 flex flex-wrap gap-2">
              <Link href="/admin/novo/teste-irmao/comunidade" className={linkAcao}>
                Voltar à Comunidade
              </Link>
              <Link href="/inicio/gestao" className={linkAcao}>
                Ver Gestão vigente
              </Link>
            </p>
          </div>
        </div>
      </section>

      <AbasEtapa2 ativa="/admin/novo/teste-irmao/comunidade" />

      {perfil.apresentacao?.texto ? (
        <section className={card}>
          <span className={selo}>Apresentação</span>
          <p className={texto}>{perfil.apresentacao.texto}</p>
        </section>
      ) : null}

      <section className={card}>
        <span className={selo}>Caminho na Loja</span>
        <h2 className={`${titulo} mt-3`}>Cargo e Gestão vinculados</h2>
        {cargos.length === 0 ? (
          <p className={vazio}>
            Cargo atual, Gestões anteriores, honrarias e eventos aparecem
            ligados ao mesmo cadastro, sem repetir dados em telas separadas.
          </p>
        ) : (
          <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
            {cargos.map((cargo, i) => (
              <li key={`${cargo.gestaoId}-${cargo.cargo}-${i}`} className="rounded-2xl bg-[#f7f1df] p-4">
                <strong className="block text-[15px] text-[#0b1f3a]">{cargo.cargo}</strong>
                <span className="text-sm text-[#43536b]">{cargo.gestaoNome}</span>
              </li>
            ))}
          </ul>
        )}
        <p className="m-0 mt-3">
          <Link href="/admin/novo/teste-irmao/galeria-de-honra" className={linkAcao}>
            Galeria de Honra
          </Link>
        </p>
      </section>

      <section className={card}>
        <span className={selo}>Família e legado</span>
        <h2 className={`${titulo} mt-3`}>Somente o autorizado</h2>
        {perfil.conjuge?.nome || perfil.filhos.length > 0 ? (
          <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
            {perfil.conjuge?.nome ? (
              <li className="rounded-2xl bg-[#f7f1df] p-4 text-[15px] text-[#0b1f3a]">
                Cônjuge: <strong>{perfil.conjuge.nome}</strong>
              </li>
            ) : null}
            {perfil.filhos.map((filho) => (
              <li key={filho.nome} className="rounded-2xl bg-[#f7f1df] p-4 text-[15px] text-[#0b1f3a]">
                Filho: <strong>{filho.nome}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className={vazio}>
            Família, padrinho, Irmãos Gêmeos e vínculos aparecem quando
            cadastrados e autorizados pelo Irmão.
          </p>
        )}
      </section>

      {negocios.length > 0 ? (
        <section className={card}>
          <span className={selo}>Negócios</span>
          <h2 className={`${titulo} mt-3`}>Possibilidades entre Irmãos</h2>
          <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
            {negocios.map((negocio) => (
              <li key={negocio.id} className="rounded-2xl bg-[#f7f1df] p-4">
                <strong className="block text-[15px] text-[#0b1f3a]">{negocio.nomeEmpresa}</strong>
                {negocio.segmento ? (
                  <span className="text-sm text-[#43536b]">{negocio.segmento}</span>
                ) : null}
              </li>
            ))}
          </ul>
          <p className="m-0 mt-3">
            <Link href="/admin/novo/teste-irmao/negocios" className={linkAcao}>
              Ver Negócios dos Irmãos
            </Link>
          </p>
        </section>
      ) : null}

      <section className={card}>
        <span className={selo}>Contato</span>
        <h2 className={`${titulo} mt-3`}>Por campo</h2>
        {contatos.length === 0 ? (
          <p className={vazio}>
            Telefone, WhatsApp, e-mail e redes só aparecem para outros Irmãos
            com autorização expressa de cada campo.
          </p>
        ) : (
          <ul className="m-0 mt-3 grid min-w-0 list-none grid-cols-[minmax(0,1fr)] gap-2 p-0">
            {contatos.map((contato) => (
              <li key={contato.rotulo} className="rounded-2xl bg-[#f7f1df] p-4 text-[15px] text-[#0b1f3a] [overflow-wrap:anywhere]">
                <strong>{contato.rotulo}:</strong> {contato.valor}
              </li>
            ))}
          </ul>
        )}
        <p className={texto}>
          Endereço, CIM, ano de nascimento e observações internas não
          aparecem no perfil de outro Irmão.
        </p>
      </section>
    </div>
  );
}
