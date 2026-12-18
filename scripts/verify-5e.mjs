import assert from 'node:assert/strict'
export async function verify({a,employee,one,db,number,nav,fill,click,row,see,shot,origin,login,choose,field,waitPost}){
 const emp=employee()
 assert.equal(emp.active,0)
 assert.equal(one('SELECT state FROM timesheets WHERE employee_id=?',emp.id).state,'approved')
 assert.equal(one('SELECT count(*) n FROM employee_documents WHERE owner=?',emp.id).n,2)
 await nav(a,'Employees')
 await fill(a,'Search employees',number)
 await click(row(a),'View')
 const d=a.getByRole('dialog')
 await click(d,'Documents')
 await see(d,'Education certificate · v2')
 await click(d,'Close')
 console.log('Restart persistence passed',number)
 await nav(a,'Settings')
 await see(a,'My permissions')
 await shot(a,'settings')
 await nav(a,'Reports')
 await a.getByText('Recent audit events',{exact:true}).click()
 await fill(a,'Search audit history',number)
 await a.locator('.audit-item').filter({hasText:'employee.deactivated'}).first().evaluate(el=>el.scrollIntoView({block:'center'}))
 await shot(a,'audit')
 await nav(a,'Dashboard')
 await a.locator('.work-row.total strong').waitFor()
 const summary=await (await a.request.get(origin+'/api/v1/workforce/employees/summary')).json()
 const people=db.prepare('SELECT * FROM workforce_directory WHERE active').all()
 assert.equal(summary.counts.total,people.length)
 assert.equal(summary.counts.recent,people.filter(x=>x.recent).length)
 assert.equal(summary.counts.missing,people.filter(x=>x.recent&&x.missing).length)
 for(const [list,key] of [[summary.groups,'allocation'],[summary.distribution,'discipline'],[summary.projects,'current_project']]){
 for(const x of list)assert.equal(x.n,people.filter(y=>y[key]===(x.id??x[key])).length)
 assert.equal(list.reduce((n,x)=>n+x.n,0),people.filter(y=>key!=='current_project'||y.current_project!=null).length)
 }
 assert.deepEqual(summary.weeks.map(w=>w.number+w.monday).sort(),db.prepare('SELECT number,monday FROM monthly_missing_weeks').all().map(w=>w.number+w.monday).sort())
 console.log('Reconciled dashboard',summary.counts,summary.weeks.length)
 const e=await login('employee')
 await e.locator('#tasks').waitFor()
 const {personal}=await (await e.request.get(origin+'/api/v1/workforce/overview')).json()
 const member=one("SELECT * FROM workforce_directory WHERE email='employee@example.invalid'")
 const id=member.id
 const count=sql=>one('SELECT count(*) n FROM '+sql,id).n
 const remaining=one("SELECT days FROM pto_grants WHERE employee_id=? AND year=strftime('%Y','now')",id).days-one("SELECT coalesce(sum(days),0) used FROM leave_requests WHERE employee_id=? AND kind='pto' AND state IN ('pending','approved') AND strftime('%Y',start)=strftime('%Y','now')",id).used
 assert.equal(personal.balances.available,remaining)
 assert.equal(personal.pendingLeave.count,count("leave_requests WHERE employee_id=? AND state='pending'"))
 assert.equal(personal.allocation.project,member.project)
 assert.equal(personal.allocation.manager,member.manager)
 assert.equal(personal.manager.name,one('SELECT name FROM employees JOIN reporting_lines ON manager_id=employees.id WHERE employee_id=?',id).name)
 const current=one("SELECT * FROM timesheets WHERE employee_id=? AND week=date('now','-6 days','weekday 1')",id)
 const minutes=JSON.parse(current?.lines??'[]').reduce((sum,l)=>sum+l.internal+l.billable,0)
 assert.equal(personal.balances.minutes,minutes)
 assert.equal(personal.balances.target,current?.target_minutes??one("SELECT target_minutes FROM weekly_targets WHERE effective_week<=date('now','-6 days','weekday 1') ORDER BY effective_week DESC LIMIT 1")?.target_minutes??one('SELECT target_minutes FROM time_settings').target_minutes)
 const tasks=count('outstanding_required_weeks WHERE employee_id=?')+count("timesheets WHERE employee_id=? AND state='returned'")+count("document_requirements_status WHERE employee_id=? AND status IN ('missing','correction')")+count('onboarding_items WHERE employee_id=? AND complete=0 AND submitted_at IS NULL')
 assert.equal(personal.tasks.length,tasks)
 const metrics=await e.locator('.watch.personal strong').allTextContents()
 assert.deepEqual(metrics,[remaining+' days',String(personal.pendingLeave.count),String(Number((minutes/60).toFixed(2))),String(tasks)])
 console.log('Employee metrics',metrics)
 await shot(e,'employee-dashboard')
 await nav(e,'My timesheet')
 await e.locator('.time-row').first().waitFor()
 await click(e,'Previous week')
 await e.locator('.time-row').first().waitFor()
 await click(e,'Current week')
 await e.locator('.time-row').first().waitFor()
 for(const [page,label] of [[a,'admin'],[e,'week']]){
 for(const theme of ['light','dark']){
 await page.getByLabel('Color theme').selectOption(theme)
 for(const [width,height] of [[1920,1080],[1440,900],[1366,768],[1280,720],[1024,768],[768,960],[390,844],[360,800]]){
 await page.setViewportSize({width,height})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),label+' '+width)
 if(label==='week')assert(await page.locator('.time-row').first().evaluate(el=>getComputedStyle(el).display==='grid'&&el.scrollWidth<=el.clientWidth),label+' '+width)
 if(width===360||width===1440||theme==='light'&&label==='week')await shot(page,label+'-'+width+'-'+theme)
 }
 }
 await page.setViewportSize({width:1440,height:900})
 await page.getByLabel('Color theme').selectOption('light')
 }
 console.log('Responsive checks passed')
 const customer='Konkan Transit '+number
 const cid=one('SELECT id FROM customers WHERE name=?',customer).id
 await nav(a,'Holidays')
 const date='2026-12-29'
 if(!one('SELECT 1 FROM calendars WHERE customer_id=?',cid)){
 await a.getByText('Configure annual calendars').click()
 await choose(a,'Calendar owner customer',customer)
 const create=a.locator('form').filter({hasText:'Create annual calendar'})
 for(const day of ['Mon','Tue','Wed','Thu','Fri'])await field(create,day).check()
 await waitPost(a,'Create annual calendar','/calendar',201)
 }
 if(!one('SELECT 1 FROM holidays WHERE customer_id=?',cid)){
 await choose(a,'Calendar customer',customer)
 await fill(a,'Holiday date',date)
 await fill(a,'Holiday name','Transit break')
 await waitPost(a,'Publish holiday','/holiday',201)
 }
 for(const archive of [false,true]){
 if(one('SELECT count(*) n FROM holiday_changes WHERE customer_id=?',cid).n>Number(archive))continue
 const entry=a.locator('.month .entry').filter({hasText:customer}).filter({hasText:archive?'Winter break':'Transit break'})
 await entry.waitFor()
 if(!await entry.locator('details[open]').count())await entry.getByText('Manage holiday').click()
 if(archive){await field(entry,'Archive date').check();a.once('dialog',d=>d.accept())}
 else await fill(entry,'Revised holiday name','Winter break')
 const [response]=await Promise.all([a.waitForResponse(r=>r.url().endsWith('/holiday')&&r.request().method()==='PATCH'),click(entry,'Save holiday')])
 assert.equal(response.status(),200)
 }
 await a.reload()
 await a.getByText('Holiday revision history').click()
 await a.getByText(/Winter break → Archived/).filter({hasText:customer}).waitFor()
 await shot(a,'calendar-history')
 assert(!one('SELECT 1 FROM effective_holidays WHERE customer_id=?',cid))
 assert.equal(one('SELECT count(*) n FROM holiday_changes WHERE customer_id=?',cid).n,2)
 console.log('PASS calendar create, publish, rename, archive and history')
}
