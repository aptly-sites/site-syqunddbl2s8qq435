import {onRequest as renderProfile} from './renderer.mjs';
const PROFILE='/meet-the-team/david-pruitt';
const LEGACY_SERVICES='/property-management-services';
const ORIGIN='https://www.thepruittteam.com';

export async function restoredPages(context, renderCurrent) {
 const url=new URL(context.request.url);
 const path=url.pathname.replace(/\/$/,'');
 if(path===PROFILE) return renderProfile(context);
 if(path===LEGACY_SERVICES) {
  // Reuse the latest production Owners page, including its interactive forms.
  url.pathname='/owners';
  return renderCurrent({...context,request:new Request(url,context.request)});
 }
 const response=await renderCurrent(context);
 if(context.request.method!=='GET'||response.status!==200)return response;
 if(path==='/about') {
  return new HTMLRewriter().on('a[href="mailto:David@thePRUITTteam.com"]', {element(element) {
   element.after(`<a class="team-source" href="${PROFILE}">Read David’s full profile →</a>`,{html:true});
  }}).transform(response);
 }
 if(path==='/sitemap.xml') {
  const xml=await response.text();
  if(xml.includes(ORIGIN+PROFILE))return new Response(xml,response);
  const headers=new Headers(response.headers);headers.delete('content-length');headers.delete('etag');
  return new Response(xml.replace('</urlset>',`<url><loc>${ORIGIN}${PROFILE}</loc></url></urlset>`),{status:response.status,headers});
 }
 if(path==='/sitemap')return new HTMLRewriter().on('a[href="/about"]',{element(element){
  element.after(`<a href="${PROFILE}">David Pruitt →</a>`,{html:true});
 }}).transform(response);
 return response;
}
