import {chromium} from 'playwright-core'
import {SignJWT} from 'jose'
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'

const origin='http://127.0.0.1:5281'
const root='.wrangler/pulse-lifecycle/v3/d1/miniflare-D1DatabaseObject/'
const db=new DatabaseSync(root+readdirSync(root).find(n=>/^[\da-f]{64}\.sqlite$/.test(n)),{readOnly:true})
const evidence='docs/ui-review/phase-1-step-5c/'
mkdirSync(evidence,{recursive:true})
const key=readFileSync('.dev.vars','utf8').match(/PULSE_FIXTURE_KEY="([a-f0-9]{64})"/)[1]
const browser=await chromium.launch({channel:'msedge'})
const errors=[]
async function login(role){
 const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light'})
 page.setDefaultTimeout(7000)
 const value=await new SignJWT({email:role+'@example.invalid'}).setIssuer('pulse-local-fixture').setAudience('loopback').setProtectedHeader({alg:'HS256'}).setExpirationTime('10m').sign(new TextEncoder().encode(key))
 await page.context().addCookies([{url:origin,name:'pulse_fixture',value,sameSite:'Strict',httpOnly:true}])
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&!(r.status()===400&&r.request().method()==='POST'&&/employees$|operations\/assign$/.test(r.url())))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('400'))errors.push(m.text())})
 await page.goto(origin+'/login')
 await page.waitForURL('**/dashboard')
 return page
}
const shot=async(page,name)=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:evidence+name+'.png',animations:'disabled'})}
async function visual(page,role){
 for(const theme of ['light','dark']){
  await page.getByLabel('Color theme').selectOption(theme)
  for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[768,960],[390,844],[360,800]]){
   await page.setViewportSize({width,height})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' '+width)
   if(width===1440)await shot(page,role==='admin'?(theme==='light'?'01-admin-dashboard-light':'02-admin-dashboard-dark'):(theme==='light'?'10-employee-dashboard':'employee-dark'))
   if(width===390&&theme==='light'&&role==='admin')await shot(page,'11-mobile-dashboard')
   if(width>=1024&&role==='admin'){
    const heights=await page.locator('.summary-grid>section').evaluateAll(rows=>rows.map(r=>r.clientHeight))
    assert.equal(heights[0],heights[1])
   }
  }
 }
 await page.setViewportSize({width:1440,height:900})
 await page.getByLabel('Color theme').selectOption('light')
}
try{
 const p=await login('admin')
 const nav=name=>p.getByRole('navigation').getByRole('link',{name,exact:true}).click()
 const button=(name,root=p)=>root.getByRole('button',{name,exact:true})
 const dialog=p.getByRole('dialog')
 const totals=async()=>{await p.locator('.work-row.total strong').waitFor();return (await p.locator('.work-row strong').allTextContents()).map(Number)}
 const initial=await totals()
 assert(db.prepare("SELECT 1 FROM pulse_demo_seed").get())
 assert.equal(await p.locator('.profile-link').innerText(),'Priya Shah')
 const current=()=>db.prepare('SELECT * FROM workforce_directory WHERE active').all()
 assert.deepEqual(initial,[current().length,...['allocated','unallocated','internal','management'].map(k=>current().filter(r=>r.allocation===k).length)])
 assert.equal(await p.getByText(/Available PTO|Recorded this week|Paid Leave Balance/).count(),0)
 await visual(p,'admin')
 for(const selector of ['.work-row','.distribution a','.workforce table a','.watch a']){
  await totals()
  const links=p.locator(selector)
  const count=await links.count()
  assert(count>0)
  for(let i=0;i<count;i++){
   await totals()
   const link=links.nth(i)
   const expected=Number(await (selector.includes('table')?link.locator('xpath=ancestor::tr').locator('strong'):link.locator('strong,b')).textContent())
   if(selector==='.distribution a'){
    const name=await link.locator('span').first().innerText()
    assert.equal(expected,current().filter(r=>r.discipline===name).length)
   }
   await link.click()
   const table=p.url().includes('onboarding')?'#progress':'#directory table'
   await p.locator(table).waitFor()
   assert.equal(await p.locator(table+' tbody tr').count(),expected,selector+' row '+i)
   await nav('Dashboard')
  }
 }
 await p.locator('button.watch, .watch button').click()
 const missing=db.prepare('SELECT count(*) n FROM monthly_missing_weeks').get().n
 assert.equal(await p.locator('.workforce section').filter({hasText:'Missing submissions'}).locator('tbody tr').count(),missing)
 await nav('Employees')
 await p.locator('#directory table').waitFor()
 await p.getByText('Filter employees',{exact:true}).click()
 await p.getByLabel('Employment status').selectOption('active')
 await button('Apply directory filters').click()
 await p.locator('#directory table').waitFor()
 await shot(p,'03-employee-directory')
 const number='VN-'+Date.now().toString().slice(-6)
 const email='diya.'+number.toLowerCase()+'@example.invalid'
 async function fill(){
  await button('Add Employee').click()
  for(const [name,value] of Object.entries({first:'Diya',last:'Kulkarni',number,email,phone:'555-0112',designation:'QA Engineer',specialty:'QA Automation',joined:'2026-12-01'}))await dialog.locator('[name="'+name+'"]').fill(value)
  for(const [name,label] of Object.entries({departmentId:'Software Engineering',locationId:'Pune',managerId:'Karan Mehta · VN-104'}))await dialog.locator('select[name="'+name+'"]').selectOption({label})
 }
 await button('Add Employee').click()
 await button('Create employee').click()
 await dialog.getByText('First name is required.').waitFor()
 await button('Cancel',dialog).click()
 await fill()
 await shot(p,'04-create-employee')
 await button('Create employee').click()
 await p.getByText('Employee created. Invitation pending.').waitFor()
 const row=p.getByRole('row').filter({hasText:number})
 await row.waitFor()
 await shot(p,'05-employee-created')
 const read=()=>db.prepare('SELECT e.*,l.manager_id,c.phone FROM employees e JOIN reporting_lines l ON l.employee_id=e.id JOIN employee_contacts c ON c.employee_id=e.id WHERE e.number=?').get(number)
 const person=read()
 assert.deepEqual([person.departmentId,person.locationId,person.manager_id,person.email],[1,1,4,email])
 async function find(){
  await p.getByLabel('Search employees').fill(number)
  await row.waitFor()
 }
 await p.reload()
 await find()
 await button('View',row).click()
 await dialog.getByText('1 Dec 2026',{exact:true}).waitFor()
 await shot(p,'06-employee-profile')
 await button('Close',dialog).click()
 await button('Edit Diya Kulkarni',row).click()
 await dialog.getByLabel('Designation').fill('Quality Lead')
 await dialog.getByLabel('Office location').selectOption({label:'Mumbai'})
 await dialog.getByLabel('Contact phone').fill('555-0134')
 await shot(p,'07-edit-employee')
 await button('Save Changes').click()
 await p.getByText('Employee updated').waitFor()
 await p.reload()
 await find()
 await row.getByText('Quality Lead').waitFor()
 assert.deepEqual([read().designation,read().locationId,read().phone],['Quality Lead',3,'555-0134'])
 await fill()
 await button('Create employee').click()
 await dialog.getByText('Employee number already exists.').waitFor()
 await shot(p,'12-validation-errors')
 await dialog.getByLabel('Employee number').fill(number+'A')
 await button('Create employee').click()
 await dialog.getByText('Corporate email already exists.').waitFor()
 await button('Cancel',dialog).click()
 await nav('Allocations')
 async function assign(project,date,status){
  await p.getByLabel('Assign employee').selectOption({label:'Diya Kulkarni · '+number})
  await p.getByLabel('Destination project').selectOption({label:project})
  await p.getByLabel('Internal reporting manager').selectOption({label:'Karan Mehta'})
  await p.getByLabel('Effective start').fill(date)
  const response=p.waitForResponse(r=>r.url().endsWith('/operations/assign'))
  await button('Assign project').click()
  assert.equal((await response).status(),status)
 }
 async function relieve(end){
  await p.getByLabel('Search assignment history').fill(number)
  const article=p.locator('article').filter({hasText:number}).filter({hasText:'Open'})
  await article.getByLabel('Relief date').fill(end)
  const response=p.waitForResponse(r=>r.url().endsWith('/operations/relieve'))
  await button('Relieve assignment',article).click()
  assert.equal((await response).status(),200)
  await article.waitFor({state:'hidden'})
 }
 await assign('Sahyadri Logistics / Route Planner','2026-12-01',201)
 await p.getByLabel('Search assignment history').fill(number)
 await p.locator('article').filter({hasText:number}).waitFor()
 await shot(p,'08-project-allocation')
 await assign('Nila Retail / Store Insights','2026-12-04',400)
 await nav('Dashboard')
 const assigned=await totals()
 assert.equal(assigned[1],initial[1]+1)
 assert.equal(assigned[0],initial[0]+1)
 await nav('Allocations')
 await relieve('2026-12-05')
 await assign('Nila Retail / Store Insights','2026-12-06',201)
 await relieve('2026-12-10')
 await nav('Employees')
 await find()
 await button('Deactivate',row).click()
 await dialog.getByLabel('Reason').fill('End of fixed-term engagement')
 await button('Confirm deactivation').evaluate(el=>new Promise(resolve=>{if(!el.disabled)return resolve();const observer=new MutationObserver(()=>{if(!el.disabled){observer.disconnect();resolve()}});observer.observe(el,{attributes:true})}))
 await shot(p,'09-deactivate-confirmation')
 await button('Confirm deactivation').click()
 await p.getByText('Employee deactivated').waitFor()
 await p.reload()
 await find()
 await row.getByText('Inactive').waitFor()
 assert.equal(read().active,0)
 assert.deepEqual(db.prepare('SELECT projectId FROM assignments WHERE employeeId=? ORDER BY start').all(person.id).map(r=>r.projectId),[2,3])
 assert.equal(db.prepare("SELECT count(*) n FROM audit_events WHERE subject_id=? AND event IN ('employee.created','employee.deactivated') AND request_id IS NOT NULL").get(person.id).n,2)
 await nav('Dashboard')
 assert.deepEqual(await totals(),initial)
 const e=await login('employee')
 await e.getByText('Paid Leave Balance',{exact:false}).first().waitFor()
 await visual(e,'employee')
 await e.goto(origin+'/admin/employees')
 await e.waitForURL('**/employee/dashboard')
 assert.equal((await e.request.get(origin+'/api/v1/workforce/employees')).status(),403)
 assert.deepEqual(errors,[])
 console.log('PASS employee lifecycle, drill-down, database, history, access and visual checks',number,initial,missing)
}finally{db.close();await browser.close()}
