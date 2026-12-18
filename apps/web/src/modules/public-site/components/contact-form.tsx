'use client';

import { useState, type FormEvent } from 'react';

/**
 * Formulário de contato sem banco: a mensagem é montada no aparelho de
 * quem escreve e sai pelo WhatsApp ou pelo e-mail da Loja. Nada é gravado
 * pelo site (nem no Firestore nem no Wix), então não há dado pessoal guardado.
 */
export function ContactForm({ whatsapp, email }: { whatsapp: string; email: string }) {
  const [erro, setErro] = useState<string | null>(null);

  function enviar(event: FormEvent<HTMLFormElement>, canal: 'whatsapp' | 'email') {
    event.preventDefault();
    const form = event.currentTarget;
    const dados = new FormData(form);
    const nome = String(dados.get('nome') ?? '').trim();
    const assunto = String(dados.get('assunto') ?? '').trim();
    const mensagem = String(dados.get('mensagem') ?? '').trim();
    if (!nome || !mensagem) {
      setErro('Preencha o nome e a mensagem.');
      return;
    }
    setErro(null);
    const texto = `Olá! Sou ${nome}.\nAssunto: ${assunto}\n\n${mensagem}`;
    const href =
      canal === 'whatsapp'
        ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`
        : `mailto:${email}?subject=${encodeURIComponent(`[Site] ${assunto}`)}&body=${encodeURIComponent(texto)}`;
    window.open(href, '_blank', 'noopener');
  }

  return (
    <form
      onSubmit={(e) => enviar(e, whatsapp ? 'whatsapp' : 'email')}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        padding: 26,
        background: '#fff',
        borderRadius: 16,
        border: '1px solid var(--line)',
      }}
    >
      <div className="serif" style={{ fontSize: 30, fontWeight: 700, color: 'var(--navy)' }}>
        Envie uma mensagem
      </div>
      <label className="field">
        Nome
        <input name="nome" type="text" autoComplete="name" required maxLength={120} />
      </label>
      <label className="field">
        Assunto
        <select name="assunto" defaultValue="Informações institucionais">
          <option>Informações institucionais</option>
          <option>Eventos</option>
          <option>Ações sociais</option>
          <option>Imprensa</option>
        </select>
      </label>
      <label className="field">
        Mensagem
        <textarea name="mensagem" rows={5} required maxLength={2000} />
      </label>
      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: 'var(--muted)' }}>
        A mensagem abre no seu WhatsApp ou e-mail, já escrita, e vai direto para a Loja. O site não
        guarda o que você escreve.
      </p>
      {erro ? (
        <p role="alert" style={{ margin: 0, color: '#9b1c1c', fontWeight: 700 }}>
          {erro}
        </p>
      ) : null}
      <div className="stack">
        {whatsapp ? (
          <button
            type="submit"
            className="btn solid"
            style={{ font: 'inherit', fontWeight: 800, cursor: 'pointer' }}
          >
            Enviar pelo WhatsApp
          </button>
        ) : null}
        {email ? (
          <button
            type="button"
            className="btn"
            style={{ font: 'inherit', fontWeight: 800, cursor: 'pointer', background: '#fff' }}
            onClick={(e) => {
              const form = e.currentTarget.form;
              if (form)
                enviar(
                  {
                    preventDefault() {},
                    currentTarget: form,
                  } as unknown as FormEvent<HTMLFormElement>,
                  'email',
                );
            }}
          >
            Enviar por e-mail
          </button>
        ) : null}
      </div>
    </form>
  );
}
