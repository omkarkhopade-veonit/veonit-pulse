/** Consume only roles resolved by the future verified identity service. */
export function defaultWorkspace(roles:readonly ('Admin'|'Employee'|'Reporting Manager'|'Leadership')[]){
 if(roles.includes('Admin'))return '/admin/dashboard'
 return roles.length?'/employee/dashboard':'/login'
}
