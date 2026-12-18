import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright-core'
import {SignJWT} from 'jose'
import {readFileSync,readdirSync,mkdirSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'

const origin='http://127.0.0.1:5281'
const root='.wrangler/pulse-lifecycle/v3/d1/miniflare-D1DatabaseObject/'
const db=new DatabaseSync(root+readdirSync(root).find(n=>/^[\da-f]{64}\.sqlite$/.test(n)),{readOnly:true})
const extended=process.env.PULSE_5E==='1'
const evidence=extended?'docs/ui-review/phase-1-step-5e/':'.wrangler/check-5d/'
mkdirSync(evidence,{recursive:true})
const key=readFileSync('.dev.vars','utf8').match(/PULSE_FIXTURE_KEY="([a-f0-9]{64})"/)[1]
const browser=await chromium.launch({channel:'msedge'})
const errors=[]
async function login(role){
 const page=await browser.newPage({viewport:{width:1440,height:900},colorScheme:'light'})
 page.setDefaultTimeout(10000)
 const value=await new SignJWT({email:role+'@example.invalid'}).setIssuer('pulse-local-fixture').setAudience('loopback').setProtectedHeader({alg:'HS256'}).setExpirationTime('10m').sign(new TextEncoder().encode(key))
 await page.context().addCookies([{url:origin,name:'pulse_fixture',value,sameSite:'Strict',httpOnly:true}])
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400&&!(r.status()===400&&r.request().method()==='POST'&&/\/leave$|\/upload\/1$/.test(r.url())))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('400'))errors.push(m.text())})
 await page.goto(origin+'/login')
 await page.waitForURL('**/dashboard')
 return page
}
const shot=async(page,name)=>{await page.getByText('Loading records',{exact:true}).first().waitFor({state:'hidden'});await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:evidence+name+'.png',animations:'disabled'})}
import {execFileSync} from 'node:child_process'
const number=process.argv[2]??'D5'+Date.now().toString().slice(-8)
assert.match(number,/^D5\d{8}$/)
const email='diya.'+number.toLowerCase()
const one=(sql,...args)=>db.prepare(sql).get(...args)
assert(one('SELECT 1 FROM pulse_demo_seed'))
const employee=()=>one('SELECT * FROM employees WHERE number=?',number)
const file=command=>execFileSync(process.execPath,['scripts/demo-document.mjs','qa',number,command],{encoding:'utf8'}).trim()
const nav=(p,name)=>p.getByRole('navigation').getByRole('link',{name,exact:true}).click()
const button=(p,name)=>p.getByRole('button',{name,exact:true})
const click=(p,name)=>button(p,name).click()
const field=(p,name)=>p.getByLabel(name,{exact:true})
const see=(p,t)=>p.getByText(t,{exact:true}).first().waitFor()
const choose=(p,name,label)=>p.getByRole('combobox',{name,exact:true}).selectOption({label})
const fill=(p,name,text)=>field(p,name).fill(text)
const row=p=>p.getByRole('row').filter({hasText:number}).first()
const waitPost=async(p,name,part,code,root=p)=>{
 const [r]=await Promise.all([p.waitForResponse(r=>r.request().method()==='POST'&&r.url().endsWith(part)),click(root,name)])
 assert.equal(r.status(),code,name+' '+r.status())
}
console.log('QA',number)
let last
try{
 const a=last=await login('admin')
 if(extended&&process.argv[3]==='--verify'){
 const {verify}=await import('./verify-5e.mjs')
 await verify({a,employee,one,db,number,nav,fill,click,row,see,shot,origin,login,choose,field,waitPost})
 assert.deepEqual(errors,[])
 }else{
 const dlg=a.getByRole('dialog')
 const counts=()=>db.prepare("SELECT allocation,count(*) n FROM workforce_directory WHERE active AND number<>? GROUP BY allocation ORDER BY allocation").all(number)
 const before=counts()
 console.log(before)
 const baseline=one("SELECT count(*) n FROM employees WHERE active AND number<>?",number).n
 await a.locator('.work-row').first().waitFor()
 await a.locator('.watch button').click()
 await see(a,'Missing submissions this month')
 await shot(a,'01-admin-dashboard')
 await nav(a,'Employees')
 if(!employee()){
 await click(a,'Add Employee')
 for(const [key,value] of Object.entries({first:'Diya',last:'Kulkarni',number,email:email+'@example.invalid',phone:'555-0112',designation:'Software Engineer',specialty:'Software Development',joined:'2026-12-01'}))await dlg.locator('[name="'+key+'"]').fill(value)
 for(const [name,label] of Object.entries({departmentId:'Software Engineering',locationId:'Pune',managerId:'Karan Mehta · VN-104'}))await dlg.locator('select[name="'+name+'"]').selectOption({label})
 if(extended)await shot(a,'employee-creation')
 await click(a,'Create employee')
 await see(a,'Employee created. Invitation pending.')
 await row(a).waitFor()
 await shot(a,'04-employee-created')
 }
 const id=employee().id
 assert.equal(employee().joined_on,'2026-12-01')
 await fill(a,'Search employees',number)
 await click(row(a),'View')
 await see(dlg,'1 Dec 2026')
 await shot(a,'02-employee-profile-view')
 await a.emulateMedia({colorScheme:'dark'})
 await a.setViewportSize({width:768,height:960})
 await a.locator('html.dark').waitFor({state:'attached'})
 await shot(a,'profile-tablet-dark')
 await a.setViewportSize({width:390,height:844})
 await click(dlg,'Edit Employee')
 await field(dlg,'Contact phone').focus()
 await a.keyboard.press('Tab')
 const bounds=await dlg.boundingBox()
 assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=390)
 await shot(a,'profile-mobile-edit-dark')
 await click(dlg,'Cancel')
 await a.emulateMedia({colorScheme:'light'})
 await a.setViewportSize({width:1440,height:900})
 await click(row(a),'View')
 await see(dlg,'1 Dec 2026')
 for(const t of ['Employment','Allocations','Onboarding','Documents','Leave','Timesheets','Activity'])await click(dlg,t)
 await click(dlg,'Edit Employee')
 assert.equal(await field(dlg,'Joining date').inputValue(),'2026-12-01')
 await fill(dlg,'Designation','Software Engineer III')
 a.once('dialog',d=>d.dismiss())
 await click(dlg,'Cancel')
 await dlg.waitFor()
 await fill(dlg,'Designation','Software Engineer II')
 await fill(dlg,'Contact phone','555-0165')
 assert.equal(await dlg.locator('footer').evaluate(x=>getComputedStyle(x).position),'sticky')
 assert.equal(await button(dlg,'Cancel').evaluate(x=>getComputedStyle(x).color),'rgb(16, 64, 175)')
 await shot(a,'03-employee-profile-edit')
 await click(dlg,'Save Changes')
 await see(a,'Employee updated')
 await a.reload()
 await fill(a,'Search employees',number)
 await see(row(a),'Software Engineer II')
 assert.equal(employee().designation,'Software Engineer II')
 assert.equal(one('SELECT phone FROM employee_contacts WHERE employee_id=?',id).phone,'555-0165')
 assert.equal(one('SELECT manager_id FROM reporting_lines WHERE employee_id=?',id).manager_id,4)
 await click(row(a),'View')
 await see(dlg,'555-0165')
 await click(dlg,'Close')
 await nav(a,'Onboarding')
 const task=()=>one('SELECT * FROM onboarding_items WHERE employee_id=?',id)
 if(!task()){
 await choose(a,'Checklist employee','Diya Kulkarni · '+number)
 await fill(a,'Checklist requirement','Confirm profile information')
 await waitPost(a,'Assign requirement','/tasks',201)
 }
 await nav(a,'Private documents')
 if(!one('SELECT 1 FROM required_documents WHERE employee_id=?',id)){
 await choose(a,'Document owner','Diya Kulkarni · '+number)
 await choose(a,'Required category','Education certificate')
 await waitPost(a,'Request document','/required',201)
 }
 await nav(a,'Onboarding')
 await fill(a,'Find employee by name or number',number)
 await row(a).waitFor()
 await shot(a,'05-onboarding-management')
 await a.setViewportSize({width:390,height:844});await shot(a,'onboarding-mobile');await a.setViewportSize({width:1440,height:900})
 console.log('Profile and assignment passed')
 console.log(execFileSync(process.execPath,['scripts/local-session.mjs',number,origin,'--demo','--verify'],{encoding:'utf8'}))
 const e=last=await login(email)
 assert.equal(await e.locator('.profile-link').innerText(),'Diya Kulkarni')
 if(!task().submitted_at&&!task().complete){
 await see(e,'Getting started at VeonIT')
 await see(e,'Submit Education certificate')
 await shot(e,'06-first-login-onboarding')
 await e.setViewportSize({width:390,height:844})
 await shot(e,'17-mobile-onboarding')
 await e.setViewportSize({width:1440,height:900})
 await click(e,'Complete Later')
 await e.reload()
 await e.getByRole('link',{name:'Continue',exact:true}).click()
 await see(e,'Software Engineering')
 await click(e,'Submit for checklist review')
 await see(e,'Saved')
 await e.reload()
 await e.getByText(/Awaiting review/).first().waitFor()
 }
 if(!task().complete){
 await a.reload()
 await fill(a,'Search onboarding checklist',number)
 await click(a.locator('article').filter({hasText:'Diya Kulkarni'}).first(),'Confirm completion')
 await see(a,'Saved')
 }
 await nav(e,'Documents')
 const doc=()=>one('SELECT * FROM employee_documents WHERE owner=? ORDER BY version DESC',id)
 const upload=async()=>{
 await choose(e,'Upload category','Education certificate')
 const input=e.locator('input[type=file]')
 await input.setInputFiles({name:'empty.pdf',mimeType:'application/pdf',buffer:Buffer.alloc(0)})
 await see(e,'Select a non-empty PDF of at most 1 MiB.')
 await input.setInputFiles({name:'invalid.pdf',mimeType:'application/pdf',buffer:Buffer.from('Invalid file')})
 await waitPost(e,'Submit Document','/upload/1',400)
 await see(e,'Choose a valid PDF document.')
 const path=doc()?join(tmpdir(),number+'.pdf'):file('create')
 await input.setInputFiles(path)
 await shot(e,'08-document-upload')
 await waitPost(e,'Submit Document','/upload/1',201)
 await see(e,'Document submitted. Security check in progress.')
 }
 if(!doc()){
 await see(e,'Upload Required')
 await shot(e,'07-employee-documents')
 await upload()
 }
 await nav(e,'Dashboard')
 await e.locator('#tasks').waitFor()
 assert.equal(await e.getByText('Submit Education certificate').count(),0)
 await nav(e,'Documents')
 await nav(a,'Private documents')
 const inspect=async()=>{
 await a.reload()
 await fill(a,'Search document history',number)
 await row(a).waitFor()
 }
 if(doc().version===1&&doc().status==='quarantined')file('scan')
 if(doc().version===1&&doc().status==='pending_review'){
 await inspect()
 await fill(a,'Correction instructions','Please provide the complete certificate')
 await waitPost(a,'Request correction','/correction',200)
 }
 if(doc().status==='correction'){
 await e.reload()
 await see(e,'Correction Required')
 await upload()
 }
 if(doc().status==='quarantined')file('scan')
 if(doc().status==='pending_review'){
 await inspect()
 await button(a,'Verify document').waitFor()
 await shot(a,'09-document-review')
 await waitPost(a,'Verify document','/release',200)
 }
 assert.equal(doc().status,'verified')
 assert.equal(one("SELECT count(*) n FROM document_scan_results r JOIN document_scan_jobs j ON j.job_id=r.job_id JOIN employee_documents d ON d.id=j.document_id WHERE d.owner=? AND r.outcome='clean'",id).n,2)
 await e.reload()
 await see(e,'Verified')
 await e.getByLabel('Color theme').selectOption('dark')
 await shot(e,'18-dark-mode-documents')
 await e.setViewportSize({width:390,height:844});await e.getByText('Document History',{exact:true}).scrollIntoViewIfNeeded();await shot(e,'documents-mobile-dark');await e.setViewportSize({width:1440,height:900})
 await e.getByLabel('Color theme').selectOption('light')
 await nav(e,'Dashboard')
 await see(e,'Onboarding complete · All assigned requirements verified')
 await see(e,'No outstanding actions.')
 await shot(e,'10-onboarding-complete')
 console.log('Document versions and onboarding passed')
 const rm=await login('alternate')
 const api=origin+'/api/v1/workforce'
 assert.equal((await rm.request.get(api+'/documents/'+doc().id+'/download')).status(),404)
 const assignment=()=>one('SELECT * FROM assignments WHERE employeeId=?',id)
 if(extended){
 const customer='Konkan Transit '+number,project='Fleet scheduling '+number
 await nav(a,'Customers')
 if(!one('SELECT id FROM customers WHERE name=?',customer)){
 await fill(a,'Customer legal name',customer)
 await waitPost(a,'Create customer','/customers',201)
 }
 await fill(a,'Search customers, projects or people',customer)
 await a.locator('.flow-grid').getByText(customer,{exact:false}).first().waitFor()
 await shot(a,'customers')
 await nav(a,'Projects')
 if(!one('SELECT id FROM projects WHERE name=?',project)){
 await choose(a,'Project customer',customer)
 await fill(a,'Project name',project)
 await waitPost(a,'Create project','/projects',201)
 }
 assert(one('SELECT p.id FROM projects p JOIN customers c ON p.customerId=c.id WHERE p.name=? AND c.name=?',project,customer))
 await fill(a,'Search customers, projects or people',project)
 await a.locator('.flow-grid').getByText(new RegExp(customer)).first().waitFor()
 await shot(a,'projects')
 }
 await nav(a,'Allocations')
 if(!assignment()){
 await choose(a,'Assign employee','Diya Kulkarni · '+number)
 await choose(a,'Destination project','Sahyadri Logistics / Route Planner')
 await choose(a,'Internal reporting manager','Karan Mehta')
 await fill(a,'Effective start','2026-12-01')
 await waitPost(a,'Assign project','/assign',201)
 }
 if(extended){
 await fill(a,'Search assignment history',number)
 await a.locator('article').filter({hasText:number}).waitFor()
 await shot(a,'allocations')
 }
 await nav(e,'My allocation')
 await e.getByText(/Route Planner/).first().waitFor()
 await nav(e,'Holidays')
 await e.locator('.month .entry').getByText(/Christmas Day/).waitFor()
 if(extended)await shot(e,'holidays')
 await nav(a,'Leave requests')
 if(!one('SELECT * FROM pto_grants WHERE employee_id=?',id)){
 await a.getByText('Manage annual grants').click()
 await choose(a,'Grant employee','Diya Kulkarni · '+number)
 await fill(a,'Annual paid leave days','2')
 await waitPost(a,'Record annual grant','/grant',201)
 }
 await fill(a,'Search balances',number)
 await row(a).waitFor()
 await shot(a,'11-admin-leave-management')
 await a.setViewportSize({width:768,height:960});await shot(a,'balances-tablet');await a.setViewportSize({width:1440,height:900})
 await nav(e,'My leave')
 await e.locator('.figures').waitFor()
 await shot(e,'12-employee-leave')
 const apply=async(start,end,code)=>{
 await click(e,'Apply for Leave')
 await fill(e,'Leave start','2026-12-'+start)
 await fill(e,'Leave end','2026-12-'+end)
 await fill(e,'Leave reason','Family event')
 await e.locator('output').filter({hasText:'working day'}).waitFor()
 if(code===201&&start==="02")await shot(e,'13-apply-leave')
 await waitPost(e,'Submit request','/leave',code)
 if(code!==201){await e.getByRole('alert').waitFor();await click(e,'Cancel')}
 else await see(e,'Leave request submitted')
 }
 const leave=day=>one('SELECT * FROM leave_requests WHERE employee_id=? AND start=?',id,'2026-12-'+day)
 if(!leave('02'))await apply('02','04',400)
 for(const [day,state] of [['02','approved'],['03','rejected']]){
 if(!leave(day))await apply(day,day,201)
 if(leave(day).state==='pending'){
 assert.equal(one("SELECT sum(reserved_delta) n FROM leave_journal WHERE request_id=?",leave(day).id).n,1)
 if(day==='02')await apply('02','02',400)
 last=rm
 await nav(rm,'Team approvals')
 await rm.reload()
 await fill(rm,'Search leave approvals',number)
 const request=rm.locator('article').filter({hasText:number})
 await click(request,state==='approved'?'Approve leave':'Reject leave')
 await fill(rm,'Leave decision note',state==='approved'?'Approved as planned':'Please reschedule')
 if(state==='approved')await shot(rm,'14-rm-leave-approval')
 await waitPost(rm,'Confirm decision','/decision',200)
 assert.equal((await rm.request.post(api+'/leave/'+leave(day).id+'/decision',{data:{state,note:'Duplicate'}})).status(),404)
 }
 assert.equal(leave(day).state,state)
 const j=one("SELECT sum(reserved_delta) reserved,sum(used_delta) used FROM leave_journal WHERE request_id=?",leave(day).id)
 assert.equal(j.reserved,0)
 assert.equal(j.used,state==='approved'?1:0)
 }
 last=e
 await e.reload()
 await e.getByText('Approved',{exact:true}).first().waitFor();await see(e,'Rejected')
 assert.equal(await e.locator('.figures dd').first().innerText(),'1 day')
 await shot(e,'15-updated-leave-balance')
 console.log('Leave passed')

 const sheet=()=>one('SELECT * FROM timesheets WHERE employee_id=?',id)
 await nav(e,'My timesheet')
 await fill(e,'Week starting (Monday)','2026-12-07')
 await e.getByText(/2400 target minutes/).waitFor()
 if(!sheet()){
 for(const day of ['07','08','09','10','11'])await fill(e,'2026-12-'+day+' billable','480')
 if(extended){
 await waitPost(e,'Save draft','/time',200)
 assert.equal(sheet().state,'draft')
 await e.reload()
 await fill(e,'Week starting (Monday)','2026-12-07')
 await e.getByText(/draft · 2400/).waitFor()
 assert.equal(await field(e,'2026-12-07 billable').inputValue(),'480')
 await e.locator('h1').first().scrollIntoViewIfNeeded();await shot(e,'draft')
 }
 }
 if(sheet()?.state==='draft'||!sheet())await waitPost(e,'Submit week','/time',200)
 if(extended&&sheet().state==='submitted'&&sheet().revision<=2){
 last=rm
 await nav(rm,'Team approvals')
 await rm.reload()
 const review=rm.locator('form').filter({hasText:'Diya Kulkarni'}).filter({hasText:'2026-12-07'}).first()
 await fill(review,'Review feedback','Please include activity details')
 await review.evaluate(el=>el.scrollIntoView({block:'center'}));await shot(rm,'time-review')
 await waitPost(rm,'Return for correction','/decision',200,review)
 assert.equal(sheet().state,'returned')
 }
 if(extended&&sheet().state==='returned'){
 last=e
 await e.reload()
 await fill(e,'Week starting (Monday)','2026-12-07')
 await e.getByText(/Manager feedback · Please include/).waitFor()
 await fill(e,'2026-12-07 note','Route optimisation')
 await waitPost(e,'Submit week','/time',200)
 assert.equal(sheet().state,'submitted')
 assert.match(sheet().lines,/Route optimisation/)
 }
 await e.getByText(/(submitted|approved) · 2400/).waitFor()
 await e.locator('main h1').scrollIntoViewIfNeeded()
 await shot(e,'16-employee-timesheet')
 if(sheet().state==='submitted'){
 last=rm
 await nav(rm,'Team approvals')
 await rm.reload()
 const form=rm.locator('form').filter({hasText:'Diya Kulkarni'}).filter({hasText:'2026-12-07'})
 await waitPost(rm,'Approve','/decision',200,form.first())
 }
 assert.equal(sheet().state,'approved')
 await e.reload()
 await fill(e,'Week starting (Monday)','2026-12-07')
 await e.getByText(/approved · 2400/).waitFor()
 assert(await field(e,'2026-12-07 billable').isDisabled())
 assert.equal(await button(e,'Submit week').count(),0)
 if(extended){
 const leader=await login('leadership')
 await nav(leader,'Team approvals')
 await see(leader,'Team overview')
 await shot(leader,'leadership')
 const summary=async page=>{const response=await page.request.get(api+'/team');assert.equal(response.status(),200);return response.json()}
 const scoped=await summary(leader)
 assert.equal(scoped.people.length,0)
 assert.deepEqual(scoped.units.map(x=>x.name),db.prepare('SELECT d.name FROM leadership_leave_scope s JOIN departments d ON d.id=s.department WHERE s.leader=3 ORDER BY d.name').all().map(x=>x.name))
 const team=await summary(rm)
 assert.equal(team.units.length,0)
 assert(team.people.some(p=>p.number===number))
 for(const person of team.people)assert(one("SELECT 1 FROM employees e WHERE number=? AND (EXISTS(SELECT 1 FROM reporting_lines WHERE employee_id=e.id AND manager_id=4) OR EXISTS(SELECT 1 FROM assignments WHERE employeeId=e.id AND managerId=4 AND date('now') BETWEEN start AND coalesce(end,date('now'))))",person.number))
 assert.equal((await e.request.get(api+'/team')).status(),403)
 for(const [name,title] of [['Announcements','Transit briefing '+number],['Company policies','Travel guidance '+number]]){
 last=a
 await nav(a,name)
 if(!one('SELECT id FROM publications WHERE title=?',title)){
 await fill(a,'Publication title',title)
 await fill(a,'Publication text','Coordinate travel arrangements through the operations desk.')
 await fill(a,'Publish from','2026-12-01')
 await waitPost(a,'Save draft','/publications',201)
 }
 const card=p=>p.locator('article').filter({hasText:title})
 await fill(a,'Search policy and announcement library',title)
 if(one('SELECT state FROM publications WHERE title=?',title).state==='draft')await waitPost(a,'Publish','/state',200,card(a))
 assert(one('SELECT 1 FROM current_publications WHERE title=?',title))
 last=e
 await nav(e,name)
 await fill(e,'Search policy and announcement library',title)
 await card(e).waitFor()
 await shot(e,name==='Announcements'?'announcement':'policy')
 if(name==='Company policies'){
 const [download]=await Promise.all([e.waitForEvent('download'),card(e).getByText('Download policy').click()])
 assert.match(readFileSync(await download.path(),'utf8'),/Coordinate travel/)
 }
 }
 const inbox=e.getByRole('dialog',{name:'Notifications'})
 await e.locator('.pulse-bell').click()
 await inbox.getByText('HR verified your document.').waitFor()
 await inbox.getByText(/New announcement · Transit briefing/).first().waitFor()
 await shot(e,'inbox')
 await button(inbox,'Mark as read').first().click()
 await inbox.getByText(/UTC · Read/).first().waitFor()
 await waitPost(e,'Mark all updates as read','/read-all',200,inbox)
 await e.reload()
 await e.locator('.pulse-bell').click()
 await inbox.getByText(/0 unread workflow/).waitFor()
 assert.equal(one('SELECT count(*) n FROM notifications WHERE recipient=? AND read_at IS NULL',id).n,0)
 await click(inbox,'Close')
 await nav(a,'Settings')
 await see(a,'My permissions')
 await shot(a,'settings')
 }
 last=a
 await nav(a,'Reports')
 await a.getByText('Operational reports',{exact:true}).click()
 await field(a,'Operational report').selectOption('leave')
 const report=a.locator('details').filter({has:a.locator('[aria-label="Operational report"]')}).last()
 await choose(report,'employee','Diya Kulkarni · '+number)
 await click(report,'Apply filters')
 await report.getByText('2 records / total 2').waitFor()
 if(extended){
 const [csv]=await Promise.all([a.waitForEvent('download'),report.getByText('Export filtered report').click()])
 const lines=readFileSync(await csv.path(),'utf8').trim().split(/\r?\n/).slice(1)
 assert.equal(lines.length,2)
 assert(lines.every(line=>line.includes(number)))
 assert(lines.some(l=>l.includes('approved'))&&lines.some(l=>l.includes('rejected')))
 await report.scrollIntoViewIfNeeded()
 await shot(a,'reports')
 }
 await a.getByText('Recent audit events',{exact:true}).click()
 await fill(a,'Search audit history',number)
 await a.getByText(/leave.approved/).first().waitFor()
 if(extended){await a.locator('.audit-item').first().evaluate(el=>el.scrollIntoView({block:'center'}));await shot(a,'audit')}
 await nav(a,'Allocations')
 if(!assignment().end){
 await fill(a,'Search assignment history',number)
 const open=a.locator('article').filter({hasText:number})
 await fill(open,'Relief date','2026-12-15')
 await waitPost(a,'Relieve assignment','/relieve',200,open)
 }
 if(extended){
 await fill(a,'Search assignment history',number)
 const history=a.locator('article').filter({hasText:number})
 await history.scrollIntoViewIfNeeded()
 await shot(a,'history')
 }
 await nav(a,'Employees')
 await fill(a,'Search employees',number)
 await click(row(a),'Deactivate')
 await fill(dlg,'Reason','End of fixed-term engagement')
 await click(dlg,'Confirm deactivation')
 await see(a,'Employee deactivated')
 assert.equal(employee().active,0)
 assert.deepEqual(db.prepare("SELECT allocation,count(*) n FROM workforce_directory WHERE active GROUP BY allocation ORDER BY allocation").all(),before)
 await a.reload()
 await fill(a,'Search employees',number)
 await click(row(a),'View')
 await click(dlg,'Documents')
 await see(dlg,'Education certificate · v2')
 await click(dlg,'Close')
 assert.equal((await e.request.get(api+'/me')).status(),401)
 await nav(a,'Dashboard')
 await a.locator('.work-row.total strong').waitFor()
 assert.equal(Number(await a.locator('.work-row.total strong').innerText()),baseline)
 assert.equal(one('SELECT count(*) n FROM employee_documents WHERE owner=?',id).n,2)
 assert.equal(one('SELECT count(*) n FROM leave_requests WHERE employee_id=?',id).n,2)
 assert.equal(assignment().end,'2026-12-15')
 assert.equal(sheet().state,'approved')
 assert(one("SELECT 1 FROM audit_events WHERE subject_id=? AND event='employee.deactivated'",id))
 assert.equal(one('PRAGMA foreign_key_check'),undefined)
 assert.deepEqual(errors,[])
 console.log('PASS',number,baseline)
 }
} catch(err){if(last)console.log((await last.locator('main').innerText()).slice(0,600));throw err}
finally{db.close();await browser.close()}
