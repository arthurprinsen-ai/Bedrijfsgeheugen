const formatWindow = 'EDITORIAL_IMAGE_WINDOW';
const unverified = () => ({state:'SOURCE_UNAVAILABLE'});

// Keep the existing day decision as the serialization point for company
// copy experiments and format selection. This assigns no publication right.
export async function chooseCompanyEditorialWindow(sql,runDate,candidate) {
  return sql.begin(async tx=>{
    const [day]=await tx.unsafe(
      "select state,decision,public.powerhouse_jsonb_object_v1(learning_evidence)->'linkedin_image_format_window' as reserved from public.powerhouse_channel_decisions where run_date=$1::date and channel='linkedin_company' for update",
      [runDate]
    );
    if(day?.state!=='decided'||day.decision!=='publish')return unverified();
    const reservation=candidate?{source_id:candidate.source_id,media_sha256:candidate.media_sha256}:null;
    if(day.reserved) {
      return day.reserved.source_id===reservation?.source_id&&day.reserved.media_sha256===reservation?.media_sha256
        ?{state:formatWindow,assignment:reservation}:unverified();
    }
    if(!reservation) {
      const [legacy]=await tx.unsafe("select public.bg_social_lus_cyclus('linkedin_company',$1::date) as result",[runDate]);
      return legacy?.result||unverified();
    }
    const [evaluation]=await tx.unsafe('select public.bg_social_lus_beoordelen($1::date) as result',[runDate]);
    const [active]=await tx.unsafe(
      "select experiment_id,recipe->>'dimensie' as dimensie,recipe->>'waarde' as waarde,recipe->>'instructie' as instructie from public.social_experiments where tenant_id='bedrijfsgeheugen' and status='ACTIVE' and recipe->>'soort'='linkedin_lus' and recipe->>'kanaal'='linkedin_company' order by started_at desc,experiment_id limit 1",[]
    );
    if(active) {
      return {state:'EXPERIMENT_LOOPT',...active,beoordeeld:evaluation?.result};
    }
    await tx.unsafe(
      "update public.powerhouse_channel_decisions set learning_evidence=public.powerhouse_jsonb_object_v1(learning_evidence)||jsonb_build_object('linkedin_image_format_window',$2::jsonb) where run_date=$1::date and channel='linkedin_company' and state='decided' and decision='publish'",
      [runDate,JSON.stringify(reservation)]
    );
    return {state:formatWindow,assignment:reservation,beoordeeld:evaluation?.result};
  });
}
