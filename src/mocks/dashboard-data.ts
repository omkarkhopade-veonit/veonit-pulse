export const snapshot = '11 December 2026'
export const allocation = [
  {label:'Billable',value:156,tone:'primary'}, {label:'Internal',value:72,tone:'info'}, {label:'Unassigned',value:12,tone:'warning'},
]
export const headcount = allocation.reduce((total, group) => total + group.value, 0)
export const departments = [['Engineering',112],['Delivery',68],['Operations',36],['People & finance',24]] as const
export const joiners = [['Mira Vale','Engineering','10 Dec'],['Noel Rivers','Delivery','08 Dec'],['Jules Rowan','Operations','07 Dec']]
export const scenarios = {
  internal:{project:'Pulse Operations', customer:'VeonIT', calendar:'VeonIT', holiday:'Winter break · 25 Dec', policy:'Mandatory', billable:0, internal:32},
  billable:{project:'Atlas Modernization',customer:'ABS',calendar:'ABS',holiday:'Client winter break · 24 Dec',policy:'Optional',billable:28,internal:4},
}
export const news = 'Year-end calendar published'
