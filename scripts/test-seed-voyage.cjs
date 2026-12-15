// 构建后运行 R6_DIR=/path/to/games/seed-voyage node scripts/test-seed-voyage.cjs。全程拦截，不提供线上模式。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');
const game = require(process.cwd() + '/src/data/games.json').find(g => g.slug === 'seed-voyage');
const languages = Object.keys(require(process.cwd() + '/src/data/tideport-ui.json'));
const site = 'https://www.edugamehq.com';
const host = 'https://games.edugamehq.com';
const slug = 'games/seed-voyage/';
const home = lang => lang === 'en' ? '/' : '/' + lang.toLowerCase() + '/';
const dist = path.resolve(process.env.SITE_DIST || 'dist');
const chrome = process.argv.includes('--chrome');
const out = path.resolve(process.env.R6_OUT || '.astro/seed-voyage',chrome ? 'chrome' : 'evidence');
const key = 'ehq.seed-voyage.R6.1';
const boot=fs.readFileSync(path.join(process.env.R6_DIR,'index.html'));
assert.equal(createHash('sha256').update(boot).digest('hex'),'529c16d13227d1ba8ea5465dd308fa828c0d29e6f6a31a1747767166b85ace66');
const raw=host+'/'+slug+'r6.html.txt';
const r6 = fs.readFileSync(path.join(process.env.R6_DIR, 'r6.html.txt'));
const digest = createHash('sha256').update(r6).digest('hex');
assert.equal(digest, '424f39659e4a52e7166c2f6e954212bbea790b872325c60730d71ae4529a635d');
const translations = JSON.parse(r6.toString().split('const translations=')[1].split('\n')[0].replace(/;$/, ''));
const pairs = {en:'ja',ja:'en',zh:'pt-BR','pt-BR':'zh',es:'fr',fr:'es',de:'ko',ko:'de',hi:'ru',ru:'hi',ar:'he',he:'ar'};
assert.deepEqual(game.uiLanguages,languages);
assert.deepEqual(new Set(Object.keys(translations)),new Set(languages));
assert.equal(game.verified,false);
assert.equal(languages.length, 12);
assert.deepEqual(Object.keys(game.localized), languages);
assert.equal(game.playCount, undefined);
assert.equal(game.iframeCompatible, true);
fs.mkdirSync(out, { recursive:true });

