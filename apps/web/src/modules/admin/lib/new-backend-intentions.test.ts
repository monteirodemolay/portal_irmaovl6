import { describe, expect, it } from 'vitest';
import { ADMIN_TOOLS } from './admin-tool-directory';
import { intentionForAdminTool, NEW_BACKEND_INTENTIONS } from './new-backend-intentions';

describe('novo back-end: equivalência com o que já existe', () => {
  it('dá destino aos 62 módulos atuais, sem repetir nem inventar módulo', () => {
    const destinations = ADMIN_TOOLS.map((tool) => ({
      href: tool.href,
      intention: intentionForAdminTool(tool),
    }));
    expect(destinations).toHaveLength(62);
    expect(new Set(destinations.map((item) => item.href)).size).toBe(62);
    expect(
      destinations.every((item) =>
        NEW_BACKEND_INTENTIONS.some((intention) => intention.key === item.intention),
      ),
    ).toBe(true);
  });

  it('não cria Tesouraria nem outra gestão que ainda não existe', () => {
    const text = NEW_BACKEND_INTENTIONS.map((item) => `${item.title} ${item.description}`).join(' ');
    expect(text).not.toMatch(/tesouraria|hospitaleiro|patrimônio|compras/i);
  });
});
