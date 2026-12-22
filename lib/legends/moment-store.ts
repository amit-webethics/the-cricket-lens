import {database} from '../cms/db';
import {momentSchema,type MomentEntry,type MomentSummary} from './moment-schema';
function entry(row:any):MomentEntry{return {...row.data,id:row.id,slug:row.slug,status:row.status,revision:row.revision,updatedAt:new Date(row.updated_at).toISOString(),publishedAt:row.published_at?new Date(row.published_at).toISOString():null};}
export function createMomentStore(sql:ReturnType<typeof database>){
 async function list(){return sql`SELECT id,slug,status,revision,updated_at,data->>'title' AS title,data->>'year' AS year,data->>'kind' AS kind FROM cms_moments ORDER BY updated_at DESC,title`;}
 async function get(id:string){const rows=await sql`SELECT * FROM cms_moments WHERE id=${id} LIMIT 1`;return rows.length?entry(rows[0]):null;}
 async function published(slug:string){const rows=await sql`SELECT * FROM cms_moments WHERE slug=${slug} AND status='published' LIMIT 1`;return rows.length?entry(rows[0]):null;}
 async function summaries():Promise<MomentSummary[]>{
   const rows=await sql`SELECT slug,updated_at,jsonb_build_object('title',data->'title','year',data->'year','kind',data->'kind','teams',data->'teams','subject',data->'subject','venue',data->'venue','summary',data->'summary','stat',data->'stat','statLabel',data->'statLabel','cover',data->'cover') AS data FROM cms_moments WHERE status='published' ORDER BY updated_at DESC`;
   return rows.map(row=>({...row.data,slug:row.slug,updatedAt:new Date(row.updated_at).toISOString()}));
 }
 async function save(raw:unknown,id?:string,revision?:number){
   const data=momentSchema.parse(raw);
   const rows=id?await sql`WITH previous AS MATERIALIZED (SELECT id,slug,status FROM cms_moments WHERE id=${id} AND revision=${revision??0} FOR UPDATE)
   UPDATE cms_moments AS m SET slug=${data.slug},status=${data.status},data=${sql.json(data)},revision=m.revision+1,updated_at=now(),published_at=CASE WHEN ${data.status}='published' THEN COALESCE(m.published_at,now()) ELSE m.published_at END
   FROM previous WHERE m.id=previous.id AND m.revision=${revision??0} RETURNING m.*,previous.slug AS previous_slug,previous.status AS previous_status`:await sql`INSERT INTO cms_moments(slug,status,data,published_at) VALUES(${data.slug},${data.status},${sql.json(data)},CASE WHEN ${data.status}='published' THEN now() ELSE NULL END) RETURNING *`;
   if(!rows.length)throw new Error('EDIT_CONFLICT');const row=rows[0];return {item:entry(row),previousPublic:row.previous_status==='published'?String(row.previous_slug):null};
 }
 async function remove(id:string,revision:number){const rows=await sql`DELETE FROM cms_moments WHERE id=${id} AND revision=${revision} AND status<>'published' RETURNING slug`;if(!rows.length)throw new Error('EDIT_CONFLICT');return String(rows[0].slug);}
 return {list,get,published,summaries,save,remove};
}
export const momentStore=()=>createMomentStore(database());
