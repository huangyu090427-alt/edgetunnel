// One server-side attempt per paper. Persist permutations, never an answer key in the public profile.
import { randomBytes, randomInt, createHash } from 'node:crypto'
import { check, finish } from './legacy.mjs'
import { papers, sourceIndex } from './questions.mjs'

const id = () => randomBytes(16).toString('hex')
const index = new Map(papers.map(p => [p.id, p]))
const stamp = p => createHash('sha256').update(JSON.stringify(p.items.map(q => [q.id,q.q,q.a]))).digest('hex').slice(0,16)
const stamps = new Map(papers.map(p => [p.id,stamp(p)]))
function attemptItem() {
  const order = [0,1,2,3]
  for(let i = 3; i > 0; i--) {
    const j = randomInt(i+1)
    ;[order[i],order[j]] = [order[j],order[i]]
  }
  return { token:id(), order }
}
function describe(u, paper){
  const {id,name,kind,region,year,status,url,items} = paper
  const attempt = u.examBook?.[id]
  const done = attempt?.rows.length || 0
  const right = attempt?.rows.filter(r => r.order[r.pick] === 0).length || 0
  return {id,name,kind,region,year,status,url,count:items.length,done,right,wrong:done-right,at:attempt?.at || 0}
}
function card(paper, i, row){
  const q = paper.items[i]
  const {id,q:ask,number,tag,gd} = q
  const {name,kind,region,year,url,status} = paper
  return {id,index:i+1,ask,opts:row.order.map(o => q.a[o]),source:name+' · '+kind,number,tag,gd,url,status,token:row.token,kind,region,year}
}
function answer(paper, i, row){
  const q = paper.items[i]
  const {order,pick:picked} = row
  const correct = order.indexOf(0)
  return {...card(paper,i,row), picked,correct,ok:picked === correct,note:q.note,evidence:q.evidence,reasons:order.map(o => o===0 ? q.note : q.errors[o-1])}
}
function inspect(u,paper,attempt){
  const {rows,summary,next} = attempt
  return {paper:describe(u,paper),history:rows.map((row,i)=>answer(paper,i,row)),
    card:next ? card(paper,rows.length,next) : null,summary}
}
function validPick(row,d) {
  check(row && d.token===row.token, '本题已处理或进度已变化，请重新打开试卷')
  check(Number.isInteger(d.pick) && d.pick>=0 && d.pick<4,'选项无效')
}
function list(u){
  const mistakes=[]
  for(const p of papers){
    for(const q of p.items){
      const w=u.p.wrong[q.id]
      if(w) mistakes.push({paper:p.id,id:q.id,ask:q.q,tag:q.tag,due:w.due,times:w.times,step:w.step})
    }
  }
  return {papers:papers.map(p=>describe(u,p)),mistakes:mistakes.sort((a,b)=>a.due-b.due),sources:sourceIndex}
}
function review(u,paper,d,t){
  const i=paper.items.findIndex(q=>q.id===d.id)
  check(i>=0 && !!u.p.wrong[d.id], '这道题不在错题本中')
  const w=u.p.wrong[d.id]
  const reviews = u.examRevisit ??= {}
  let row=reviews[d.id]
  if(d.pick===undefined && d.token===undefined){
    if(!row || row.due!==w.due || row.stamp!==stamps.get(paper.id)){
      row=reviews[d.id]={...attemptItem(),due:w.due,stamp:stamps.get(paper.id)}
    }
    return {paper:describe(u,paper),card:card(paper,i,row)}
  }
  validPick(row,d)
  check(row.due===w.due && row.stamp===stamps.get(paper.id),'计划已更新，请重新打开错题')
  row.pick=d.pick
  const feedback=answer(paper,i,row)
  delete reviews[d.id]
  // Free practice is available immediately. Only a due answer advances the schedule.
  if(t>=w.due) {
    if(feedback.ok) {
      w.step++
      if(w.step>=4) delete u.p.wrong[d.id]
      else w.due=t+[1,2,4][w.step-1]*86400000
      feedback.advanced=true
    } else {
      w.times++
      w.step=0
      w.due=t+60000
    }
  }
  feedback.due=u.p.wrong[d.id]?.due ?? null
  feedback.step=u.p.wrong[d.id]?.step ?? 4
  return {paper:describe(u,paper),feedback}
}
function settle(u,paper,attempt,t){
  // The same fact keys and paper3 counter apply to the legacy and new routes.
  // The effective day is the day of submission so parked answers cannot backdate a payout.
  const items=paper.items.map((q,i)=>({key:q.id,g:q.g,ans:q.a[0],opts:attempt.rows[i].order.map(j=>q.a[j])}))
  const run={items,at:t,type:'paper',g:3,name:paper.name}
  const p=u.p
  const keep=new Map()
  for(const [i,r] of attempt.rows.entries()){
    // A first miss is shown before settlement. Do not count it as a due review of itself.
    if(r.newMiss){
      const key=items[i].key
      keep.set(key,p.wrong[key])
      delete p.wrong[key]
    }
  }
  const result=finish(p,run,attempt.rows.map(r=>r.pick))
  for(const [key,w] of keep) {
    if(w) p.wrong[key]=w
    else delete p.wrong[key]
  }
  const {right,N,score,earned,money,credit,extra,used}=result
  attempt.summary={right,N,score,earned,money,credit,extra,used}
}
export function paperAction(u,a,d,t=Date.now()){
  check(u?.n>0 && u.p?.registered,'请用已登记的学生账号作答')
  if(a==='papers') return list(u)
  const paper=index.get(d.paper)
  check(paper,'试卷尚未开放或编号无效')
  if(a==='paperReview') return review(u,paper,d,t)
  const book=u.examBook??={}
  let attempt=book[paper.id]
  const version=stamps.get(paper.id)
  if(attempt) check(attempt.version===version,'试卷已修订，请联系教师迁移进度')
  if(a==='paperReset') {
    check(attempt?.summary && attempt.rows.at(-1).token===d.token,'请先完成当前试卷，再重新练习')
    attempt=null
  }
  if(a==='paperOpen' || a==='paperReset'){
    attempt??=book[paper.id]={at:t,version,rows:[],next:attemptItem()}
    return inspect(u,paper,attempt)
  }
  check(a==='paperAnswer' && attempt, '请先打开试卷')
  const {rows,next}=attempt
  validPick(next,d)
  const q=paper.items[rows.length]
  next.pick=d.pick
  if(next.order[d.pick]!==0 && !u.p.wrong[q.id]){
    u.p.wrong[q.id]={due:t+60000,times:1,step:0}
    next.newMiss=true
  }
  rows.push(next)
  attempt.next=rows.length<paper.items.length ? attemptItem() : null
  if(!attempt.next) settle(u,paper,attempt,t)
  const out=inspect(u,paper,attempt)
  return {...out,feedback:out.history.at(-1)}
}
