import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {fallosDePolitica} from './csp-policy.mjs';
const BASE=process.env.PREVIEW_URL ?? 'http://127.0.0.1:4321';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
// CSP: todo contexto anota las violaciones (evento y consola); al final se exige cero.
const violaciones=[];
async function nuevoContexto(opciones,registro=violaciones) {
  const contexto=await browser.newContext(opciones);
  await contexto.exposeFunction('__violacionCsp',v=>registro.push(v));
  await contexto.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>
    window.__violacionCsp(`${location.pathname} ${e.effectiveDirective} ${e.blockedURI} ${e.sourceFile}:${e.lineNumber}`)));
  contexto.on('console',m=>{ if (/Content[- ]Security[- ]Policy/i.test(m.text())) registro.push(`consola ${m.page()?.url()} ${m.text()}`); });
  return contexto;
}
async function exigirMetaCsp(page) {
  const meta=page.locator('head meta[http-equiv="content-security-policy" i]');
  assert.equal(await meta.count(),1,'falta el <meta> CSP en '+page.url());
  assert.deepEqual(fallosDePolitica(await meta.getAttribute('content')),[],'política CSP de '+page.url());
}
// Cada portada debe enlazar al menos un caso.
async function enlacesDeCasos(page) {
  const hrefs=await page.locator('a[href*="/cases/"]').evaluateAll(as=>as.map(a=>a.href));
  assert.ok(hrefs.length>0,'sin casos enlazados en '+page.url());
  return hrefs;
}
try {
  // Control positivo: la política bloquea un script en línea inyectado y el registro lo anota.
  const registradas=[];
  const control=await nuevoContexto({},registradas);
  const pc=await control.newPage();
  await pc.goto(BASE+'/',{waitUntil:'networkidle'});
  const ejecutado=await pc.evaluate(()=>{
    const s=document.createElement('script');
    s.textContent='window.__inyectado=true';
    document.body.appendChild(s);
    return window.__inyectado===true;
  });
  await pc.waitForTimeout(500);
  assert.equal(ejecutado,false,'el script en línea inyectado no debe ejecutarse');
  assert.ok(registradas.some(v=>v.startsWith('/ script-src')),'el evento de violación no quedó registrado: '+JSON.stringify(registradas));
  assert.ok(registradas.some(v=>v.startsWith('consola ')),'el error de consola no quedó registrado: '+JSON.stringify(registradas));
  await control.close();

  // Escritorio ES, claro.
  const claro=await nuevoContexto({viewport:{width:1440,height:900},colorScheme:'light'});
  const page=await claro.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(BASE+'/',{waitUntil:'networkidle'});
  await exigirMetaCsp(page);
  const casosEs=await enlacesDeCasos(page);
  assert.match(await page.getByRole('heading',{level:1}).innerText(),/Construyo/);
  for (const id of ['casos','capacidades','ecosistema','trayectoria','contacto']) assert.equal(await page.locator('#'+id).count(),1,'falta #'+id);
  assert.equal(await page.locator('header.pf-banda').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(34, 59, 89)','la banda usa la marca');
  assert.equal(await page.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(245, 246, 248)','body claro');
  assert.equal(await page.locator('#casos').evaluate(el=>getComputedStyle(el).color),'rgb(26, 29, 36)','texto claro');
  const det=page.locator('#casos details').first();
  await det.locator('summary').click();
  assert.equal(await det.evaluate(el=>el.open),true,'los detalles del caso abren');
  await page.locator('header a[hreflang="en"]').first().click();
  await page.waitForURL('**/en/');
  await exigirMetaCsp(page);
  assert.match(await page.getByRole('heading',{level:1}).innerText(),/Build/);
  assert.deepEqual(errors,[]);

  // Todas las páginas de caso enlazadas desde ambas portadas.
  for (const caso of new Set([...casosEs,...await enlacesDeCasos(page)])) {
    const respuesta=await page.goto(caso,{waitUntil:'networkidle'});
    assert.ok(respuesta?.ok(),'el caso no responde: '+caso);
    await exigirMetaCsp(page);
  }
  assert.deepEqual(errors,[]);

  // Escritorio, oscuro.
  const oscuro=await nuevoContexto({viewport:{width:1440,height:900},colorScheme:'dark'});
  const dark=await oscuro.newPage();
  await dark.goto(BASE+'/',{waitUntil:'networkidle'});
  assert.equal(await dark.locator('body').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(11, 15, 20)','body oscuro');
  assert.equal(await dark.locator('#casos').evaluate(el=>getComputedStyle(el).color),'rgb(226, 232, 244)','texto oscuro');

  // Movimiento reducido: sin canvas, video solo con el botón.
  const quieto=await nuevoContexto({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  const rm=await quieto.newPage();
  await rm.goto(BASE+'/',{waitUntil:'networkidle'});
  await rm.waitForTimeout(1500);
  assert.equal(await rm.locator('canvas').count(),0,'sin escena con reduced motion');
  const boton=rm.locator('button[aria-controls="video-nextia"]');
  await boton.scrollIntoViewIfNeeded();
  await rm.waitForTimeout(500);
  assert.equal(await boton.getAttribute('aria-pressed'),'false','el video no arranca solo');
  await boton.click();
  await rm.waitForFunction(()=>document.querySelector('#video-nextia')?.paused===false,null,{timeout:10000});
  assert.equal(await boton.getAttribute('aria-pressed'),'true','el botón reproduce');
  await boton.click();
  assert.equal(await boton.getAttribute('aria-pressed'),'false','el botón pausa');

  // Escena: se fuerza hardware suficiente; solo se exige si el navegador tiene WebGL2.
  const potente=await nuevoContexto({viewport:{width:1440,height:900}});
  await potente.addInitScript(()=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>8});
    Object.defineProperty(navigator,'deviceMemory',{get:()=>8});
  });
  const fx=await potente.newPage();
  const errFx=[];
  fx.on('pageerror',e=>errFx.push(e.message));
  await fx.goto(BASE+'/',{waitUntil:'networkidle'});
  const webgl2=await fx.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'));
  if (webgl2) {
    await fx.locator('[data-hero-escena] canvas').waitFor({timeout:10000});
    assert.equal(await fx.locator('canvas').count(),1,'una sola escena');
    const pausa=fx.locator('[data-hero-pausa]');
    assert.equal(await pausa.isVisible(),true,'la pausa aparece al montar');
    const antes=await pausa.getAttribute('aria-pressed');
    await pausa.click();
    assert.notEqual(await pausa.getAttribute('aria-pressed'),antes,'la pausa alterna');
    assert.deepEqual(errFx,[]);
  } else {
    console.log('escena no verificable: sin WebGL2');
  }
  await potente.close();

  // Móvil: sin desborde, menú que abre y cierra con Esc devolviendo el foco.
  const movil=await nuevoContexto({viewport:{width:390,height:844}});
  const small=await movil.newPage();
  await small.goto(BASE+'/',{waitUntil:'networkidle'});
  const m=await small.evaluate(()=>({innerWidth,scrollWidth:document.documentElement.scrollWidth}));
  assert.ok(m.scrollWidth<=m.innerWidth+2,'desborde horizontal: '+JSON.stringify(m));
  const menu=small.locator('[data-menu-movil]');
  assert.equal(await menu.isVisible(),true,'menú móvil visible');
  await menu.locator('summary').click();
  assert.equal(await menu.evaluate(el=>el.open),true,'el menú abre');
  assert.ok(await menu.getByRole('link',{name:'Contacto'}).isVisible());
  await small.keyboard.press('Escape');
  assert.equal(await menu.evaluate(el=>el.open),false,'Esc cierra el menú');
  assert.equal(await small.evaluate(()=>document.activeElement?.tagName),'SUMMARY','el foco vuelve al summary');
  await menu.locator('summary').click();
  const enlacesMenu=await menu.locator('nav a').count();
  for (let i=0;i<=enlacesMenu;i++) await small.keyboard.press('Tab');
  assert.equal(await menu.evaluate(el=>el.open),false,'al salir con Tab el menú se cierra');

  // Sin JS: contenido, menú nativo, pausa oculta.
  const sinJs=await nuevoContexto({javaScriptEnabled:false,viewport:{width:390,height:844}});
  const noJs=await sinJs.newPage();
  await noJs.goto(BASE+'/',{waitUntil:'domcontentloaded'});
  await noJs.locator('[data-menu-movil] summary').click();
  assert.equal(await noJs.locator('[data-menu-movil]').evaluate(el=>el.open),true,'menú nativo sin JS');
  assert.equal(await noJs.locator('[data-hero-pausa]').isVisible(),false,'sin JS no hay botón de pausa');
  assert.equal(await noJs.locator('button[aria-controls="video-nextia"]').isVisible(),false,'sin JS no hay botón de video');
  assert.equal(await noJs.locator('[data-hero-poster]').isVisible(),true,'sin JS queda el póster');
  assert.deepEqual(violaciones,[],'violaciones de CSP');
  await claro.close();await oscuro.close();await quieto.close();await movil.close();await sinJs.close();
  console.log('Portada E2E: ES/EN, claro/oscuro, reduced motion, móvil, sin JS');
} finally { await browser.close(); }
