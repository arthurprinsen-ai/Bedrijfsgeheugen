/** Classify evidence for existing Portal V2 readback; this never changes HTTP success,
 * disables provider security, follows challenge URLs, or authorizes any request.
 */
export const PORTAL_BROWSER_SECURITY_CHALLENGE_VERSION='portal-browser-security-challenge-v1';

export function classifyPortalBrowserReadback({status,html=''}={}){
 const code=Number(status);
 if(!Number.isInteger(code)||code<100||code>599)return 'INVALID_HTTP_STATUS';
 const body=String(html||'');
 if(code===403 && /we are verifying your connection\.?/i.test(body)
     && /security by[\s\S]*?netlify/i.test(body))
   return 'NETLIFY_SECURITY_CHALLENGE';
 return code<400?'HTTP_OK':'HTTP_ERROR';
}

/** Preserve the response gate and emit only bounded, non-secret diagnostic fields.
 * Never follow challenge links, retry denied requests or print response HTML.
 */
export async function requirePortalReadbackResponse(response,label){
 const status=response?.status?.();
 if(Number.isInteger(status)&&status>=200&&status<400)return response;
 let html='';let requestId='unavailable';
 if(response){
  if(status===403){try{html=await response.text();}catch{ /* response body unavailable */ }}
  try{const id=await response.headerValue('x-nf-request-id');if(typeof id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(id))requestId=id;}catch{ /* request ID unavailable */ }
 }
 const classification=classifyPortalBrowserReadback({status,html});
 const safeLabel=typeof label==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(label)?label:'portal-route';
 const code=classification==='NETLIFY_SECURITY_CHALLENGE'?'NETLIFY_SECURITY_CHALLENGE_READBACK_BLOCKED':'PORTAL_HTTP_READBACK_BLOCKED';
 const error=new Error(`${code}:${safeLabel}:HTTP${Number.isInteger(status)?status:'UNKNOWN'}:request-id=${requestId}`);
 error.code=code;
 throw error;
}