async function verify(browser, lang) {
  const copy = game.localized[lang];
  const mobile = ['ar','he','zh','pt-BR','de','hi'].includes(lang);
  const width = mobile ? 320 : 1280;
  const ctx = await browser.newContext({
    offline:true, locale:'en-US', viewport:{width,height:mobile ? 700 : 900},
    isMobile:mobile, hasTouch:mobile, serviceWorkers:'block', reducedMotion:'reduce'
  });
  let page = await ctx.newPage();
  page.setDefaultTimeout(9000);
  const base = home(lang);
  const category = base + 'library/';
  const detail = base + slug;
  const target = host + '/' + slug + '?lang=' + lang;
  const report = {lang,width,digest,checkpoints:{},returns:[],requests:[],messages:[],errors:[],gameRequests:[],pages:[]};
  let stage = 'home';
  ctx.on('weberror', error => report.errors.push([stage,error.message]));
  ctx.on('console', msg => {
    if (['warning','error'].includes(msg.type()))
      report.messages.push([stage,msg.type(),msg.text().slice(0,200),msg.location().url]);
  });
  await ctx.route('**/*', route => {
    const req = route.request();
    const url = new URL(req.url());
    const log = outcome => report.requests.push([stage,outcome,req.resourceType(),url.href]);
    if(url.href===raw){log('R6');return route.fulfill({body:r6,contentType:'text/plain'})}
    // 老目录还有其他游戏的远程缩略图。仍拦截、记入 requests，不将它们计为本作加载。
    if (url.origin === host && (url.pathname.startsWith('/'+slug) || req.resourceType() !== 'image')) {
      report.gameRequests.push([stage,url.href,req.isNavigationRequest() && req.frame() === page.mainFrame()]);
      if (languages.some(code=>url.href===host+'/'+slug+'?lang='+code)) {
        log('R6');
        return route.fulfill({body:boot,contentType:'text/html; charset=utf-8'});
      }
    }
    if (url.origin === site && !/^\/(cdn-cgi|collect)\//.test(url.pathname)) {
      let file = path.resolve(dist, '.' + url.pathname);
      if (file === dist || file.startsWith(dist + path.sep)) {
        if (fs.statSync(file,{throwIfNoEntry:false})?.isDirectory()) file = path.join(file,'index.html');
        if (fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
          log('dist');
          return route.fulfill({path:file});
        }
        log('missing');
        return route.fulfill({status:404,body:'Not found'});
      }
    }
    log('blocked');
    return route.abort('blockedbyclient');
  });
  const screen = async name => {
    await page.screenshot({path:path.join(out,lang+'-'+name+'.png'),fullPage:name==='detail'});
  };
  const action = locator => mobile ? locator.tap() : locator.click();
  const check = async expected => {
    await page.waitForURL(site+expected);
    const state = await page.evaluate(() => ({
      url:location.href,lang:document.documentElement.lang,dir:document.documentElement.dir,
      title:document.title,width:innerWidth,scroll:document.documentElement.scrollWidth,
      canonical:document.querySelector('link[rel="canonical"]')?.href
    }));
    report.pages.push(state);
    assert.equal(state.lang,lang);
    if (expected === category) assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);
    else assert.equal(state.canonical,site+expected);
    assert.equal(state.dir,['ar','he'].includes(lang) ? 'rtl' : 'ltr');
  };
  const gameURL = code => host+'/'+slug+'?lang='+code;
  const returnURL = code => site+home(code)+slug;
  const landing = async (code, name) => {
    await page.locator('#tuft').waitFor();
    const snapshot = await page.evaluate(k => {
      const stored = JSON.parse(localStorage.getItem(k));
      const labels = Object.fromEntries(['home','round','tuft','undo','help'].map(id =>
        [id, document.getElementById(id).getAttribute('aria-label')]));
      const canvas = document.querySelector('canvas');
      return {
        href:location.href, back:document.querySelector('#home').href, html:document.documentElement.lang,
        dir:document.documentElement.dir, physical:document.querySelector('main').dir,
        width:innerWidth, scroll:document.documentElement.scrollWidth,
        selected:document.querySelector('#language').value,
        title:document.querySelector('h1').textContent, labels,
        canvas:[canvas.width,canvas.height],status:document.querySelector('#status').textContent,
        stored,live:state
      };
    },key);
    report.checkpoints[name] = snapshot;
    assert.equal(snapshot.href,gameURL(code));
    assert.equal(snapshot.back,returnURL(code));
    assert.equal(snapshot.html,code==='zh'?'zh-Hans':code);
    assert.equal(snapshot.dir,['ar','he'].includes(code)?'rtl':'ltr');
    assert.equal(snapshot.physical,'ltr');
    assert(snapshot.scroll<=snapshot.width+1);
    assert(snapshot.canvas.every(n=>n>0));
    assert.equal(snapshot.selected,code);
    assert.equal(snapshot.title,game.localized[code].title);
    for(const [id,label] of Object.entries(snapshot.labels))
      assert.equal(label,(id==='home'?'EduGameHQ · ':'')+translations[code]['game.'+(id==='home'?'details':id)]);
    assert.equal(await page.locator('#home').textContent(), 'EduGameHQ ↗');
    assert(game.localized[code].resume.includes('EduGameHQ ↗'));
    const {stored,live}=snapshot;
    assert.deepEqual(live,stored);
    assert.equal(stored.lang,code);
    assert.equal(stored.v,6);
    assert.equal(stored.active,null);
    if (name==='cold') {
      assert.deepEqual(stored.boards[0].actions,[]);
    } else {
      assert.deepEqual(stored.boards[0].actions,[2]);
      assert(await page.locator('#undo').isEnabled());
      if (name!=='played') assert.deepEqual(stored,{...report.checkpoints.played.stored,lang:code});
    }
    await screen(name);
  };
  const launch = async (code, name) => {
    const before=report.gameRequests.length;
    stage=name;
    assert.equal(page.url(),returnURL(code));
    assert.equal(await page.locator('#standalone').getAttribute('href'),gameURL(code));
    const [response] = await Promise.all([
      page.waitForResponse(r=>r.url()===gameURL(code)), action(page.locator('#standalone'))
    ]);
    assert.equal(response.status(),200);
    await page.waitForURL(gameURL(code));
    assert.equal(ctx.pages().length,1);
    await landing(code,name);
    assert.deepEqual(report.gameRequests.slice(before),[[name,gameURL(code),true]]);
  };
  const goHome = async (code,name) => {
    stage=name;
    const before=report.gameRequests.length;
    const href=await page.locator('#home').evaluate(a=>a.href);
    assert.equal(href,returnURL(code));
    const old=page;
    const opening=ctx.waitForEvent('page');
    await action(old.locator('#home'));
    page=await opening;
    page.setDefaultTimeout(9000);
    await page.waitForLoadState();
    assert(await page.evaluate(()=>opener===null&&document.referrer===''));
    await old.close();
    await page.waitForURL(href);
    assert.equal(await page.locator('html').getAttribute('lang'),code);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),href);
    assert.equal(await page.locator('h1').innerText(),game.localized[code].title);
    assert.equal(report.gameRequests.length,before);
    report.returns.push({name,code,href,actual:page.url()});
    await screen(name);
  };
  try {
    await page.goto(site+base);
    await check(base);
    const original = page.locator('a[href="'+detail+'"]:visible').first();
    assert(await original.count(), '首页没有可见的独立详情入口');
    if (lang !== 'en') assert((await original.innerText()).includes(copy.title));
    await original.scrollIntoViewIfNeeded();
    await screen('home');
    const categoryLink = page.locator('footer [data-library]');
    assert.equal(await categoryLink.first().evaluate(a=>a.href),site+category);
    stage = 'category';
    await action(categoryLink.first());
    await check(category);
    await page.selectOption('#topic','E12');
    assert.equal(await page.inputValue('#topic'),'E12');
    const tile = page.locator('a[href="'+detail+'"]:visible').filter({hasText:copy.title}).first();
    await tile.scrollIntoViewIfNeeded();
    await screen('category');
    const card = page.locator('[data-game-id="seed-voyage"]').first();
    if (await card.count()) {
      report.categoryTagsClear = await card.evaluate(el =>
        el.querySelector('.game-tags').getBoundingClientRect().bottom <= el.querySelector('.game-stats').getBoundingClientRect().top+1);
      assert(report.categoryTagsClear);
    }
    assert.equal(await page.locator('[data-game-id="seed-voyage"] .popularity-stat').count(),0);
    stage = 'detail';
    await action(tile);
    await check(detail);
    const state = report.pages.at(-1);
    assert.equal(state.canonical,site+detail);
    assert(state.scroll <= width+1 && state.width === width);
    assert.equal(await page.locator('h1').innerText(),copy.title);
    assert.equal(await page.locator('#brand').getAttribute('href'),base);
    assert.equal(await page.locator('footer [data-library]').evaluate(a=>a.href),site+category);
    assert.equal(await page.locator('.course a').nth(1).getAttribute('href'),base+'library/?topic=E12');
    assert.equal(await page.locator('#site-language').inputValue(),lang);
    assert.equal(await page.locator('#standalone').getAttribute('href'),target);
    assert.equal(await page.locator('iframe[src]').count(),0);
    assert.equal(await page.locator('#embed textarea[readonly]').count(),1);
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index, follow');
    assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'),site+detail);
    assert.equal(await page.locator('meta[property="og:image"]').getAttribute('content'),site+game.image);
    assert.equal(await page.locator('link[hreflang]').count(),13);
    for (const code of [...languages,'x-default']) {
      const canonical = site+home(code==='x-default'?'en':code)+slug;
      assert.equal(await page.locator('link[hreflang="'+code+'"]').getAttribute('href'),canonical);
    }
    assert.equal(await page.locator('meta[name="description"]').getAttribute('content'),copy.description);
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    assert.deepEqual(schema.inLanguage,game.uiLanguages);
    assert.equal(schema.name,copy.title);
    assert.equal(schema.url,state.canonical);
    assert.equal(schema.typicalAgeRange,'6-10');
    assert.equal(schema.aggregateRating,undefined);
    const links = await page.locator('.more .pick').evaluateAll(nodes => nodes.map(a=>a.pathname));
    assert.equal(links.length,5);
    for (const link of links) {
      assert(link.startsWith(base+'games/'));
      assert(fs.existsSync(path.join(dist,link,'index.html')));
    }
    assert.deepEqual(await page.locator('.game-languages > bdi').evaluateAll(nodes => nodes.map(n=>n.lang)), game.uiLanguages);
    assert((await page.locator('.game-languages summary').innerText()).includes(require(process.cwd() + '/src/data/tideport-ui.json')[lang].name));
    await action(page.locator('.game-languages summary'));
    await screen('languages');
    assert(await page.locator('.game-languages > bdi').last().isVisible());
    await action(page.locator('.game-languages summary'));
    assert.equal(await page.locator('.cover img').getAttribute('alt'),copy.coverAlt);
    assert.equal(await page.locator('.cover img').evaluate(async img=>{await img.decode();return img.naturalWidth}),1280);
    const text = await page.locator('main').textContent();
    for(const phrase of ['6–10',copy.flags,copy.outcome,copy.topic,copy.count,copy.gameGuide.howToPlay[0],copy.gameGuide.tips[0],copy.resume])
      assert(text.includes(phrase),phrase);
    assert(await page.locator('#play').isVisible());
    assert(await page.locator('#standalone').isVisible());
    await screen('detail');
    if (['ar','he'].includes(lang)) {
      assert((await page.locator('bdi[data-label=ages]').innerText()).includes('6–10'));
      assert.equal(await page.locator('[data-label=instructions] bdi').count(),3);
    }
    report.detailWidths = {};
    for (const px of [320,375,1280]) {
      await page.setViewportSize({width:px,height:px===1280 ? 900 : 740});
      const measured = await page.evaluate(()=>document.documentElement.scrollWidth);
      assert(measured<=px+1,lang+' horizontal overflow at '+px);
      report.detailWidths[px] = measured;
      if (px!==width) await screen('detail-'+px);
    }
    await page.setViewportSize({width,height:mobile ? 700 : 900});
    await ctx.grantPermissions(['clipboard-write','clipboard-read'],{origin:site});
    await page.locator('#embed summary').press('Enter');
    const field = page.locator('#embed-code');
    assert.equal(await field.getAttribute('dir'),'ltr');
    await page.locator('#copy').press('Enter');
    const ui = require(process.cwd() + '/src/data/tideport-ui.json')[lang];
    await page.waitForFunction(label => document.querySelector('#copy-status').textContent === label,ui.copied);
    report.clipboard = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(report.clipboard,await field.inputValue());
    const title = state.title.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    assert.equal(report.clipboard,'<iframe src="'+target+'" title="'+title+'" width="100%" height="760" style="border:0" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe>');
    assert.equal(await page.locator('[data-label="embedWarning"]').innerText(),ui.memoryNotice);
    assert.deepEqual(report.gameRequests,[]);
    await page.locator('#embed summary').press('Enter');
    stage = 'switch';
    const next = languages[(languages.indexOf(lang)+1)%languages.length];
    await page.selectOption('#site-language',next);
    await page.waitForURL(site+home(next)+slug);
    assert.equal(await page.locator('#standalone').getAttribute('href'),host+'/'+slug+'?lang='+next);
    await page.goBack();
    await check(detail);
    assert.equal(await page.locator('#site-language').inputValue(),lang);
    assert.equal(await page.locator('#standalone').getAttribute('href'),target);
    report.switchTo = next;
    assert.deepEqual(report.gameRequests,[]);
    await launch(lang,'cold');
    assert.deepEqual(report.gameRequests,[['cold',target,true]]);
    stage='throw';
    await action(page.locator('#tuft'));
    await page.waitForFunction(()=>!state.active && B().actions.length===1);
    await landing(lang,'played');
    await goHome(lang,'game-return');
    await launch(lang,'resume');
    stage='reload';
    await page.reload();
    await landing(lang,'reload');
    stage='browser-back';
    await page.goBack();
    await check(detail);
    assert.equal(report.gameRequests.length,3);
    await launch(lang,'after-back');
    // 同时覆盖中葡、阿希双向切换，并让每种语言都遇到异语旧档。
    const other = pairs[lang];
    stage='in-game-change';
    if (['ar','he'].includes(lang)) {
      await page.selectOption('#language','en');
      await landing('en','to-ltr');
      await page.selectOption('#language',lang);
      await landing(lang,'to-rtl');
    }
    await page.selectOption('#language',other);
    await landing(other,'changed');
    await goHome(other,'changed-return');
    await launch(other,'changed-resume');
    await goHome(other,'before-explicit');
    await page.selectOption('#site-language',lang);
    await page.waitForURL(returnURL(lang));
    await launch(lang,'explicit');
    assert.equal(report.gameRequests.length,6);
    assert.equal(report.requests.filter(x=>x[3]===raw).length,6);
    await action(page.locator('#undo'));
    await page.waitForFunction(()=>B().actions.length===0);
    report.afterUndo = await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    assert.deepEqual(report.afterUndo.boards[0].actions,[]);
    assert.equal(report.afterUndo.seed,report.checkpoints.played.stored.seed);
    assert.deepEqual(report.requests.filter(([step,source])=>
      ['cold','throw','resume','reload','after-back','in-game-change','changed-resume','explicit'].includes(step) && source!=='R6'),[]);
    assert.deepEqual(report.errors,[]);
    report.ok = true;
    console.log(lang, '→',other,'→',lang,report.pages.slice(0,3).map(p=>p.scroll),target,'R6 OK');
  } finally {
    await ctx.close();
    fs.writeFileSync(path.join(out,lang+'.json'),JSON.stringify(report,null,2));
  }
}

