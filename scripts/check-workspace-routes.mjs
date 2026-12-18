import assert from 'node:assert/strict'
import {mkdir,readFile} from 'node:fs/promises'
import {chromium} from 'playwright-core'
import {SignJWT} from 'jose'

const origin=process.argv[2]
assert(!origin.endsWith(':5280'),'Use the regression server')
assert(/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))
const key=(await readFile('.dev.vars','utf8')).match(/^PULSE_FIXTURE_KEY="([a-f0-9]{64})"$/m)?.[1]
assert(key)
const evidence='docs/ui-review/phase-1-step-5b'
await mkdir(evidence,{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
const employee=['dashboard','profile','documents','allocation','leaves','timesheets','holidays','announcements','policies','settings']
const admin=['dashboard','employees','documents','onboarding','reporting-managers','customers','projects','allocations','leaves','timesheets','holidays','announcements','reports','policies','settings']
const issues=[]
let administrator
try{
 for(const user of ['admin','employee','alternate','leadership']){
  const ctx=await browser.newContext({baseURL:origin,viewport:{width:1280,height:850}})
  const jwt=await new SignJWT({email:user+'@example.invalid'}).setProtectedHeader({alg:'HS256'}).setIssuer('pulse-local-fixture').setAudience('loopback').setExpirationTime('10m').sign(new TextEncoder().encode(key))
  await ctx.addCookies([{name:'pulse_fixture',value:jwt,url:origin,httpOnly:true,sameSite:'Strict'}])
  const p=await ctx.newPage(),workspace=user==='admin'?'admin':'employee'
  const routes=user==='admin'?admin:user==='employee'?employee:[...employee,'team-approvals']
  p.on('pageerror',e=>issues.push(e.message))
  p.on('console',m=>{if(m.type()==='error')issues.push(p.url()+' '+m.text())})
  p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
  p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')issues.push(r.url())})
  await p.goto('/login')
  await p.waitForURL('**/'+workspace+'/dashboard')
  for(const slug of routes){
   const path='/'+workspace+'/'+slug
   await p.locator('nav a[href="'+path+'"]').first().click()
   await p.waitForURL('**'+path)
   await p.reload({waitUntil:'networkidle'})
   await p.locator('main h1').waitFor()
   assert.equal(await p.locator('nav a[aria-current="page"]').getAttribute('href'),path)
   assert.equal(await p.getByText('Planned module',{exact:true}).count(),0)
   assert.equal(await p.getByText(/^(Queue unavailable|Overview unavailable|Could not load onboarding|Documents unavailable|Timesheets unavailable|Leave unavailable)$/).count(),0,path)
   for(const scheme of ['light','dark']){
    await p.getByLabel('Color theme').selectOption(scheme)
    for(const width of [390,1280]){
     await p.setViewportSize({width,height:850})
     if(process.env.PULSE_VISUAL==='1'&&((scheme==='light'&&width===1280)||(scheme==='dark'&&width===390)))await p.screenshot({path:evidence+'/'+user+'-'+slug+'-'+scheme+'.png',animations:'disabled'})
     assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),user+' '+path+' '+width)
    }
   }
   await p.getByLabel('Color theme').selectOption('light')
   if(slug==='dashboard'&&(user==='admin'||user==='employee'))await p.screenshot({path:evidence+'/'+user+'-dashboard.png'})
   if(slug==='profile'&&user==='employee'){
    const phone=p.getByLabel('My contact phone')
    await phone.fill('555-0102')
    await p.getByRole('button',{name:'Save contact details'}).click()
    await p.getByText('Saved',{exact:true}).waitFor()
    await p.reload({waitUntil:'networkidle'})
    assert.equal(await phone.inputValue(),'555-0102')
    await p.getByText('DEMO-002',{exact:false}).first().waitFor()
    await p.screenshot({path:evidence+'/employee-profile.png'})
   }
   if(slug==='team-approvals'){
    await p.getByRole('heading',{name:'Leave approvals',exact:true}).waitFor()
    assert.equal(await p.getByRole('heading',{name:'Timesheet approvals',exact:true}).count(),Number(user==='alternate'))
   }
  }
  if(user==='admin')administrator=p
  if(user==='employee'){
   const title='Workflow review '+crypto.randomUUID().slice(0,8)
   await administrator.goto('/admin/onboarding')
   await administrator.getByLabel('Checklist employee').selectOption('2')
   await administrator.getByLabel('Checklist requirement',{exact:true}).fill(title)
   await administrator.getByRole('button',{name:'Assign requirement'}).click()
   await administrator.getByText('Saved',{exact:true}).waitFor()
   await p.goto('/employee/profile')
   await p.getByLabel('Search onboarding checklist').fill(title)
   await p.getByRole('button',{name:'Submit for checklist review'}).click()
   await p.getByText('Saved',{exact:true}).waitFor()
   await administrator.reload()
   await administrator.getByLabel('Search onboarding checklist').fill(title)
   await administrator.getByText(/Awaiting review/).first().waitFor()
   await administrator.getByRole('button',{name:'Confirm completion'}).click()
   await administrator.getByText('Saved',{exact:true}).waitFor()
   await p.reload()
   await p.getByLabel('Search onboarding checklist').fill(title)
   await p.locator('article').filter({hasText:title}).getByText(/^Complete /).waitFor()
   await p.goto('/employee/leaves')
   await p.getByLabel('Leave year').fill('2027')
   await p.getByRole('button',{name:'Apply for Leave'}).click()
   await p.getByLabel('Leave start').fill('2027-02-01')
   await p.getByLabel('Leave end').fill('2027-02-02')
   await p.locator('output').filter({hasText:/working days/}).waitFor()
   await p.keyboard.press('Escape')
  }
  await p.setViewportSize({width:390,height:800})
  const menu=p.getByRole('button',{name:'Open navigation'})
  await menu.click()
  await p.getByRole('dialog').waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog').waitFor({state:'hidden'})
  assert(await menu.evaluate(el=>el===document.activeElement))
  if(user==='employee'){await p.goto('/admin/employees');await p.waitForURL('**/employee/dashboard');await p.goto('/employee/team-approvals');await p.waitForURL('**/employee/dashboard')}
  assert.deepEqual(issues,[]);console.log(user+': '+routes.length+' authenticated routes passed')
  if(user!=='admin')await ctx.close()
 }
 assert.deepEqual(issues,[])
}finally{await browser.close()}
