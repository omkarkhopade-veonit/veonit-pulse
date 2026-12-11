export type Scenario='internal'|'billable'|'clear'|'management'
type EmployeeContext={name:string; allocation:'internal'|'billable'|'management';document:'missing'|'review'|'returned'|'verified';onboarding:boolean;timesheet:'due'|'returned'|'draft'}
export const fixtures:Record<Scenario,EmployeeContext>={
 internal:{name:'Mira Vale',allocation:'internal',document:'missing',onboarding:true,timesheet:'due'},
 billable:{name:'Noel Rivers',allocation:'billable',document:'review',onboarding:false,timesheet:'returned'},
 clear:{name:'Mira Vale',allocation:'internal',document:'review',onboarding:false,timesheet:'draft'},
 management:{name:'Jules Rowan',allocation:'management',document:'review',onboarding:false,timesheet:'draft'}
}
export type PendingTask={title:string;category:string;description:string;module:string}
export function pendingTasks(employee:EmployeeContext){
 const tasks:PendingTask[]=[]
 if(employee.document==='missing')tasks.push({title:'Upload missing document',category:'Documents',description:'Provide the PAN card requested in this illustrative checklist.',module:'documents'})
 if(employee.document==='returned')tasks.push({title:'Correct returned document',category:'Documents',description:'Review the correction requested for your proof of address.',module:'documents'})
 if(employee.onboarding)tasks.push({title:'Complete profile details',category:'Onboarding',description:'Review your outstanding contact details.',module:'profile'})
 if(employee.timesheet==='returned')tasks.push({title:'Correct returned timesheet',category:'Time',description:'Review the reporting manager feedback and update your entries.',module:'timesheets'})
 else if(employee.allocation==='internal' && employee.timesheet==='due')tasks.push({title:'Submit weekly timesheet',category:'Time',description:'Complete the required weekly hours record.',module:'timesheets'})
 return tasks
}
