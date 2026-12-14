// Build first. GAME_REPO=/path/to/games-repo node scripts/test-original-embeds.cjs
// Offline only. Optional SITE_DIST, EMBED_OUT, EMBED_LANGS=en,ja, EMBED_WIDTHS=320,1280. Add --nested for a second publisher frame.
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');
const ui = require('../src/data/tideport-ui.json');
assert(process.env.GAME_REPO,'Set GAME_REPO to a local, verified games checkout');
const root = path.resolve(process.env.GAME_REPO);
const dist = path.resolve(process.env.SITE_DIST || 'dist');
const nested=process.argv.includes('--nested');
const out = path.resolve(process.env.EMBED_OUT || (nested?'.astro/embed-nested':'.astro/embed-direct'));
fs.mkdirSync(out,{recursive:true});
const site = 'https://www.edugamehq.com', host = 'https://games.edugamehq.com';
const configs = [
  ['tideport-locks',820], ['mirror-harbor',830], ['cloud-jam',830],
];
const locales = process.env.EMBED_LANGS?.split(',') || Object.keys(ui);
const widths = (process.env.EMBED_WIDTHS || '320,1280').split(',').map(Number);
const home = lang => lang==='en' ? '/' : '/'+lang.toLowerCase()+'/';
const digest = value => createHash('sha256').update(value).digest('hex');
const save = (name,data) => fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(data,null,2));
const snapshot = f => f.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>!k.startsWith('probe.'))));

// The first restore pads an empty medal / badge list with zeroes.
const progress = store => Object.entries(store).sort().map(([key,raw])=>{
  if(!raw.startsWith('{'))return [key,raw];
  const value=JSON.parse(raw);
  for(const k of ['medals','badges'])if(value[k]?.every(n=>n===0))value[k]=[];
  return [key,value];
});

