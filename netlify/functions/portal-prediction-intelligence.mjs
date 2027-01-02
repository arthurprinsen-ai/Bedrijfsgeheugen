
import {getUser} from '@netlify/identity';
import {isPowerhouseAdmin} from '../../platform/auth/powerhouse-admin.mjs';

const PROJECT_URL='https://adhjwmvyoixzjtmiroln.supabase.co';
const env=name=>String(Netlify.env.get(name)||'').trim();
const serviceKey=()=>env('SUPABASE_SERVICE_ROLE_KEY')||env('SUPABASE_SERVICE_KEY')||env('SUPABASE_SECRET_KEY');
const supabaseUrl=()=>env('SUPABASE_URL')||PROJECT_URL;
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'private, max-age=60, stale-while-revalidate=180','content-type':'application/json; charset=utf-8'}});

async function readView(key,view){
  const response=await fetch(supabaseUrl()+'/rest/v1/'+view+'?select=*',{headers:{apikey:key,authorization:'Bearer '+key,accept:'application/json'}});
  if(!response.ok)throw new Error('Supabase '+response.status+': '+await response.text());
  const rows=await response.json();
  return rows?.[0]||null;
}

async function readControl(key){
  return readView(key,'powerhouse_prediction_intelligence_control_v2');
}

async function readSelfImprovement(key){
  try{return await readView(key,'powerhouse_self_improvement_control_v1');}
  catch{return null;}
}

export default async ()=>{
  const user=await getUser().catch(()=>null);
  if(!user?.id)return json({error:'UNAUTHENTICATED'},401);
  const key=serviceKey();
  if(!key)return json({error:'SUPABASE_SERVICE_KEY_MISSING'},503);
  try{
    const control=await readControl(key);
    if(!control)return json({error:'PREDICTION_CONTROL_UNAVAILABLE'},404);
    // Customers see how well forecasts do. The state of our own improvement loop is for the owner.
    const selfImprovement=isPowerhouseAdmin(user)?await readSelfImprovement(key):null;
    return json({...control,self_improvement:selfImprovement});
  }catch(error){
    console.error('portal-prediction-intelligence read failed',error?.message||String(error));
    return json({error:'PREDICTION_CONTROL_READ_FAILED'},502);
  }
};
export const config={path:'/api/portal-prediction-intelligence'};
