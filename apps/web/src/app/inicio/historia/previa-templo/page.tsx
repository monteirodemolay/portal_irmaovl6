import type { Metadata } from 'next';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = {
  title: 'Prévia do Templo na História · Verdadeira Luz nº 06',
  robots: { index: false, follow: false },
};

const FOTO =
  'https://static.wixstatic.com/media/fda302_549d4c1185fa4a548b97273312096a3e~mv2.png';

const serif = "var(--font-publico-serif), 'Cormorant Garamond', serif";

function Rotulo({ numero, titulo, texto }: { numero: string; titulo: string; texto: string }) {
  return (
    <div style={{ margin: '64px 0 20px' }}>
      <p style={{ color: '#9a7424', fontWeight: 800, letterSpacing: '.14em', fontSize: 13 }}>
        OPÇÃO {numero}
      </p>
      <h2 style={{ fontFamily: serif, color: '#13234f', fontSize: 'clamp(30px,6vw,44px)', lineHeight: 1.05, margin: '6px 0' }}>
        {titulo}
      </h2>
      <p style={{ color: '#4b5568', fontSize: 17, lineHeight: 1.55, maxWidth: 720 }}>{texto}</p>
    </div>
  );
}

function Legenda({ clara = false }: { clara?: boolean }) {
  return (
    <figcaption
      style={{
        position: 'absolute',
        left: 'clamp(20px,5vw,56px)',
        right: 'clamp(20px,5vw,56px)',
        bottom: 'clamp(18px,4vw,40px)',
        color: clara ? '#fff8e8' : '#13234f',
        textShadow: clara ? '0 2px 18px rgba(0,0,0,.55)' : 'none',
      }}
    >
      <span style={{ display: 'block', color: clara ? '#e7c66a' : '#9a7424', fontWeight: 800, letterSpacing: '.16em', fontSize: 12 }}>
        TEMPLO MAÇÔNICO
      </span>
      <span style={{ display: 'block', fontFamily: serif, fontSize: 'clamp(34px,7vw,64px)', lineHeight: 1, marginTop: 6 }}>
        Ivan Damasceno
      </span>
      <span style={{ display: 'block', marginTop: 8, fontSize: 'clamp(15px,2.5vw,18px)' }}>
        Interior do Templo da Verdadeira Luz nº 06, visto através das colunas, de frente para o Oriente.
      </span>
    </figcaption>
  );
}

export default function PreviaTemploHistoriaPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="História · Prévia"
        eyebrow="Escolha do esmaecimento"
        titulo="O Templo através das colunas"
        resumo="Três formas de compor a imagem A na seção da História. A página final só muda depois da escolha."
      />
      <section className="vl6-sec" style={{ paddingTop: 24, paddingBottom: 80 }}>
        <div className="vl6-wrap">
          <Rotulo numero="1" titulo="Esmaecimento suave no creme" texto="A foto se dissolve na cor da página, com a legenda assentada na parte clara. É a opção mais leve e institucional." />
          <figure style={{ position: 'relative', margin: 0, overflow: 'hidden', borderRadius: 28, background: '#f7f2e7' }}>
            <img src={FOTO} alt="Interior do Templo Ivan Damasceno visto através das colunas" width={1280} height={720} style={{ display: 'block', width: '100%', height: 'clamp(380px,62vw,680px)', objectFit: 'cover' }} />
            <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(247,242,231,0) 42%, rgba(247,242,231,.72) 72%, #f7f2e7 100%)' }} />
            <Legenda />
          </figure>
          <p style={{ fontFamily: serif, fontStyle: 'italic', color: '#13234f', fontSize: 'clamp(24px,4vw,36px)', lineHeight: 1.35, borderLeft: '3px solid #c9a227', paddingLeft: 24, margin: '36px 0 0' }}>
            Uma Loja Maçônica não se mede apenas pelo tempo de sua existência, mas pelas vidas que transforma.
          </p>

          <Rotulo numero="2" titulo="Transição para o azul-marinho" texto="A parte inferior mergulha no azul da identidade da Loja e prepara a leitura da seção seguinte, com legenda clara e dourada." />
          <figure style={{ position: 'relative', margin: 0, overflow: 'hidden', borderRadius: 28, background: '#0d1b3e' }}>
            <img src={FOTO} alt="Interior do Templo Ivan Damasceno visto através das colunas" width={1280} height={720} style={{ display: 'block', width: '100%', height: 'clamp(380px,62vw,680px)', objectFit: 'cover' }} />
            <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(13,27,62,0) 38%, rgba(13,27,62,.62) 72%, #0d1b3e 100%)' }} />
            <Legenda clara />
          </figure>
          <div style={{ background: '#0d1b3e', color: '#f7f2e7', borderRadius: '0 0 28px 28px', padding: 'clamp(24px,5vw,48px)', marginTop: -28, paddingTop: 56 }}>
            <p style={{ fontFamily: serif, fontStyle: 'italic', fontSize: 'clamp(24px,4vw,36px)', lineHeight: 1.35, margin: 0 }}>
              Pelos valores que preserva e pelo legado que deixa às futuras gerações.
            </p>
          </div>

          <Rotulo numero="3" titulo="Véu dourado com cartão sobreposto" texto="Esmaecimento curto, filete dourado e cartão de legenda entrando sobre a foto. É a opção mais marcada, sem esconder as colunas." />
          <div style={{ position: 'relative', marginBottom: 72 }}>
            <figure style={{ position: 'relative', margin: 0, overflow: 'hidden', borderRadius: 28, background: '#f7f2e7' }}>
              <img src={FOTO} alt="Interior do Templo Ivan Damasceno visto através das colunas" width={1280} height={720} style={{ display: 'block', width: '100%', height: 'clamp(380px,62vw,680px)', objectFit: 'cover' }} />
              <div aria-hidden style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(247,242,231,0) 58%, rgba(201,162,39,.28) 84%, rgba(247,242,231,.96) 100%)' }} />
            </figure>
            <figcaption style={{ position: 'relative', margin: '-64px clamp(16px,5vw,56px) 0', background: 'rgba(255,252,244,.96)', border: '1px solid rgba(201,162,39,.45)', borderTop: '4px solid #c9a227', borderRadius: 20, padding: 'clamp(20px,4vw,34px)', boxShadow: '0 24px 60px rgba(19,35,79,.18)' }}>
              <span style={{ display: 'block', color: '#9a7424', fontWeight: 800, letterSpacing: '.16em', fontSize: 12 }}>TEMPLO MAÇÔNICO</span>
              <span style={{ display: 'block', fontFamily: serif, color: '#13234f', fontSize: 'clamp(34px,6vw,54px)', lineHeight: 1, marginTop: 6 }}>Ivan Damasceno</span>
              <span style={{ display: 'block', color: '#4b5568', marginTop: 8, fontSize: 17, lineHeight: 1.5 }}>
                Interior do Templo da Verdadeira Luz nº 06, visto através das colunas, de frente para o Oriente.
              </span>
            </figcaption>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
