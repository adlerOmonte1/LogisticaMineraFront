import { AUDITORIA_ROUTES } from './auditoria.routes';
import { AuditoriaPage } from './pages/auditoria/auditoria.page';

describe('rutas de auditoría', () => {
  it('la ruta carga la página y exige el permiso de auditoría (HU-M09-03)', async () => {
    const [raiz] = AUDITORIA_ROUTES;

    const pagina = await raiz.loadComponent?.();

    expect(raiz.canActivate?.length).toBe(1);
    expect(pagina).toBe(AuditoriaPage);
  });
});