// 独立测试页，不向站点插入 iframe。探针只写自有随机键，不写游戏存档。
async function verifyIsolation(browser) {
  for(const kind of ['same','cross','denied']) {
    const context = await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:880,height:760}});
    const page = await context.newPage();
    page.setDefaultTimeout(7500);
    const report={kind,digest,version:browser.version(),requests:[],errors:[],frames:{},messages:[]};
    const parent=(kind==='cross'?site:host)+'/isolation/';
    const base=host+'/'+slug+'?lang=';
    const probe=host+'/probe/';
    const probeKey='probe-'+require('node:crypto').randomUUID();
    page.on('pageerror',e=>report.errors.push(e.message));
    page.on('console',m=>{if(['error','warning'].includes(m.type()))report.messages.push(m.text())});
    await context.route('**/*',route=>{
      const url=route.request().url();
      report.requests.push(url);
      if(url===raw)return route.fulfill({body:r6,contentType:'text/plain'});
      if(url===parent||url===probe) return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;display:flex"></body>'});
      if(['en','zh','ja'].some(code=>url===base+code)) return route.fulfill({body:boot,contentType:'text/html; charset=utf-8'});
      return route.abort('blockedbyclient');
    });
    await context.addInitScript(deny=>{
      if(!location.pathname.startsWith('/games/seed-voyage/'))return;
      window.storageReads=[];
      if(deny||self!==top)for(const area of ['localStorage','sessionStorage']) {
        const d=Object.getOwnPropertyDescriptor(window,area);
        Object.defineProperty(window,area,{...d,get(){
          window.storageReads.push(area);
          if(deny)throw new DOMException('Storage denied','SecurityError');
          return d.get.call(this);
        }});
      }
      addEventListener('pointerdown',()=>performance.mark('input-start'),{capture:true,once:true});
    },kind==='denied');
    const shot=name=>page.screenshot({path:path.join(out,kind+'-'+name+'.png')});
    const inspect=async(frame,name)=>{
      await frame.locator('canvas').first().waitFor({state:'attached'});
      const row=await frame.evaluate(()=>{
        const c=document.querySelector('canvas');
        const pixel=c.width&&c.height ? [...c.getContext('2d').getImageData(c.width/2,c.height/2,1,1).data] : null;
        return {
          inner:[innerWidth,innerHeight],css:[c.clientWidth,c.clientHeight],bitmap:[c.width,c.height],pixel,
          paused,active:state.active,actions:B().actions,log:state.log,seed:state.seed,
          lang:state.lang,storage:window.storageReads,notice:document.querySelector('#ephemeral').innerText,
          status:document.querySelector('#status').innerText
        };
      });
      report.frames[name]=row;
      return row;
    };
    const act=async(frame,id)=>{
      await frame.locator('#'+id).click();
      await frame.waitForFunction(()=>!state.active&&B().actions.length>0);
    };
    const attach=async(name,url,hidden=false)=>{
      await page.evaluate(({name,url,hidden})=>{
        const el=document.createElement('iframe');
        el.name=el.id=name;
        el.style.cssText='width:320px;height:640px;border:0;flex:none';
        el.hidden=hidden;
        el.src=url;
        document.body.append(el);
      },{name,url,hidden});
      await page.frameLocator('#'+name).locator('body').waitFor({state:'attached'});
      const frame=page.frame({name});
      await frame.waitForURL(url);
      return frame;
    };
    try {
      await page.goto(base+'en');
      await act(page,'round');
      const initial=await inspect(page,'initial');
      assert.deepEqual(initial.actions,[1]);
      if(kind==='denied'){
        assert.equal(await page.locator('#warning').innerText(),translations.en['game.storage']);
        assert(initial.storage.includes('localStorage'));
        await shot('playable');
        await page.locator('#undo').click();
        assert.deepEqual((await inspect(page,'undone')).actions,[]);
        await page.reload();
        assert.deepEqual((await inspect(page,'reload')).actions,[]);
      } else {
        const before=await page.evaluate(([key,p])=>{
          localStorage.setItem(p,'top');
          return localStorage.getItem(key);
        },[key,probeKey]);
        await page.goto(parent);
        const sibling=await attach('probe',probe,true);
        report.probe=await sibling.evaluate(([key,p])=>{
          const value=localStorage.getItem(p);
          localStorage.setItem(p,'probe');
          return {value,initial:localStorage.getItem(key)};
        },[key,probeKey]);
        assert.equal(report.probe.value,'top');
        assert.equal(report.probe.initial,before);
        const a=await attach('a',base+'zh',true);
        const b=await attach('b',base+'ja');
        const initialHidden = await inspect(a,'hidden');
        assert.deepEqual(initialHidden.actions,[]);
        assert.deepEqual(initialHidden.css,[0,0]);
        assert.deepEqual((await inspect(b,'b-start')).actions,[]);
        const show=async()=>{
          await page.locator('#a').evaluate(el=>el.hidden=false);
          await a.waitForFunction(()=>canvas.width>0&&canvas.height>0);
        };
        await show();
        const visible=await inspect(a,'visible');
        assert.deepEqual(visible.inner,[320,640]);
        assert.equal(visible.pixel[3],255);
        await shot('visible');
        await a.locator('#tuft').click();
        const start=await a.evaluate(()=>performance.timeOrigin+performance.getEntriesByName('input-start')[0].startTime);
        const hiddenAt=await page.evaluate(start=>new Promise(resolve=>{
          setTimeout(()=>{
            document.getElementById('a').hidden=true;
            resolve(performance.timeOrigin+performance.now());
          },Math.max(0,217-(performance.timeOrigin+performance.now()-start)));
        }),start);
        report.hiddenAfterMs=hiddenAt-start;
        assert(Math.abs(report.hiddenAfterMs-217)<60);
        await a.waitForFunction(()=>canvas.width===0&&canvas.height===0);
        const pausedFrame=await inspect(a,'hidden-flight');
        assert.equal(pausedFrame.active.a,2);
        assert.deepEqual(pausedFrame.actions,[]);
        await act(b,'round');
        const bDone=await inspect(b,'b-landed');
        assert.deepEqual(bDone.actions,[1]);
        assert.deepEqual(bDone.inner,[320,640]);
        assert.equal(bDone.pixel[3],255);
        await shot('b-landed');
        await show();
        const restored=await inspect(a,'restored');
        assert.deepEqual(restored.css,visible.css);
        assert.deepEqual(restored.bitmap,visible.bitmap);
        assert.deepEqual(restored.inner,[320,640]);
        assert.equal(restored.pixel[3],255);
        if(restored.paused)await a.locator('#resume').click();
        await a.waitForFunction(()=>!state.active);
        await page.waitForTimeout(350);
        const settled=await inspect(a,'settled');
        const independent=await inspect(b,'b-after');
        assert.deepEqual(settled.actions,[2]);
        assert.equal(settled.log.length,1);
        assert.equal(settled.pixel[3],255);
        assert.deepEqual(independent.actions,[1]);
        assert.equal(independent.log.length,1);
        assert.equal(independent.seed,bDone.seed);
        assert.equal(settled.seed,visible.seed);
        assert.equal(settled.notice,translations.zh['phrase.note']);
        assert.equal(independent.notice,translations.ja['phrase.note']);
        await shot('settled');
        await a.goto(base+'zh');
        assert.deepEqual((await inspect(a,'fresh')).actions,[]);
        for(const [name,row] of Object.entries(report.frames))if(name!=='initial')assert.deepEqual(row.storage,[]);
        report.probe.after=await sibling.evaluate(k=>localStorage.getItem(k),key);
        assert.equal(report.probe.after,before);
        await page.goto(base+'en');
        assert.equal(await page.evaluate(p=>localStorage.getItem(p),probeKey),'probe');
        report.reverseProbe=true;
        assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),before);
        assert.deepEqual((await inspect(page,'top-restored')).actions,[1]);
      }
      assert.deepEqual(report.errors,[]);
      report.ok=true;
      console.log(kind,report.hiddenAfterMs||'', 'OK');
    } finally {
      await context.close();
      fs.writeFileSync(path.join(out,kind+'.json'),JSON.stringify(report,null,2));
    }
  }
}

