// Prueba de punta a punta contra Supabase local + next dev.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:3000';
const MAIL = 'http://127.0.0.1:54324';
const shots = process.env.SHOTS || '/tmp/e2e/shots';
require('fs').mkdirSync(shots, { recursive: true });

async function inviteLink(email) {
  for (let i = 0; i < 30; i++) {
    const r = await (await fetch(`${MAIL}/api/v1/search?query=to:${encodeURIComponent(email)}`)).json();
    if (r.messages?.length) {
      const m = await (await fetch(`${MAIL}/api/v1/message/${r.messages[0].ID}`)).json();
      const href = m.HTML.match(/href="([^"]+auth\/confirm[^"]+)"/)[1].replace(/&amp;/g, '&');
      return href;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('No llegó el correo a ' + email);
}

function step(name) { console.log('▶', name); }

(async () => {
  const b = await chromium.launch();
  const errors = [];
  const ctx = (vp) => b.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const watch = (p, who) => {
    p.on('pageerror', (e) => errors.push(`${who} pageerror: ${e.message}`));
    p.on('console', (m) => m.type() === 'error' && errors.push(`${who} console: ${m.text()}`));
  };

  // ---------- Admin ----------
  const adminCtx = await ctx({ width: 1366, height: 900 });
  const admin = await adminCtx.newPage(); watch(admin, 'admin');
  step('admin entra');
  await admin.goto(BASE + '/login');
  await admin.fill('#email', 'victor@prueba.local');
  await admin.fill('#password', 'Clave-Prueba-2026');
  await admin.click('button:has-text("Entrar")');
  await admin.waitForURL('**/inicio');

  step('configuración');
  await admin.goto(BASE + '/admin/configuracion');
  await admin.fill('input[name=monthly_contribution]', '100000');
  await admin.click('button:has-text("Guardar")');
  await admin.waitForLoadState('networkidle');

  step('crea socios');
  for (const [n, e] of [['Laura Sánchez', 'laura@prueba.local'], ['Carlos Barón', 'carlos@prueba.local']]) {
    await admin.goto(BASE + '/admin/socios');
    await admin.fill('#full_name', n);
    await admin.fill('#email', e);
    await admin.click('button:has-text("Crear y enviar invitación")');
    await admin.getByText('Le llegó a ' + e).waitFor({ timeout: 15000 });
  }
  await admin.screenshot({ path: `${shots}/01-admin-socios.png`, fullPage: true });

  // ---------- Socios aceptan la invitación ----------
  const socios = {};
  for (const [key, email] of [['laura', 'laura@prueba.local'], ['carlos', 'carlos@prueba.local']]) {
    step('invitación ' + key);
    const c = await ctx({ width: 390, height: 844 });
    const p = await c.newPage(); watch(p, key);
    await p.goto(await inviteLink(email));
    await p.waitForURL('**/auth/clave');
    await p.fill('#password', 'Socio-Prueba-2026');
    await p.fill('#confirm', 'Socio-Prueba-2026');
    await p.check('#consent');
    await p.click('button:has-text("Guardar y entrar")');
    await p.waitForURL('**/inicio');
    socios[key] = p;
  }
  const laura = socios.laura, carlos = socios.carlos;

  step('aportes de los socios');
  for (const [p, amount] of [[laura, '100000'], [carlos, '200000']]) {
    await p.goto(BASE + '/aportes');
    await p.fill('#amount', amount);
    await p.fill('#paid_on', new Date().toISOString().slice(0, 10));
    await p.setInputFiles('#receipt', require('path').join(__dirname, 'comprobante.png'));
    await p.click('button:has-text("Enviar para validación")');
    await p.getByText('Aporte enviado').waitFor({ timeout: 20000 });
  }
  await laura.screenshot({ path: `${shots}/02-socio-aportes.png`, fullPage: true });

  step('admin valida');
  await admin.goto(BASE + '/admin/aportes');
  await admin.screenshot({ path: `${shots}/03-admin-validar.png`, fullPage: true });
  for (let i = 0; i < 2; i++) {
    await admin.locator('button:has-text("Aprobar")').first().click();
    await admin.waitForLoadState('networkidle');
    await admin.waitForTimeout(800);
  }

  step('rendimiento según saldo');
  await admin.goto(BASE + '/admin/movimientos');
  await admin.fill('#amount', '30000');
  await admin.fill('#description', 'Rendimiento CDT de prueba');
  await admin.click('button:has-text("Guardar movimiento")');
  await admin.getByText('Movimiento guardado').waitFor({ timeout: 15000 });

  step('inversión');
  await admin.goto(BASE + '/admin/inversiones');
  await admin.fill('input[name=name]', 'CDT Banco prueba');
  await admin.fill('input[name=amount]', '150000');
  await admin.click('button:has-text("Guardar")');
  await admin.waitForLoadState('networkidle');

  step('rifa');
  await admin.goto(BASE + '/admin/rifas');
  await admin.fill('input[name=ticket_price]', '10000');
  await admin.click('button:has-text("Abrir rifa")');
  await admin.getByText('Registrar resultado').waitFor({ timeout: 15000 });

  await laura.goto(BASE + '/rifas');
  for (const n of ['07', '41']) {
    await laura.getByRole('button', { name: `Número ${n}, libre` }).click();
    await laura.fill('#buyer', 'Comprador ' + n);
    await laura.click('button:has-text("Registrar venta")');
    await laura.getByRole('button', { name: new RegExp(`Número ${n}, vendido`) }).waitFor({ timeout: 15000 });
  }
  await carlos.goto(BASE + '/rifas');
  await carlos.getByRole('button', { name: 'Número 12, libre' }).click();
  await carlos.fill('#buyer', 'Tía Rosa');
  await carlos.click('button:has-text("Registrar venta")');
  await carlos.getByRole('button', { name: /Número 12, vendido/ }).waitFor({ timeout: 15000 });
  await carlos.screenshot({ path: `${shots}/04-socio-rifa.png`, fullPage: true });

  await admin.goto(BASE + '/admin/rifas');
  await admin.screenshot({ path: `${shots}/05-admin-rifa.png`, fullPage: true });
  await admin.fill('input[name=lottery_result]', '4341');
  await admin.click('button:has-text("Confirmar resultado")');
  await admin.getByText('Ganó el 41').waitFor({ timeout: 15000 });

  step('préstamo');
  await carlos.goto(BASE + '/prestamos');
  await carlos.fill('#amount', '100000');
  await carlos.fill('#installments', '3');
  await carlos.fill('#message', 'Para una urgencia');
  await carlos.click('button:has-text("Enviar solicitud")');
  await carlos.getByText('Solicitud enviada').waitFor({ timeout: 15000 });

  await admin.goto(BASE + '/admin/prestamos');
  await admin.fill('input[name=amount]', '80000');
  await admin.fill('textarea[name=message]', 'Te puedo prestar 80.000');
  await admin.click('button:has-text("Modificar y devolver")');
  await admin.getByText('Devuelto al socio').waitFor({ timeout: 15000 });

  await carlos.goto(BASE + '/prestamos');
  await carlos.click('button:has-text("Aceptar cambios")');
  await carlos.getByText('Activo').first().waitFor({ timeout: 15000 });
  await carlos.screenshot({ path: `${shots}/06-socio-prestamo.png`, fullPage: true });

  await admin.goto(BASE + '/admin/prestamos');
  await admin.locator('button:has-text("Registrar pago")').first().click();
  await admin.waitForLoadState('networkidle');

  step('votación');
  await admin.goto(BASE + '/admin/votaciones');
  await admin.fill('input[name=question]', '¿Invertimos en un CDT a 6 meses?');
  await admin.click('button:has-text("Pegar enlace de imagen")');
  await admin.fill('input[name=image_url]', 'https://example.com/cdt.jpg');
  await admin.fill('input[name=link_url]', 'https://example.com/cdt');
  const close = new Date(Date.now() + 2 * 86400000);
  await admin.fill('input[name=closes_at]', close.toISOString().slice(0, 16));
  await admin.click('button:has-text("Abrir votación")');
  await admin.getByText('Votación abierta').waitFor({ timeout: 15000 });
  await laura.goto(BASE + '/votaciones');
  await laura.click('button:has-text("Sí")');
  await laura.getByText('Votaste').waitFor({ timeout: 15000 });

  step('inicio socio y extracto');
  await laura.goto(BASE + '/inicio');
  await laura.screenshot({ path: `${shots}/07-socio-inicio.png`, fullPage: true });
  const mes = new Date().toISOString().slice(0, 7);
  const pdf = await laura.request.get(`${BASE}/api/extracto?mes=${mes}`);
  console.log('extracto', pdf.status(), pdf.headers()['content-type'], (await pdf.body()).length, 'bytes');
  require('fs').writeFileSync(`${shots}/extracto.pdf`, await pdf.body());
  // Laura no puede ver el extracto de Carlos
  const { data } = { data: null };
  const other = await laura.request.get(`${BASE}/api/extracto?mes=${mes}&socio=00000000-0000-0000-0000-000000000000`);
  console.log('extracto ajeno', other.status());

  step('admin resumen, cierre y registro');
  await admin.goto(BASE + '/admin');
  await admin.screenshot({ path: `${shots}/08-admin-resumen.png`, fullPage: true });
  await admin.goto(BASE + '/admin/cierre');
  await admin.screenshot({ path: `${shots}/09-admin-cierre.png`, fullPage: true });
  await admin.goto(BASE + '/admin/registro');
  await admin.screenshot({ path: `${shots}/10-admin-registro.png`, fullPage: true });

  step('acceso de socio a páginas de admin');
  await laura.goto(BASE + '/admin/socios');
  console.log('socio en /admin/socios ->', new URL(laura.url()).pathname);

  console.log('ERRORES:', errors.length ? errors.join('\n') : 'ninguno');
  await b.close();
})().catch((e) => { console.error('FALLÓ:', e.message); process.exit(1); });
