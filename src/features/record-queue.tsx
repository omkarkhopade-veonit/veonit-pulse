import {useEffect,useState,type ReactNode} from 'react'

export function RecordQueue<T extends {id:number}>({endpoint,title,revision,render,initialSort="oldest",alphabetical=false,filters="",columns,initialSearch=""}:{
 columns?:string[];initialSearch?:string;endpoint:string;title:string;revision:number;filters?:string;initialSort?:"oldest"|"newest";alphabetical?:boolean;render:(row:T)=>ReactNode
}){
 const [search,setSearch]=useState(initialSearch),[sort,setSort]=useState<string>(initialSort),[page,setPage]=useState(1)
 const [result,setResult]=useState<{key:string;rows:T[];total:number;error:boolean}>()
 const key=JSON.stringify([endpoint,filters,search,sort,page,revision])
 useEffect(()=>{
   const ctrl=new AbortController()
   async function load(){
     const params=new URLSearchParams(filters)
     params.set('search',search);params.set('sort',sort);params.set('page',String(page))
     const response=await fetch(endpoint+'?'+params,{signal:ctrl.signal})
     if(!response.ok)throw Error()
     const data=await response.json()
     if(ctrl.signal.aborted)return
     const last=Math.max(1,Math.ceil(data.total/10))
     if(page>last){setPage(last);return}
     setResult({key,rows:data.rows,total:data.total,error:false})
   }
   void load().catch(()=>{if(!ctrl.signal.aborted)setResult({key,rows:[],total:0,error:true})})
   return ()=>ctrl.abort()
 },[endpoint,filters,search,sort,page,key])
 return <section aria-label={title} aria-busy={result?.key!==key}><h3>{title}</h3>
 <label>Search {title.toLowerCase()}<input type="search" value={search} maxLength={100} onChange={e=>{setSearch(e.target.value);setPage(1)}}/></label>
 <label>Sort {title.toLowerCase()}<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="oldest">{alphabetical?'A to Z':'Oldest first'}</option><option value="newest">{alphabetical?'Z to A':'Newest first'}</option></select></label>
 {search&&<button onClick={()=>{setSearch('');setPage(1)}}>Clear search</button>}
 {result?.key!==key?<p role="status">Loading records</p>:result.error?<p role="alert">Queue unavailable</p>:<>
 <p role="status">{result.total?result.total+' matching records':search?'No matching records. Clear your search to see all entries.':columns?'No documents submitted yet.':'No records yet.'}</p>
 {columns?<div className="scrollbox"><table><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{result.rows.map(render)}</tbody></table></div>:result.rows.map(row=><div key={row.id}>{render(row)}</div>)}
 {result.total>10&&<><button disabled={page===1} onClick={()=>setPage(page-1)}>Previous page</button> Page {page} <button disabled={page*10>=result.total} onClick={()=>setPage(page+1)}>Next page</button></>}
 </>}</section>
}
