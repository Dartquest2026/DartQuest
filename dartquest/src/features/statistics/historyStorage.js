import {supabase} from '../../lib/supabase'
function access(uid,mode,operation){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('dq-match-history',2)
    open.onupgradeneeded=()=>{
      const store=open.result.objectStoreNames.contains('reports')
        ?open.transaction.objectStore('reports')
        :open.result.createObjectStore('reports',{keyPath:['uid','id']})
      if(!store.indexNames.contains('owner'))store.createIndex('owner','uid')
      store.createIndex('queue','queue')
    }
    open.onerror=()=>reject(open.error)
    open.onsuccess=()=>{
      const db=open.result
      try{
        const tx=db.transaction('reports',mode)
        const request=operation(tx.objectStore('reports'),uid)
        tx.oncomplete=()=>resolve(request.result)
        tx.onabort=()=>reject(tx.error)
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}
export function cacheReport(uid,report){
  return access(uid,'readwrite',store=>store.put({...report,uid,queue:report.pending?uid:undefined}))
}
export function localHistory(uid){
  return access(uid,'readonly',store=>store.index('owner').getAll(uid))
}
async function upload(uid,report){
  const row={owner:uid,id:report.id,ended:new Date(report.ended).toISOString(),
    points:report.start,names:report.names,winner:report.winner,
    tally:report.sets??report.score,by_sets:Boolean(report.sets),report}
  const {error}=await supabase.from('x01_local_results').insert(row).abortSignal(AbortSignal.timeout(12000))
  if(error&&error.code!=='23505')throw error
}
export async function saveReport(uid,report){
  const cached=await cacheReport(uid,{...report,pending:true}).then(()=>true,()=>false)
  try{
    await upload(uid,report)
  }catch(error){
    if(!cached)throw error
    return false
  }
  await cacheReport(uid,{...report,pending:false}).catch(()=>{})
  return true
}

export async function syncReports(uid){
  const rows=await access(uid,'readonly',store=>store.index('queue').getAll(uid))
  for(const {uid:owner,pending,queue,...report} of rows){
    if(owner===uid&&queue===uid&&pending&&navigator.onLine)await saveReport(uid,report)
  }
}
