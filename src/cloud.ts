import type {Event} from './domain';
const config=(import.meta as ImportMeta & {env:Record<string,string>}).env;
const url=(config.VITE_SUPABASE_URL||'').replace(/\/$/,'');
const key=config.VITE_SUPABASE_ANON_KEY||'';
export const cloudConfigured=Boolean(url&&key);
type Session={access_token:string;refresh_token:string;expires_at:number;user:{id:string;email:string}};
let session:Session|null=null;
try{session=JSON.parse(sessionStorage.getItem('event-god-auth')||'null');}catch{}
export const currentSession=()=>session;
function remember(value:Session|null){session=value;if(value)sessionStorage.setItem('event-god-auth',JSON.stringify(value));else sessionStorage.removeItem('event-god-auth');}
async function response(r:Response){const data=await r.json();if(!r.ok)throw new Error(data.msg||data.message||data.error_description||'요청을 처리하지 못했습니다.');return data;}
let refresh:Promise<void>|null=null;
async function token(){if(!session)throw Error('로그인이 필요합니다.');if(session.expires_at*1000<Date.now()+60000){refresh??=fetch(url+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})}).then(response).then(data=>remember({...data,expires_at:Math.floor(Date.now()/1000)+data.expires_in})).finally(()=>{refresh=null;});await refresh;}return session!.access_token;}
export async function signIn(email:string,password:string,signup:boolean){const data=await response(await fetch(url+'/auth/v1/'+(signup?'signup':'token?grant_type=password'),{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password})}));if(data.access_token)remember({...data,expires_at:Math.floor(Date.now()/1000)+data.expires_in});return currentSession();}
export async function signOut(){try{await fetch(url+'/auth/v1/logout',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+await token()}});}finally{remember(null);}}
export async function api(path:string,body?:unknown){return response(await fetch(url+'/rest/v1/'+path,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:'Bearer '+await token(),'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)})}));}
export type Room={id:string;name:string;invite_code:string;revision:number;data:Event[]};
export const rooms=():Promise<Room[]>=>api('event_rooms?select=id,name,invite_code,revision,data&order=created_at.desc');
export const room=(id:string):Promise<Room[]>=>api('event_rooms?select=id,name,invite_code,revision,data&id=eq.'+encodeURIComponent(id));
