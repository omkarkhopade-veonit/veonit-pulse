import { SignJWT } from 'jose'
import { randomBytes } from 'node:crypto'
import { readFile,writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
const file='.dev.vars'
const [identity,origin='http://127.0.0.1:5173']=process.argv.slice(2)
const accounts={admin:'admin@example.invalid',employee:'employee@example.invalid',leadership:'leadership@example.invalid',alternate:'alternate@example.invalid'}
if(/^D5\d{8}$/.test(identity)&&['http://127.0.0.1:5280','http://127.0.0.1:5281'].includes(origin)&&process.argv.includes('--demo'))accounts[identity]='diya.'+identity.toLowerCase()+'@example.invalid'
if(identity==='init'){
 await writeFile(file,'PULSE_FIXTURE_KEY="'+randomBytes(32).toString('hex')+'"\n',{flag:'wx'})
 console.log('Created local fixture key. Restart the local Vite development server.')
}else{
 if(!Object.hasOwn(accounts,identity)||new URL(origin).origin!==origin||new URL(origin).hostname!=='127.0.0.1')throw Error('Use admin, employee, alternate or leadership and a loopback origin')
 const key=(await readFile(file,'utf8')).match(/^PULSE_FIXTURE_KEY="([a-f0-9]{64})"$/m)?.[1]
 if(!key)throw Error('Local fixture key unavailable')
 const token=await new SignJWT({email:accounts[identity]}).setProtectedHeader({alg:'HS256'}).setIssuer('pulse-local-fixture').setAudience('loopback').setExpirationTime(process.argv.includes('--demo')?'60m':'10m').sign(new TextEncoder().encode(key))
 const verify=process.argv.includes('--verify')
 const smoke=process.argv.includes('--check')
 if(smoke&&new URL(origin).port==='5280')throw Error('Use the regression server')
 const browser=await chromium.launch({channel:'msedge',headless:smoke||verify})
 try{
 const context=await browser.newContext()
 await context.addCookies([{name:'pulse_fixture',value:token,url:origin,httpOnly:true,sameSite:'Strict'}])
 const page=await context.newPage()
 await page.goto(origin+(smoke?'/account':'/login'))
 await page.getByRole('heading',{name:!smoke?/Welcome, |Workforce overview/:'Welcome, '+({admin:'Sample Administrator',employee:'Sample Employee',leadership:'Sample Leadership',alternate:'Sample Alternate Manager'}[identity])}).waitFor()
 if(verify){
 const r=await context.request.get(origin+'/api/v1/workforce/me')
 if(!r.ok()||(await r.json()).data.email!==accounts[identity])throw Error('Wrong fixture session')
 console.log('Verified',identity,page.url())
 }else if(smoke){
 const result=await context.request.get(origin+'/api/v1/workforce/departments')
 if(result.status()!==(identity==='admin'?200:403))throw Error('Incorrect access scope')
 if(identity==='admin'){const name='QA '+randomBytes(4).toString('hex');await page.getByLabel('Department name').fill(name);await page.getByRole('button',{name:'Add department'}).click();await page.getByText(name,{exact:true}).waitFor();await page.reload();await page.getByText(name,{exact:true}).waitFor()}
 if(identity==='admin'){
 const id='TEST-'+randomBytes(4).toString('hex'),email=id.toLowerCase()+'@example.invalid'
 const endpoint=origin+'/api/v1/workforce/employees'
 const payload={name:'Synthetic QA employee',number:id,email,departmentId:1,locationId:1,managerId:1}
 const invalid=await context.request.post(endpoint,{data:{...payload,managerId:999999}})
 if(invalid.status()!==400)throw Error('Invalid RM was accepted')
 await page.getByRole('button',{name:'Add Employee'}).click()
 const dialog=page.getByRole('dialog')
 for(const [field,value] of Object.entries({first:'Synthetic',last:'QA employee',number:id,email}))await dialog.locator('input[name="'+field+'"]').fill(value)
 for(const name of ['departmentId','locationId','managerId'])await dialog.locator('select[name="'+name+'"]').selectOption('1')
 await page.getByRole('button',{name:'Create employee'}).click()
 await page.getByText('Employee created. Invitation pending.').waitFor()
 await page.reload();await page.getByLabel('Search employees').fill(id);await page.getByRole('row').filter({hasText:id}).waitFor()
 const duplicate=await context.request.post(endpoint,{data:payload})
 if(duplicate.status()!==400)throw Error('Duplicate accepted')
 }else if((await context.request.get(origin+'/api/v1/workforce/employees')).status()!==403)throw Error('Employee could enumerate directory')
 const {mkdir}=await import('node:fs/promises')
 await mkdir('docs/ui-review/phase-1-step-4',{recursive:true})
 await page.screenshot({path:'docs/ui-review/phase-1-step-4/'+identity+'.png',fullPage:true})
 console.log('Verified local '+identity+' workflow')
 }else {console.log('Opened '+identity+' workspace at '+page.url());await page.waitForEvent('close',{timeout:0})}
 }finally{await browser.close()}
}
