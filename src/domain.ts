export type Task = {id:string;title:string;category:string;owner:string;due:string;done:boolean};
export type Event = {id:string;name:string;type:string;date:string;place:string;people:number;vip:boolean;tasks:Task[];guests:{id:string;name:string;role:string;arrival:string;escort:string;checks:boolean[]}[];report:string;actual:number;budget:string;outcome:string};
export const uid=()=>crypto.randomUUID();
export function validEvents(data:unknown):data is Event[]{
 const str=(v:unknown)=>typeof v==='string';
 const date=(v:unknown)=>str(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v as string);
 if(!Array.isArray(data))return false;
 const ids=new Set<string>();
 return data.every(e=>{if(!e||!str(e.id)||ids.has(e.id))return false;ids.add(e.id);return str(e.name)&&str(e.type)&&date(e.date)&&str(e.place)&&Number.isFinite(e.people)&&typeof e.vip==='boolean'&&str(e.report)&&Number.isFinite(e.actual)&&str(e.budget)&&str(e.outcome)&&Array.isArray(e.tasks)&&e.tasks.every((t:any)=>t&&str(t.id)&&str(t.title)&&str(t.category)&&str(t.owner)&&date(t.due)&&typeof t.done==='boolean')&&new Set(e.tasks.map((t:any)=>t.id)).size===e.tasks.length&&Array.isArray(e.guests)&&e.guests.every((g:any)=>g&&str(g.id)&&str(g.name)&&str(g.role)&&str(g.arrival)&&str(g.escort)&&Array.isArray(g.checks)&&g.checks.length===4&&g.checks.every((b:unknown)=>typeof b==='boolean'));});
}
export function dateOffset(date:string,days:number){const d=new Date(date+'T12:00:00');d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function generateTasks(type:string,vip:boolean,date:string):Task[]{
 const rows:[string,string,number][]=[['행사 기본계획 및 예산 확정','기획',-21],['행사장 예약 및 시설 확인','운영',-14],['초청장 발송 및 참석자 확인','홍보',-10],['안전관리 계획 및 비상 연락망 점검','안전',-7],['진행 시나리오 및 사회자 확정','운영',-5],['장비·음향·동선 현장 리허설','운영',-1],['참석자 집계 및 만족도 조사','결과',0],['결과보고서 및 정산 작성','결과',7]];
 if(type==='기념식')rows.push(['국민의례·시상 순서 및 수상자 확인','운영',-5]);
 if(type==='포럼·세미나')rows.push(['연사 섭외 및 발표자료 취합','기획',-7],['질의응답 및 자료집 준비','운영',-3]);
 if(type==='주민참여 행사')rows.push(['체험 부스 및 참가자 안내 준비','운영',-7],['취약계층 접근성·편의시설 확인','안전',-3]);
 if(vip)rows.push(['VIP 참석 및 직함 최종 확인','의전',-7],['의전 서열·좌석 배치 검토','의전',-5],['VIP 영접·환송 및 대기실 점검','의전',-1]);
 return rows.map(([title,category,days])=>({id:uid(),title,category,owner:'',due:dateOffset(date,days),done:false}));
}
export const progress=(event:Event)=>event.tasks.length?Math.round(event.tasks.filter(t=>t.done).length/event.tasks.length*100):0;
export function demo():Event[]{const date=dateOffset(new Date().toLocaleDateString('sv-SE'),14);const tasks=generateTasks('포럼·세미나',true,date).map((t,i)=>({...t,owner:['김민지','박준호','이서연'][i%3],done:i<5}));return [{id:uid(),name:'2026 지역혁신 정책 포럼',type:'포럼·세미나',date,place:'시청 대강당',people:150,vip:true,tasks,guests:[{id:uid(),name:'홍길동',role:'시장 · 예시',arrival:'13:30',escort:'김민지',checks:[true,true,false,false]}],report:'',actual:0,budget:'',outcome:''}];}