async function verifyAliases(browser) {
  const context = await browser.newContext({offline:true,serviceWorkers:'block',viewport:{width:320,height:640}});
  const results=[];
  try {
    const page = await context.newPage();
    const base = host+'/'+slug+'?lang=';
    await context.route('**/*',r=>r.request().url()===raw?r.fulfill({body:r6,contentType:'text/plain'}):r.request().url().startsWith(base)
      ? r.fulfill({body:boot,contentType:'text/html; charset=utf-8'}) : r.abort());
    for(const [input,code] of Object.entries({'zh-Hans':'zh','pt-br':'pt-BR','zh-CN':'zh','pt_BR':'pt-BR','pt':'pt-BR'})) {
      await page.goto(base+input);
      await page.locator('#tuft').waitFor();
      const row = await page.evaluate(()=>({url:location.href,code:state.lang,back:document.querySelector('#home').href,title:document.title}));
      assert.equal(row.code,code);
      assert.equal(row.back,site+home(code)+slug);
      assert.equal(row.title,game.localized[code].title);
      results.push(row);
    }
    fs.writeFileSync(path.join(out,'aliases.json'),JSON.stringify(results,null,2));
  } finally { await context.close(); }
}

function verifySitemap() {
  const xml = fs.readdirSync(dist).filter(f=>/^sitemap-\d+\.xml$/.test(f))
    .map(f=>fs.readFileSync(path.join(dist,f),'utf8')).join('');
  const entries = xml.split('<url>').filter(e=>e.split('</loc>')[0].includes('/'+slug));
  assert.equal(entries.length,12);
  const summary = [];
  for(const code of languages) {
    const canonical = site+home(code)+slug;
    const match = entries.find(e=>e.includes('<loc>'+canonical+'</loc>')).split('</url>')[0];
    for(const alt of languages) {
      assert(match.includes('hreflang="'+alt+'" href="'+site+home(alt)+slug+'"'),alt);
    }
    assert(xml.includes('<loc>'+site+home(code)+'science-games/</loc>'));
    if(code!=='pt-BR') {
      const manual = fs.readFileSync(path.join(dist,home(code),'sitemap.xml'),'utf8');
      const entry = manual.split('<loc>'+canonical+'</loc>')[1].split('</url>')[0];
      assert(entry.includes('hreflang="pt-BR" href="'+site+'/pt-br/'+slug+'"'));
    }
    summary.push(canonical);
  }
  fs.writeFileSync(path.join(out,'sitemaps.json'),JSON.stringify(summary,null,2));
  console.log(summary.length,'indexed detail pages with 12 alternates');
}

async function main() {
  const browser = await chromium.launch({channel:chrome?'chrome':undefined,args:['--disable-background-networking','--dns-prefetch-disable']});
  try {
    console.log(browser.version());
    if(!process.argv.includes('--nav'))await verifyIsolation(browser);
    await verifyAliases(browser);
    if (process.argv.includes('--isolation')) return;
    verifySitemap();
    for (const lang of languages) await verify(browser,lang);
  } finally { await browser.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
