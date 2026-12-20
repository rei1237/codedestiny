import assert from 'node:assert/strict';

export async function verifyMoonlitLotus(origin,context,{privateAccounts=true}={}){
 const page=await context.newPage();
 page.setDefaultTimeout(18000);
 const errors=[],missing=[],sounds=new Set();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{
  const url=new URL(r.url());
  if((url.pathname.startsWith('/__lotus-art/')||url.pathname.startsWith('/images/story-comics/moonlit/'))&&r.status()>=400)missing.push(r.url());
  if(url.pathname==='/__room-art/sound.wav'&&r.ok())sounds.add(url.searchParams.get('lotus'));
 });
 const button=name=>page.getByRole('button',{name,exact:true});
 const closePanel=async()=>{if(await button('활동 패널 닫기').isVisible())await button('활동 패널 닫기').click();};
 const extra=async name=>{
  if(!await page.locator('#moonlit-more').isVisible())await button('더보기').click();
  await page.locator('#moonlit-more').getByRole('button',{name,exact:true}).click();
 };
 const feature=async id=>{
  await closePanel();
  await page.locator('[data-moonlit-feature="'+id+'"]').click();
  await page.locator('section[data-activity="'+id+'"]').waitFor();
 };
 const empty=()=>page.getByText(/^아직 기록이 없어요\./).waitFor();
 const ritual=step=>page.locator('main[data-step="'+step+'"]');
 const seeStep=async step=>{
  const main=ritual(step);
  await main.waitFor();
  await main.locator('picture[data-step="'+step+'"] img').evaluate(img=>img.decode());
 };
 const enter=async(first=false)=>{
  await page.goto(origin);await page.locator('.world-entry-ggulggul').click();
  await page.getByRole('searchbox').fill('달빛 연화당');await page.locator('.directory-list button').filter({hasText:'달빛 연화당'}).click();
  await page.locator('main[data-scene-name="courtyard"]').waitFor();
  if(first)await button('건너뛰기').click();
  await page.locator('[data-moonlit-feature="prayer"]').waitFor();
 };
 const browse=async()=>{await button('연화당 둘러보기').first().click();await page.locator('[data-scene]').waitFor();};
 const pray=async text=>{
  await feature('prayer');await button('재물운').click();
  await page.locator('#moonlit-wish').fill(text);await button('연등 띄우기').click();
  await page.getByRole('heading',{name:'소원 연등을 띄웠어요'}).waitFor();
  await button('나의 기록 보기').click();
  await page.getByText(text,{exact:true}).waitFor();
 };
 const signIn=async()=>{
  await page.goto(origin);
  await button('설정·고객지원').click();
  const login=button('토스 로그인'),logout=button('로그아웃');
  await login.or(logout).waitFor();
  if(await login.isVisible()){await login.click();await button('토스로 로그인하기').click();}
  await logout.waitFor();
 };
 const switchAccount=async (id,first=false)=>{await Promise.all([page.waitForEvent('load'),page.getByLabel('모의 계정',{exact:true}).selectOption(id)]);await signIn();await enter(first);await feature('records');};
 try{
  await enter(true);
  await feature('meditation');
  await button('명상 시작').click();
  await button('일시정지').click();
  const guide=page.locator('[data-guide-status="paused"] progress');
  const elapsed=await guide.getAttribute('value');
  const music=page.locator('summary').filter({hasText:'명상 음악 고르기'});
  await music.click();await button('다음 곡').click();await music.click();
  assert.equal(await guide.getAttribute('value'),elapsed);
  await button('이어서 하기').click();await button('여기까지').click();
  await button('명상 마치기').click();
  await feature('beads');await button('한 알 넘기기').click();
  await page.locator('output').getByText('1',{exact:true}).waitFor();
  await extra('이용 방법');await page.getByRole('link',{name:'호흡부터 시작하는 참배'}).click();
  await seeStep('enter');await button('빠르게 진행').click();await button('참배 시작하기').click();
  await seeStep('breathe');await button('건너뛰기').click();
  await seeStep('incense');
  await ritual('incense').locator('img[alt][src$="/prop-incense-burner.webp"]:not([alt=""])').evaluate(img=>img.decode());
  await button('한 번 눌러 밝히기').click();
  await seeStep('bow');
  await button('절하기 (1/3)').click();await button('절하기 (2/3)').waitFor();
  await button('건너뛰기').click();
  await seeStep('wish');
  for(const name of ['dim','lit'])await ritual('wish').locator('img[src$="/prop-lantern-'+name+'.webp"]').evaluate(img=>img.decode());
  await page.locator('#ritual-wish').fill('달빛을 보며 잠시 쉬기');await ritual('wish').getByRole('button',{name:/연등.*(보내|띄우)/}).click();
  await seeStep('dedication');await browse();
  for(const scene of ['courtyard','hall','pond']){
   await page.getByLabel('장소 선택').selectOption(scene);
   for(const [action,view] of [[null,'front'],['왼편에서 보기','left'],['왼편에서 보기','left-wide'],['정면','front'],['오른편에서 보기','right'],['오른편에서 보기','right-wide'],['정면','front']]){
    if(action)await button(action).click();
    const img=page.locator('[data-scene="'+scene+'"][data-view="'+view+'"] picture img').first();
    await img.waitFor();await img.evaluate(node=>node.decode());
   }
  }
  await extra('캐릭터 꾸미기');const choices=page.locator('[data-companion-choice]');await choices.first().waitFor();assert.equal(await choices.count(),15);
  for(const choice of await choices.all()){await choice.click();assert.equal(await choice.getAttribute('aria-pressed'),'true');await choice.locator('img').evaluate(img=>img.decode());}
  await feature('bow');await page.locator('section[data-activity="bow"]').waitFor();
  await pray('게스트 연화당의 기도');
  await page.reload();await page.getByText('게스트 연화당의 기도',{exact:true}).waitFor();
  await extra('인증샷 꾸미기');
  const dialog=page.getByRole('dialog');await dialog.waitFor();await dialog.locator('canvas').waitFor();
  if(privateAccounts){await button('PNG로 저장하기').click();await page.waitForFunction(()=>Number(JSON.parse(sessionStorage.getItem('private-lotus-save'))?.width)>0);}
  await button('사진 꾸미기 닫기').click();await extra('이용 방법');await page.getByRole('link',{name:/연이가 쉬어가는 이야기/}).click();
  const cuts=page.locator('[data-reading-comic="moonlit"] figure img');await cuts.first().waitFor();assert.equal(await cuts.count(),4);
  for(const cut of await cuts.all()){await cut.scrollIntoViewIfNeeded();await cut.evaluate(img=>img.decode());}
  if(privateAccounts){
   await signIn();await enter();await feature('records');await empty();
   await pray('A 연화당 기도');await switchAccount('B',true);await empty();await pray('B 연화당 기도');
   await switchAccount('A');await page.getByText('A 연화당 기도',{exact:true}).waitFor();assert.equal(await page.getByText('B 연화당 기도',{exact:true}).count(),0);
   await page.goto(origin);await button('설정·고객지원').click();await button('연결 해제와 탈퇴').click();await button('토스 연결 해제').click();
   await page.getByText('토스 연결을 해제했어요.',{exact:true}).waitFor();await signIn();await enter();await feature('records');await empty();
   await switchAccount('B');await page.getByText('B 연화당 기도',{exact:true}).waitFor();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
  for(const effect of ['windchime','ignite','mokugyo','lantern','bell'])assert.ok(sounds.has(effect),'ritual sound '+effect);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('consultations')||'{}').orders?.length||0),0);
  console.log('Moonlit Lotus',privateAccounts?'private A/B unlink and local PNG':'offline guest','courtyard and beads, 6 ritual steps, 3 scenes × 5 views, 15 companions, lantern reopen, 4 story cuts, 0 orders');
 }catch(error){console.error('Moonlit',page.url(),errors,missing,(await page.locator('body').innerText()).slice(-1100));throw error;}
 finally{await page.close();}
}
