import { CONSOLIDACION_ROUTES } from './consolidacion.routes';
import { ConsolidacionPage } from './pages/consolidacion/consolidacion.page';

describe('rutas de consolidación', () => {
  it('la raíz carga la página de consolidación', async () => {
    const [raiz] = CONSOLIDACION_ROUTES;

    const pagina = await raiz.loadComponent?.();

    expect(pagina).toBe(ConsolidacionPage);
  });
});
