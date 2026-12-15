// Build the site first. Run "node scripts/test-originals.cjs [game|remote|live] [mobile]".
// Use local files at the two production origins unless explicitly testing a deployment.
const fs=require('node:fs'), assert=require('node:assert/strict'), crypto=require('node:crypto');
const {chromium}=require('playwright');
const site='https://www.edugamehq.com', host='https://games.edugamehq.com';
const arg=k=>process.argv.includes(k);
const gameOnly=arg('game'), mobile=arg('mobile'), live=arg('live'), remote=live||arg('remote');
const builds=[
 ['tideport-locks','r3','afe2796eb58b156be229b94ca7191a954773dfc2db691e5dc8f93669e971d979'],
 ['mirror-harbor','r4','a79984c198f89ec09a516365e6595bcb37b6df93a5849d0638b48eb8118761f1'],
 ['cloud-jam','r5','ae6dedf92d301db3e894f817e3d7b8074c2f82338aabacee6e452bd1e59a2c56']
];
const languages=Object.keys(require('../src/data/tideport-ui.json'));
const home=lang=>lang==='en'?'/':'/'+lang.toLowerCase()+'/';
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const ctx=await b.newContext({viewport:mobile?{width:320,height:730}:{width:1280,height:940},
  locale:'en-US',isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
const p=await ctx.newPage(), errors=[], requests=[];
p.setDefaultTimeout(remote?22000:7500);
p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,170))});
p.on('request',r=>{if(r.url().startsWith(host+'/games/'))requests.push(r.url())});
await ctx.route('**/*',async r=>{
 const u=new URL(r.request().url());
 if(u.href==='https://embed.invalid/')return r.fulfill({contentType:'text/html',body:'<iframe width="100%" height="820" src="'+host+'/games/tideport-locks/?lang=ja"></iframe>'});
 if(![site,host].includes(u.origin)||u.pathname.startsWith('/cdn-cgi/')||u.pathname.startsWith('/collect'))return r.abort();
 if(u.origin===host?remote:live)return r.continue();
 let path=(u.origin===host?(process.env.GAME_REPO||'../EduGameHQ-Games'):(process.env.SITE_DIST||'dist'))+u.pathname;
 if(fs.statSync(path,{throwIfNoEntry:false})?.isDirectory())path+='/index.html';
 if(!fs.statSync(path,{throwIfNoEntry:false})?.isFile())return r.fulfill({status:404,body:'Not found'});
 return r.fulfill({path});
});
const action=async el=>mobile?el.tap():el.click();
const snap=async k=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+k+(mobile?'-mobile':'')+'.png',fullPage:true})};
const size=async f=>f.evaluate(()=>[innerWidth,document.documentElement.scrollWidth]);
const go=async url=>{
 const res=await p.goto(url,{waitUntil:'domcontentloaded',timeout:35000});assert.equal(res.status(),200,url)
};
for(const [i,[slug,rev,hash]] of builds.entries()){
 const path='games/'+slug+'/', url=host+'/'+path;
 const codes=arg('quick')?['en','ja','zh']:languages;
 for(const lang of codes){
  const target=i && !['en','ja','zh'].includes(lang)?'en':lang;
  if(i&&gameOnly&&lang!==target)continue;
  requests.length=0;
  const raw=p.waitForResponse(r=>r.url().split('?')[0]===url+rev+'.html',{timeout:remote?35000:12000});
  raw.catch(()=>{});
  if(gameOnly)await go(url+'?lang='+target);
  else{
    const detail=site+home(lang)+path;
    await go(detail);
    assert.equal(await p.getAttribute('html','lang'),lang);
    assert.equal(await p.getAttribute('link[rel=canonical]','href'),detail);
    assert.equal(await p.locator('link[hreflang]').count(),13);
    assert.equal(await p.locator('#player iframe[src]').count(),0);
    assert.equal(await p.locator('.more .pick').count(),5);
    assert.equal(await p.locator('#embed textarea[readonly]').count(),1);
    assert.ok(await p.locator('#intro').isVisible());
    await p.locator('.cover img').evaluate(el=>el.decode());
    assert(!requests.some(s=>s.startsWith(url)));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),detail);
    if(lang==='zh')await snap(slug);
    await p.evaluate(()=>{window.signals=[];window.addEventListener('message',e=>{if(e.data?.source==='edugamehq-progress')signals.push(e.data.type)})});
    await action(p.locator('#play'));
  }
  const res=await raw;
  assert.equal(res.status(),200);
  // The CDN injects one Web Analytics tag before the closing body for browsers.
  // Do not normalize whitespace or any part of the game code.
  const body=await res.text();
  const payload=remote?body.replace(/<script type="module" src="https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/[a-z0-9]+" [^<>]*><\/script>\n?(?=<\/body>)/,''):body;
  const digest=crypto.createHash('sha256').update(payload).digest('hex');
  assert.equal(digest,hash);
  const child=x=>x.url().startsWith(url+rev+'.html') ||
    (x.url()==='about:srcdoc' && x.parentFrame()?.url().startsWith(url));
  const f=p.frames().find(child) || await p.waitForEvent('framenavigated',child);
  assert(f);
  await f.waitForFunction(lang=>document.documentElement.lang===lang&&document.getElementById('boot')?.hidden, target);
  const [w,sw]=await size(f);
  assert(sw<=w+1,slug+' '+lang+' width '+w+' vs '+sw);
  if(i===0) {
    await action(f.locator('#reset'));
    await action(f.locator('.jar').nth(1));
    await f.locator('#lineup .sailed').waitFor();
    await action(f.locator('.jar').first());
    await f.locator('#controls .go').waitFor();
    if(!gameOnly)await p.waitForFunction(()=>signals.includes('level_complete')&&signals.includes('level_start'));
  }else if(i===1){
    await action(f.locator('.mirror').first());
    await action(f.locator('#undo'));
  }else{
    await action(f.locator('#hint'));
    await action(f.locator('#help'));
    await f.locator('dialog[open]').waitFor();
    await action(f.locator('#close'));
  }
  if(!gameOnly&&lang==='ja'){
    const other=i?'zh':'ar';
    await p.selectOption('#site-language',other);
    await f.waitForFunction(l=>document.documentElement.lang===l,other);
    await action(p.locator('#show-info'));await action(p.locator('#play'));
    assert.equal(requests.filter(x=>x.includes(rev+'.html')).length,1);
    assert.equal(await f.locator('html').getAttribute('lang'),other);
  }
  assert.deepEqual(errors,[]);
  console.log(slug,lang,target,w,'ok');
 }
}
await go('https://embed.invalid/');
const embed=p.frameLocator('iframe').frameLocator('iframe');
await embed.locator('#home').waitFor({state:'attached'});
assert.equal(await embed.locator('#home').getAttribute('href'),site+'/ja/games/tideport-locks/');
await p.evaluate(origin=>document.querySelector('iframe').contentWindow.postMessage({type:'edugamehq-locale',lang:'ar'},origin),host);
assert.equal(await embed.locator('html').getAttribute('lang'),'ja');
if(!gameOnly)for(const lang of ['en','ja','zh']){
 await go(site+home(lang));
 for(const [slug] of builds)assert(await p.locator('a[href*="/games/'+slug+'"]').count(),lang+slug);
}
assert.deepEqual(errors,[]);
console.log('PASS',process.argv.slice(2).join(' '));
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
