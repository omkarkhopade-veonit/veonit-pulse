export function reportCsv(columns:string[],rows:Record<string,unknown>[]){
  const escape=(value:unknown)=>{
    const raw=String(value??'')
    const safe=/^[\s]*[=+@-]|^[\t\r\n]/.test(raw)?"'"+raw:raw
    return '"'+safe.replaceAll('"','""')+'"'
  }
  return [columns.join(','),...rows.map(row=>columns.map(column=>escape(row[column])).join(','))].join('\r\n')
}
