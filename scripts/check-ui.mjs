import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:5173')
assert(['localhost','127.0.0.1','[::1]'].includes(origin.hostname), 'Use a loopback server')
const capture = process.argv.includes('--capture')
const directory = 'docs/ui-review/phase-1-step-3'
if (capture) await mkdir(directory,{recursive:true})
const browser = await chromium.launch({channel:'msedge'})
try {
  const page = await browser.newPage({baseURL:origin.origin,viewport:{width:1440,height:1024},colorScheme:'light'})
  page.setDefaultTimeout(7000)
  const issues = []
  page.on('pageerror', error => issues.push(error.message))
  page.on('console', msg => { if (msg.type()==='error') issues.push(msg.text()) })
  page.on('requestfailed', req => { if(req.failure()?.errorText !== 'net::ERR_ABORTED') issues.push(req.url()) })
  page.on('response', res=> { if(res.status()>=400) issues.push(res.status()+' '+res.url()) })
  const theme = page.getByLabel('Color theme')
  const shot = async name => {
    await page.evaluate(()=>document.fonts.ready)
    if(capture) await page.screenshot({path:directory+'/'+name+'.png',fullPage:true,animations:'disabled'})
  }
  const isDark = () => page.locator('html').evaluate(el=>el.classList.contains('dark'))
  await page.goto('/')
  await page.getByRole('heading',{name:'Employee sign-in'}).waitFor()
  await theme.selectOption('light')
  assert.equal(await page.getByText(/sign up|choose your workspace/i).count(),0)
  await shot('login-light')
  await theme.selectOption('dark')
  await shot('login-dark')
  if(process.argv.includes('--production')){
    const {SignJWT}=await import('jose')
    const {readFile}=await import('node:fs/promises')
    const key=(await readFile('.dev.vars','utf8')).match(/^PULSE_FIXTURE_KEY="([a-f0-9]{64})"$/m)?.[1]
    assert(key,'Initialize a loopback fixture key for the production-rejection test')
    const jwt=await new SignJWT({email:'admin@example.invalid'}).setProtectedHeader({alg:'HS256'}).setIssuer('pulse-local-fixture').setAudience('loopback').setExpirationTime('10m').sign(new TextEncoder().encode(key))
    const denied=await page.request.get(origin.origin+'/api/v1/workforce/me',{headers:{cookie:'pulse_fixture='+jwt}})
    assert.equal(denied.status(),401)

    for(const path of ['/login','/admin/dashboard','/employee/dashboard','/admin/employees','/dev/preview','/dev/status','/employee/dashboard?role=admin']){
      await page.goto(path)
      await page.getByRole('heading',{name:'Employee sign-in'}).waitFor()
      assert.equal(await page.locator('input').count(),0)
    }
  } else {
  await page.goto('/dev/preview')
  await page.getByRole('link',{name:/Admin workspace/}).click()
  await page.getByRole('heading',{name:'Workforce overview'}).waitFor()
  await page.getByRole('link',{name:'Employees',exact:true}).click()
  await page.getByRole('heading',{name:'Planned module'}).waitFor()
  assert.equal(await page.getByRole('link',{name:'Employees',exact:true}).getAttribute('aria-current'),'page')
  await page.getByLabel('Toggle sidebar').click()
  assert.equal(await page.getByLabel('Toggle sidebar').getAttribute('aria-expanded'),'false')
  await page.getByRole('link',{name:'Dashboard',exact:true}).click()
  await page.getByLabel('Toggle sidebar').click()
  for(const workspace of ['admin','employee']) {
    await page.goto('/'+workspace+'/dashboard')
    await page.reload()
    await theme.selectOption('light')
    await shot(workspace+'-light')
    await theme.selectOption('dark')
    await page.reload()
    assert(await isDark())
    await shot(workspace+'-dark')
    await theme.selectOption('system')
    await page.emulateMedia({colorScheme:'dark'})
    await page.waitForFunction(()=>document.documentElement.classList.contains('dark'))
    assert(await isDark())
    await page.emulateMedia({colorScheme:'light'})
    await page.waitForFunction(()=>!document.documentElement.classList.contains('dark'))
    for(const width of [1440,1280,1024,768,390,360]) {
      await page.setViewportSize({width,height:900})
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+workspace+' '+width)
    }
    await shot(workspace+'-mobile')
    const trigger=page.getByRole('button',{name:'Open navigation'})
    await trigger.click()
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    await page.getByRole('dialog').waitFor({state:'hidden'})
    assert(await trigger.evaluate(el=>el===document.activeElement))
    await trigger.click()
    await page.getByRole('dialog').getByRole('link',{name:'Holidays',exact:true}).click()
    await page.getByRole('heading',{name:'Planned module'}).waitFor()
    await page.getByRole('dialog').waitFor({state:'hidden'})
    await page.setViewportSize({width:1440,height:1024})
  }
  await page.goto('/employee/dashboard')
  await page.getByText('Mandatory · Draft').waitFor()
  await page.getByRole('heading',{name:'Welcome, Mira'}).waitFor()
  if(capture)await page.locator('section').filter({has:page.getByRole('heading',{name:'Pending Tasks'})}).screenshot({path:directory+'/pending-tasks.png'})
  await page.goto('/admin/dashboard')
  if(capture)await page.locator('[data-slot="card"]').filter({has:page.getByRole('heading',{name:'Workforce allocation'})}).screenshot({path:directory+'/management.png'})
  for(const scenario of ['billable','management','clear']){
    await page.goto('/dev/preview')
    await page.getByLabel('Employee fixture').selectOption(scenario)
    await page.getByRole('link',{name:/Employee workspace/}).click()
    if(scenario==='billable')await page.getByText('Correct returned timesheet').waitFor()
    else await page.getByText(/all caught up/).waitFor()
  }
  await shot('employee-clear')
  await page.getByRole('link',{name:'VeonIT Company Policies',exact:true}).click()
  await page.getByRole('heading',{name:'Planned module'}).waitFor()
  await shot('policies')
  await page.goto('/not-a-page')
  await page.getByRole('heading',{name:'Page not found'}).waitFor()
  await page.goto('/dev/status')
  await page.getByText('Connected',{exact:true}).waitFor()
  await page.getByText('Not Configured').waitFor()
  }
  assert.deepEqual(issues,[])
  for(const [path,status,body] of [['/api/v1/health',200],['/api',404],['/api/v1/invalid',404],['/api/v1/invalid',400,'{'],['/api/v1/invalid',413,JSON.stringify('a'.repeat(20000))]]) {
    const response=await fetch(new URL(path,origin),{method:body?'POST':'GET',headers:{accept:'text/html','content-type':'application/json'},body})
    assert.equal(response.status,status)
    assert.equal(response.headers.get("x-powered-by"),null)
    assert.match(response.headers.get('content-type'),/application\/json/)
    const json=await response.json()
    assert.equal(json.success,status===200)
    assert.match(response.headers.get('x-request-id'),/^[a-f0-9-]{36}$/)
    assert.equal(response.headers.get('x-content-type-options'),'nosniff')
    if(status!==200)assert.equal(json.requestId,response.headers.get('x-request-id'))
    if(status===200) {assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(json.runtime,'Cloudflare Workers');assert.equal(json.framework,'Express.js')}
  }
  console.log('Passed route, theme, responsive, keyboard, browser and API checks at '+origin.origin)
} finally { await browser.close() }
