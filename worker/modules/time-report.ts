import {recordExport} from './operational-reports.ts'
import {reportCsv} from './report-csv.ts'
import {Router} from 'express'
import {z} from 'zod'
import {AppError} from '../middleware/errors.ts'

const filterId=z.coerce.number().int().positive().optional()
const filters=z.strictObject({
 employee:filterId,department:filterId,customer:filterId,project:filterId,
 from:z.iso.date().optional(),to:z.iso.date().optional(),
 state:z.enum(['draft','submitted','returned','approved']).optional(),
 page:z.coerce.number().int().min(1).max(10000).default(1)
}).refine(v=>!v.from||!v.to||v.from<=v.to)

export function timeReport(database:()=>D1Database){
 const router=Router()
 router.get(['/','/export.csv'],async(req,res)=>{
   const parsed=filters.safeParse(req.query)
   if(!parsed.success)throw new AppError(400,'VALIDATION_FAILED','Check the report dates, IDs and status')
   const v=parsed.data, db=database()
   // Project and minutes come from the submitted entry snapshot. Department is current.
   const source=`FROM timesheets t JOIN employees e ON e.id=t.employee_id JOIN json_each(t.lines) line
    JOIN projects p ON p.id=json_extract(line.value,'$.project') JOIN customers c ON c.id=p.customerId
    WHERE (?1 IS NULL OR e.id=?1) AND (?2 IS NULL OR e.departmentId=?2) AND (?3 IS NULL OR c.id=?3)
    AND (?4 IS NULL OR p.id=?4) AND (?5 IS NULL OR json_extract(line.value,'$.date')>=?5)
    AND (?6 IS NULL OR json_extract(line.value,'$.date')<=?6) AND (?7 IS NULL OR t.state=?7)`
   const values=[v.employee??null,v.department??null,v.customer??null,v.project??null,v.from??null,v.to??null,v.state??null]
   const exporting=req.path==='/export.csv'
   const [summary,records]=await db.batch<Record<string,unknown>>([
     db.prepare(`SELECT count(*) entries,coalesce(sum(json_extract(line.value,'$.billable')),0) billable,
      coalesce(sum(json_extract(line.value,'$.internal')),0) internal ${source}`).bind(...values),
     db.prepare(`SELECT e.number employee,p.name project,c.name customer,t.state,json_extract(line.value,'$.date') day,
      json_extract(line.value,'$.billable') billable,json_extract(line.value,'$.internal') internal ${source}
      ORDER BY day DESC,t.id DESC,line.key LIMIT ?8 OFFSET ?9`).bind(...values,exporting?5001:25,exporting?0:(v.page-1)*25)
   ])
   if(exporting){
     if(records.results.length>5000)throw new AppError(400,'VALIDATION_FAILED','Narrow the filters to at most 5000 entries')
     await recordExport(db,res,'time-entries',records.results.length)
     res.set({'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="time-entries.csv"','Cache-Control':'no-store'})
     .send(reportCsv(['employee','day','customer','project','state','internal','billable'],records.results))
     return
   }
   res.json({summary:summary.results[0],rows:records.results})
 })
 return router
}