async function play(f,slug,click,external) {
  if (slug==='tideport-locks') {
    await click(f.locator('#reset'));
    await click(f.locator('.jar').nth(1));
    await f.locator('#lineup .sailed').waitFor();
    if (external) {
      await click(f.locator('.jar').first());
      await f.locator('#controls .go').waitFor();
    }
  } else if (slug==='mirror-harbor') {
    await click(f.locator('.mirror').first());
    await f.locator('#undo:enabled').waitFor();
  } else if (slug==='cloud-jam') {
    const score = await f.locator('#score').textContent();
    await click(f.locator('#hint'));
    const points = await f.evaluate(()=>document.querySelector('#speak').textContent.split(' ↔ ').map(
      label=>Array.from(document.querySelectorAll('[role=gridcell]')).findIndex(el=>el.getAttribute('aria-label')===label)));
    assert.equal(points.length,2);
    const canvas = f.locator('#board');
    const {width,height} = await canvas.boundingBox();
    for (const i of points) {
      assert.ok(i>=0);
      await click(canvas,{position:{x:(i%7+.5)*width/7,y:(Math.floor(i/7)+.5)*height/7}});
    }
    await f.waitForFunction(old=>document.querySelector('#score').textContent!==old &&
      document.querySelector('#grid').getAttribute('aria-busy')==='false',score);
  }
}
async function state(f,slug) {
  if(slug==='tideport-locks') return f.locator('#lineup .sailed').count();
  if(slug==='mirror-harbor') return f.locator('#undo').isEnabled();
  return f.locator('#score').textContent();
}
async function check(browser,config,lang,width) {
  const [slug,height] = config, mobile=width===320;
  const effective = l => ['mirror-harbor','cloud-jam'].includes(slug)&&!['en','ja','zh'].includes(l)?'en':l;
  const code = effective(lang), prefix = 'games/'+slug+'/', detail = l=>site+home(l)+prefix;
  const url = host+'/'+prefix+'?lang=', expected = url+code;
  const parent='https://outer.invalid/';
  const publisher = (mobile!==nested)?'https://publisher.edugamehq.com/':'https://publisher.invalid/';
  assert(Object.hasOwn(ui,lang));
  const id = [slug,lang,width].join('-');
  const data = {id,slug,lang,code,width,publisher,nested,browser:browser.version(),requests:[],console:[],errors:[],issues:[]};
  const ctx = await browser.newContext({offline:true,serviceWorkers:'block',reducedMotion:'reduce',
    viewport:{width,height:mobile?640:940},isMobile:mobile,hasTouch:mobile});
  let phase='ui';
  ctx.on('console',msg=>data.console.push([phase,msg.type(),msg.text().slice(0,360)]));
  ctx.on('weberror',e=>data.errors.push(e.error().message));
  ctx.setDefaultTimeout(5300);
  await ctx.addInitScript(({host})=>{
    window.audit={messages:[],storage:[]};
    addEventListener('message',e=>window.audit.messages.push([e.origin,e.data?.source,e.data?.type,e.data?.lang,e.source===parent,e.source===top,e.isTrusted]));
    if(!location.href.startsWith(host+'/') && !location.href.startsWith('about:'))return;
    // Observe getter access as well as method calls. Always dispatch to native implementations.
    for(const key of ['localStorage','sessionStorage','indexedDB','caches']) {
      const desc=Object.getOwnPropertyDescriptor(window,key);
      if(desc?.configurable&&desc.get)Object.defineProperty(window,key,{...desc,get(){
        window.audit.storage.push(['access',key]);
        return desc.get.call(this);
      }});
    }
    for(const method of ['getItem','setItem','removeItem','clear','key']) {
      const fn=Storage.prototype[method];
      Storage.prototype[method]=function(...args) {
        const entry=[method,args[0]];
        window.audit.storage.push(entry);
        const result=fn.apply(this,args);
        if(method==='getItem')entry.push(result!==null);
        return result;
      };
    }
  },{host});
  await ctx.route('**/*',async r=>{
    const u=new URL(r.request().url());
    const record=[phase,u.href];
    data.requests.push(record);
    if(u.href===parent)return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe style="width:100%;height:100vh;border:none" src="'+publisher+'"></iframe>'});
    if(u.href===publisher) return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0">'+data.html+'</body>'});
    if(u.href===host+'/probe/') return r.fulfill({contentType:'text/html',body:'<!doctype html><title>storage probe</title>'});
    if(![site,host].includes(u.origin)||u.pathname.startsWith('/cdn-cgi/')||u.pathname.startsWith('/collect')) {
      record.push('blocked');return r.abort('blockedbyclient');
    }
    const base=u.origin===host?root:dist;
    let file=path.resolve(base,'.'+u.pathname);

    if(fs.statSync(file,{throwIfNoEntry:false})?.isDirectory()) file=path.join(file,'index.html');
    if(!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      record.push('missing');return r.fulfill({status:404,body:'Missing'});
    }
    const body=fs.readFileSync(file);
    record.push(digest(body));
    const type={'.html':'text/html','.js':'text/javascript','.css':'text/css'}[path.extname(file)];
    return type?r.fulfill({body,contentType:type+'; charset=utf-8'}):r.fulfill({path:file});
  });
  const p=await ctx.newPage();
  const click=(el,opts)=>mobile?el.tap(opts):el.click(opts);
  const shot=async name=>p.screenshot({path:path.join(out,id+'-'+name+'.png')});
  async function loaded() {
    // The permanent entry may choose a different child document for external play.
    const child=f=>(f.url()==='about:srcdoc'||f.url().startsWith(host+'/'+prefix)) && f.parentFrame()?.url()===expected;
    const f=p.frames().find(child) || await p.waitForEvent('framenavigated',child);
    await f.waitForFunction(c=>document.documentElement.lang===c&&document.getElementById('boot')?.hidden,code);
    return f;
  }
  const issue=(ok,label)=>{if(!ok)data.issues.push(label)};
  try {
    await ctx.grantPermissions(['clipboard-write','clipboard-read'],{origin:site});
    await p.goto(detail(lang));
    assert.equal(await p.locator('#embed[open]').count(),0);
    await p.locator('#embed summary').press('Enter');
    const field=p.locator('#embed-code');
    async function verify(l) {
      await p.waitForURL(u=>u.origin+u.pathname===detail(l));
      await field.waitFor();
      assert.equal(await p.getAttribute('html','lang'),l);
      assert.equal(await p.evaluate(()=>getComputedStyle(document.body).direction),['ar','he'].includes(l)?'rtl':'ltr');
      assert.equal(await p.locator('#embed summary').textContent(),ui[l].embed);
      assert.equal(await p.locator('#embed-hint').textContent(),ui[l].embedHint);
      assert.equal(await p.locator('#copy').textContent(),ui[l].copyLabel);
      const warning=await p.locator('[data-label=embedWarning]').textContent();
      assert.equal(warning,effective(l)===l?'':ui[l].englishFallback);
      assert.equal(await p.locator('.fallback').textContent(),warning);
      assert(await field.evaluate(f=>f.readOnly&&f.dir==='ltr'&&document.documentElement.scrollWidth<=innerWidth+1));
      const html=await field.inputValue();
      const title=await p.title();
      const escaped=title.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
      assert.equal(html,'<iframe src="'+url+effective(l)+'" title="'+escaped+'" width="100%" height="'+height+'" style="border:0" loading="lazy" referrerpolicy="no-referrer" allowfullscreen></iframe>');
      return html;
    }
    const initial=await verify(lang);
    for(const l of [lang==='ja'?'ar':'ja',lang]) {
      await p.selectOption('#site-language',l);
      await verify(l);
    }
    await p.locator('#copy').press('Enter');
    await p.waitForFunction(label=>document.querySelector('#copy-status').textContent===label,ui[lang].copied);
    data.html=await p.evaluate(()=>navigator.clipboard.readText());
    assert.equal(data.html,initial);
    await shot('copied');
    const session=await ctx.newCDPSession(p);
    const {targetInfo}=await session.send('Target.getTargetInfo');
    for(const allowWithoutSanitization of [true,false]) {
      await session.send('Browser.setPermission',{permission:{name:'clipboard-write',allowWithoutSanitization},
        origin:site,browserContextId:targetInfo.browserContextId,setting:'denied'});
    }
    await session.detach();
    await click(p.locator('#copy'));
    await p.waitForFunction(label=>document.querySelector('#copy-status').textContent===label,ui[lang].manual);
    data.manual=await field.evaluate(f=>document.activeElement===f&&f.selectionStart===0&&f.selectionEnd===f.value.length);
    assert(data.manual);
    assert.equal(data.requests.filter(([,u])=>u.startsWith(host+'/')).length,0);
    data.ui=true;
    phase='first';
    await click(p.locator('#play'));
    let f=await loaded();
    assert.equal(data.requests.filter(([,u])=>u===expected).length,1);
    {
      const outer=p.frames().find(fr=>fr.url()===expected);
      assert(outer && outer.parentFrame()===p.mainFrame());
      for(const other of [code==='ja'?'zh':'ja',lang]) {
        await p.selectOption('#site-language',other);
        await f.waitForFunction(c=>document.documentElement.lang===c,effective(other));
      }
      data.localeMessages=await outer.evaluate(()=>window.audit.messages.filter(a=>a[2]==='edugamehq-locale'));
      assert.deepEqual(data.localeMessages.slice(-2).map(([origin,,type,c,parent,top,trusted])=>[origin,c,parent,top,trusted]),
        [code==='ja'?'zh':'ja',code].map(c=>[site,c,true,true,true]));
    }
    await play(f,slug,click,false);
    data.first=await state(f,slug);
    data.before=await snapshot(f);
    await f.evaluate(()=>localStorage['probe.first']='first');
    data.firstAudit=await f.evaluate(()=>window.audit);
    assert(data.firstAudit.storage.some(a=>a[0]==='setItem'));
    data.siteMessages=await p.evaluate(()=>window.audit.messages);
    await p.goBack();
    data.back=p.url();
    await p.goto(detail(lang));
    await click(p.locator('#play'));
    f=await loaded();
    data.resumed=await state(f,slug);
    data.resumedStore=await snapshot(f);
    issue(Object.keys(data.before).length>0 && JSON.stringify(data.first)===JSON.stringify(data.resumed) &&
      JSON.stringify(progress(data.before))===JSON.stringify(progress(data.resumedStore)),'resume');
    phase='embed';
    await p.goto(nested?parent:publisher);
    f=await loaded();
    assert.equal(data.requests.filter(([ph,u])=>ph==='embed'&&u===expected).length,1);
    const outer=p.frames().find(fr=>fr.url()===expected);
    assert(outer);
    data.referrer=await outer.evaluate(()=>document.referrer);
    data.sizes=await f.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
    issue(!data.referrer,'referrer');
    issue(data.sizes[1]<=data.sizes[0]+1,'overflow');
    await play(f,slug,click,true);
    data.played=await state(f,slug);
    await shot('play');
    data.audits=await Promise.all(p.frames().map(fr=>fr.evaluate(()=>({href:location.href,...window.audit}))));
    data.shared=await outer.evaluate(()=>{
      localStorage['probe.reverse']='reverse';
      return localStorage['probe.first']==='first';
    });
    data.network=data.requests.filter(([ph,u])=>ph==='embed'&&u!==publisher&&u!==parent);
    data.messages=data.audits.flatMap(a=>a.messages);
    data.publisherMessages=data.audits.filter(a=>[publisher,parent].includes(a.href)).flatMap(a=>a.messages);
    issue(!data.publisherMessages.length,'publisher-message');
    data.sendWarnings=data.console.filter(([ph,t,m])=>ph==='embed'&&/postMessage|target origin/i.test(m));
    issue(!data.audits.some(a=>a.storage.length),'storage-call');
    issue(!data.messages.some(([,source,type])=>source==='edugamehq-progress'||['level_start','level_complete'].includes(type)),'message-delivered');
    issue(!data.sendWarnings.length,'message-attempt');
    issue(data.network.every(([,u,hash])=>(u.startsWith(host+'/'+prefix)||new URL(u).origin===host&&new URL(u).pathname==='/games/original-player.js')&&
      hash?.length===64&&!/mock|ads?[-./]|analytics/i.test(u)),'network');
    phase='return';
    const expectedBack=detail(code);
    const links=[];
    for(const frame of p.frames().filter(frame=>![publisher,parent].includes(frame.url()))) {
      for(const link of await frame.locator('a[href]').all()) {
        if(await link.isVisible())links.push(link);
      }
    }
    data.links=await Promise.all(links.map(link=>link.evaluate(a=>[a.href,a.textContent,a.target,a.rel])));
    const index=data.links.findIndex(([href])=>href===expectedBack);
    if(index>=0) {
      const [,label,target,rel]=data.links[index];
      if(target==='_blank'){
        const page=ctx.waitForEvent('page');
        await click(links[index]);
        const back=await page;
        await back.waitForLoadState();
        data.returned=await back.evaluate(()=>({url:location.href,isolated:opener===null,ref:document.referrer}));
        await back.close();
      }else{
        await click(links[index]);
        const dest=p.frames().find(fr=>fr.url()===expectedBack) ||
          await p.waitForEvent('framenavigated',fr=>fr.url()===expectedBack);
        data.returned={url:dest.url(),withinFrame:dest!==p.mainFrame()};
      }
      issue(/EduGameHQ/i.test(label)&&target==='_blank'&&/noopener/.test(rel)&&/noreferrer/.test(rel)&&
        data.returned.url===expectedBack&&data.returned.isolated&&!data.returned.ref,'brand');
    } else data.issues.push('brand');
    phase='verify';
    await p.goto(host+'/probe/');
    data.reverse=await p.evaluate(()=>localStorage['probe.reverse']==='reverse');
    data.after=await snapshot(p);
    data.changed=Object.keys({...data.resumedStore,...data.after}).filter(k=>data.resumedStore[k]!==data.after[k]);
    issue(data.shared===data.reverse && (nested||!mobile||data.shared),'probe');
    issue(!data.changed.length,'save-changed');
    issue(!data.errors.length,'exception');
  }catch(error){
    data.failure=phase+' '+error.stack;
    await shot('failure').catch(()=>{});
  }finally{
    save(id,data);
    console.log(id,data.failure?.slice(0,240)||'completed',data.issues.join(','),data.shared,data.changed);
    await ctx.close();
  }
  return data;
}
(async()=>{
  const browser=await chromium.launch();
  const results=[];
  try{
    for(const lang of locales) for(const config of configs) for(const width of widths) {
      if(process.env.EMBED_GAME&&!process.env.EMBED_GAME.split(',').includes(config[0]))continue;
      results.push(await check(browser,config,lang,width));
    }
  } finally {await browser.close()}
  save('results',results);
  assert(results.length);
  const errors=results.filter(r=>r.failure||r.issues.length);
  console.log(results.length,'cases,',errors.length,'with failures');
  if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
