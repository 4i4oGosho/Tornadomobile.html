// the open world: one day without missions, storms that come by themselves, money at once, trouble, travel
process.env.PAGE = 'test/dev.html';
const L = require('./lib.cjs'), ok = L.check('world');
(async () => {
  const b = await L.launch(), p = await L.open(b, { w: 844, h: 390, tag: 'world' }), D = s => p.evaluate(s => dev(s), s), is = (s, ms) => L.until(p, s => !!dev(s), s, ms), run = (n, s = 'false') => D(`(()=>{for(let i=0;i<${n}&&!(${s});i++)storm.step(1/30);return 1})()`);
  await p.locator('#go').tap(); ok('Play starts inside the house', await is("mode==='home'&&!fading")); ok('no missions on the screen', await p.locator('#jobs,#bhom').count() === 0);
  ok('the first hint is about looking around', /look around/.test(await p.locator('#tip').innerText()));
  const c0 = await D('save.clock'); await run(300); ok('the clock runs indoors, and the first storm waits', await D('save.clock') > c0 && !await D('wx.on'));
  await D('goOut()'); ok('the front door leads outside', await is("mode==='walk'&&!fading")); ok('the truck stands at the house', await D('homeDist(P)<40&&homeDist()<15'));
  await D('foot.yaw=Math.atan2(homeObj.x-foot.x,homeObj.z-foot.z)+Math.PI;0'); await D('Object.assign(foot,{x:P.x+Math.cos(P.h)*2.1,z:P.z-Math.sin(P.h)*2.1})'); ok('Get in is offered at the truck', await is("deed&&deed.label==='Get in'")); await p.keyboard.press('e'); ok('the player drives', await is("mode==='drive'"));
  await run(1500, 'wx.on'); ok('a storm comes by itself while driving', await D('wx.on')); ok('on the radar and in the text', await L.until(p, () => /Forming/.test(document.getElementById('ef').textContent)));
  await run(1300, 'tor.g>.95'); ok('it becomes a tornado', await D('tor.g>.9'));
  /* a photo is paid at once */
  await D('P.vx=P.vz=0;P.h=bearing(P);vfOn();0'); await is("mode==='vf'"); await D('vy=Math.atan2(tor.x-P.x,tor.z-P.z);vp=.12;0'); await p.waitForTimeout(250); const m0 = await D('save.money'); await D('shoot()'); ok('a photo is paid at once', await D('save.money') > m0, await D('save.money') + ' $'); await p.waitForTimeout(700);
  await D('bank()'); ok('photo and money are stored', await p.evaluate(() => JSON.parse(localStorage.storm1).money > 0 && JSON.parse(localStorage['storm1.album']).length === 1)); await D('vfOff()');
  await D('tut.stop();P.hp=100;tor.x+=2500;0'); await run(900, '!wx.on'); ok('the storm ends without a results page', await D("!wx.on&&!sheetOpen&&mode==='drive'")); ok('and the album still has the photo once', await D('album.length') === 1);
  await run(900, '!wx.on&&wx.gloom<=0&&tor.wall<.03'); ok('the sky clears', await D('wx.gloom===0&&rainNow<.05')); ok('the radar shows the time', await L.until(p, () => /Clear/.test(document.getElementById('ef').textContent) && /\d:\d\d/.test(document.getElementById('dist').textContent)));
  /* sights */
  const s0 = await D('(()=>{const o=loaded.find(o=>["house","barn","windmill","silo"].includes(o.k)&&!gone.has(o.id));P.x=o.x+30;P.z=o.z;world(P.x,P.z,true);P.h=-Math.PI/2;return o.k})()'); await D('vfOn();vp=.06;0'); await p.waitForTimeout(300); const m1 = await D('save.money'); await D('shoot()'); await p.waitForTimeout(700); const m2 = await D('save.money'); ok('a ' + s0 + ' sells too', m2 > m1, m2 - m1 + ' $'); await D('shoot()'); await p.waitForTimeout(700); ok('the same one again pays less', await D('save.money') - m2 < m2 - m1); await D('vfOff()');
  /* the vehicle breaks: no end, a mechanic */
  await D('P.hp=5;P.safe=0;hurt(50,"wind")'); ok('a dead truck puts you on your feet', await D("mode==='walk'&&P.dead")); ok('a mechanic can be called', await is("deed&&/Mechanic|Repair/.test(deed.label)")); await D('hunt.kits=0;callMechanic()'); ok('and the truck runs again', await is('P.hp>50&&!P.dead&&!fading', 25000));
  /* knocked out: at home, with a bill */
  await D('save.money=1000;foot.safe=0;harm(500,"lumber")'); ok('knocked out means waking up at home', await is("mode==='home'&&sheetName==='dream'&&!fading")); ok('with a bill, but not everything', await D('save.money<1000&&save.money>=700'), await D('save.money')); await p.locator('#sheet .cta').tap(); ok('and the day goes on', await is("mode==='home'&&!sheetOpen&&!paused"));
  /* sleep, wait, travel */
  const day = await D('save.day'); await D("Math.random=()=>.5;save.clock=20.7;sleepNow('bed')"); ok('sleeping brings the next morning', await is("sheetName==='dream'&&!fading") && await D('save.day') === day + 1 && await D('save.clock') < 8); await p.locator('#sheet .cta').tap(); await is('!sheetOpen');
  await p.locator('#pause').tap(); ok('the pause menu knows the next storm', /next storm is due/.test(await p.locator('#sheet').innerText())); await p.locator('#sheet [data-a=waits]').tap(); await is('!fading&&!sheetOpen'); await run(400, 'wx.on'); ok('waiting brings the storm', await D('wx.on')); ok('it also comes while you are inside', await D("mode==='home'"));
  await run(2000, 'tor.g>.9'); await D('tor.x=homeObj.x+90;tor.z=homeObj.z;tor.vx=-6;tor.vz=0;0'); await run(900); ok('the own house stands, whatever passes', await D("!gone.has('home')&&mode==='home'"));
  await D("goOut()"); await is("mode==='walk'&&!fading"); await D('if(wx.on)stormOver();save.rep=99999;travel("desert")'); ok('the desert is a drive away', await is("yardOf==='desert'&&!fading")); ok('without a house there you arrive at the road', await D("mode==='walk'&&!ownHere()&&nearCar(2.5)"));
  await D('save.money=99999;0'); await D('(()=>{const D=DOORS[homeObj.k],[x,z]=placeAt(homeObj,D[0],D[1]+.5);Object.assign(foot,{x,z,y:height(x,z)});foot.yaw=homeObj.a+Math.PI;world(x,z,true)})()'); ok('the house there is for sale at its door', await is("deed&&/^Buy it/.test(deed.label)")); await p.keyboard.press('e'); ok('one press, and it is yours', await is("save.homes.includes('desert')")); ok('the door opens', await is("deed&&deed.label==='Go inside'")); await p.keyboard.press('e'); ok('and there is a room behind it', await is("mode==='home'&&!fading"));
  await p.locator('#pause').tap(); await p.locator('#sheet [data-a=menu]').tap(); ok('main menu', await is("mode==='menu'")); await p.locator('#go').tap(); ok('Continue returns to the same region', await is("mode==='home'&&yardOf==='desert'"));
  await p.reload(); await L.ready(p); await p.locator('#go').tap(); ok('also after a reload', await is("mode==='home'&&yardOf==='desert'&&save.money>1000"));
  ok('no errors in the console', p.errors.length === 0); await b.close(); ok.end();
})().catch(e => { console.log('FAIL  world:', e.message.slice(0, 700)); process.exit(1); });
