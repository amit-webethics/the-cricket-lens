import {z} from 'zod';
import {blockSchema,imageSchema,type LegendImage} from './schema';
const url=z.string().trim().url().refine(value=>value.startsWith('https://'),'Use an HTTPS source URL');
const short=z.string().trim().min(1).max(250);
export const momentSchema=z.object({
  slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  title:z.string().trim().min(1).max(160),
  subtitle:z.string().trim().max(220).default(''),
  status:z.enum(['draft','published','archived']).default('draft'),
  verified:z.boolean().default(false),
  year:z.number().int().min(1700).max(2100),date:z.string().trim().max(100).default(''),
  venue:short,kind:z.enum(['Historic match','Individual brilliance']),
  teams:z.array(short).min(1).max(12),subject:short,
  summary:z.string().trim().min(1).max(500),stat:z.string().trim().max(50).default(''),statLabel:z.string().trim().max(100).default(''),
  introduction:z.string().trim().min(1).max(1500),cover:imageSchema.nullable().default(null),
  blocks:z.array(blockSchema).max(60).default([]),
  facts:z.array(z.object({label:short,value:z.string().trim().min(1).max(500),sourceUrl:url})).max(50).default([]),
  turningPoints:z.array(z.object({label:short,description:z.string().trim().min(1).max(4000),sourceUrl:url})).max(50).default([]),
  sources:z.array(z.object({label:short,url})).max(50).default([]),
  seoTitle:z.string().trim().max(70).default(''),seoDescription:z.string().trim().max(180).default(''),
  mediaNotes:z.array(z.string().trim().max(5000)).max(40).default([])
}).superRefine((value,ctx)=>{
  if(value.status!=='published')return;
  if(!value.verified)ctx.addIssue({code:'custom',path:['verified'],message:'Review the facts and sources before publishing'});
  if(!value.sources.length)ctx.addIssue({code:'custom',path:['sources'],message:'Add at least one reference'});
  if(!value.blocks.some(b=>b.type==='story'&&b.body.length))ctx.addIssue({code:'custom',path:['blocks'],message:'Include at least one story block'});
  const check=(image:LegendImage|null,path:(string|number)[])=>{if(image&&(!image.rightsConfirmed||!image.rights.trim()||!image.credit.trim()))ctx.addIssue({code:'custom',path,message:'Confirm rights and credit for every image'});};
  check(value.cover,['cover']);value.blocks.forEach((b,i)=>b.images.forEach((image,j)=>check(image,['blocks',i,'images',j])));
});
export type Moment=z.infer<typeof momentSchema>;
export type MomentEntry=Moment&{id:string;revision:number;updatedAt:string;publishedAt:string|null};
export type MomentSummary=Pick<Moment,'slug'|'title'|'year'|'kind'|'teams'|'subject'|'venue'|'summary'|'stat'|'statLabel'|'cover'>&{updatedAt:string};
export const momentCacheTag=(slug:string)=>'cms:moment:'+slug;
