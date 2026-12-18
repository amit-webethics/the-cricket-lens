import {database} from '../cms/db';
import {legendSchema, type Legend, type LegendEntry, type LegendSummary, type Collection} from './schema';

function entry(row:any): LegendEntry {
  return {...row.data,id:row.id,revision:row.revision,status:row.status,collection:row.collection,slug:row.slug,
    updatedAt:new Date(row.updated_at).toISOString(),publishedAt:row.published_at?new Date(row.published_at).toISOString():null};
}
export async function listLegends(){
  const sql=database();return sql`SELECT id,slug,collection,status,revision,updated_at,data->>'name' AS name,data->>'title' AS title
    FROM cms_legends ORDER BY updated_at DESC`;
}
export async function getLegend(id:string):Promise<LegendEntry|null>{
  const sql=database();const rows=await sql`SELECT * FROM cms_legends WHERE id=${id} LIMIT 1`;
  return rows.length?entry(rows[0]):null;
}
export async function publicLegendSummaries():Promise<LegendSummary[]> {
  const sql=database();
  const rows=await sql`SELECT slug,collection,updated_at,jsonb_build_object(
    'title',data->'title','name',data->'name','country',data->'country','era',data->'era','careerSpan',data->'careerSpan',
    'role',data->'role','gender',data->'gender','subtitle',data->'subtitle','portrait',data->'portrait','cover',data->'cover','featured',data->'featured'
  ) AS data FROM cms_legends WHERE status='published' ORDER BY COALESCE((data->>'featured')::boolean,false) DESC,published_at DESC`;
  return rows.map(row=>({...row.data,slug:row.slug,collection:row.collection,updatedAt:new Date(row.updated_at).toISOString()}));
}
export async function findPublicLegend(collection:Collection,slug:string):Promise<LegendEntry|null>{
  const sql=database();const rows=await sql`SELECT * FROM cms_legends WHERE collection=${collection} AND slug=${slug} AND status='published' LIMIT 1`;
  return rows.length?entry(rows[0]):null;
}
export async function saveLegend(raw:unknown,id?:string,revision?:number):Promise<{item:LegendEntry;previousPublic:{collection:Collection;slug:string}|null}>{
  const data:Legend=legendSchema.parse(raw);
  const sql=database();
  const rows=id?await sql`WITH previous AS MATERIALIZED (
    SELECT id,status,collection,slug FROM cms_legends WHERE id=${id} AND revision=${revision??0} FOR UPDATE
  )
  UPDATE cms_legends AS l SET slug=${data.slug},collection=${data.collection},status=${data.status},data=${sql.json(data)},revision=l.revision+1,updated_at=now(),
    published_at=CASE WHEN ${data.status}='published' THEN COALESCE(l.published_at,now()) ELSE l.published_at END
    FROM previous WHERE l.id=previous.id AND l.revision=${revision??0}
    RETURNING l.*,previous.status AS previous_status,previous.collection AS previous_collection,previous.slug AS previous_slug`:await sql`INSERT INTO cms_legends(slug,collection,status,data,published_at) VALUES(${data.slug},${data.collection},${data.status},${sql.json(data)},CASE WHEN ${data.status}='published' THEN now() ELSE NULL END) RETURNING *`;
  if(!rows.length) throw new Error('EDIT_CONFLICT');
  const row=rows[0];
  return {item:entry(row),previousPublic:row.previous_status==='published'?{collection:row.previous_collection,slug:row.previous_slug}:null};
}
