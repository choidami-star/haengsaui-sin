import type {Event} from './domain';
const env=(import.meta as ImportMeta & {env:Record<string,string>}).env;
const base=(env.VITE_SUPABASE_URL||'').replace(/\/$/,'');
const key=env.VITE_SUPABASE_ANON_KEY||'';
export const configured=Boolean(base&&key);
export type Credentials={edit:string;manage?:string};
export type LinkRoom={id:string;name:string;data:Event[];revision:number;can_manage:boolean;edit_valid:boolean};
export type NewRoom=LinkRoom&{edit_token:string;manage_token:string};
export function readCredentials(hash:string):Credentials|null{const p=new URLSearchParams(hash.replace(/^#/,''));const edit=p.get('edit')||'';const manage=p.get('manage')||'';if(!/^[a-f0-9]{64}$/.test(edit))return null;if(manage&&!/^[a-f0-9]{64}$/.test(manage))return null;return {edit,...(manage?{manage}:{})};}
export const fragment=(c:Credentials)=>'#'+new URLSearchParams({edit:c.edit,...(c.manage?{manage:c.manage}:{})}).toString();
export const editURL=(c:Credentials)=>location.origin+location.pathname+fragment({edit:c.edit});
export const manageURL=(c:Credentials)=>location.origin+location.pathname+fragment(c);
export async function rpc<T>(name:string,args:Record<string,unknown>):Promise<T>{const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(args),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)});const result=await r.json();if(!r.ok)throw Error(result.message||'연결하지 못했습니다. 잠시 후 다시 시도해 주세요.');return result;}
export const loadRoom=(c:Credentials)=>rpc<LinkRoom>('read_guest_event_room',{access_token:c.manage||c.edit,candidate_edit_token:c.edit});
