import {z} from 'zod';

export const collections = {
  india: {title: 'Gems of Indian Cricket', intro: 'The people who shaped Indian cricket, filled its grounds and inspired generations.'},
  world: {title: 'Gems of World Cricket', intro: 'Across countries and generations, the people who gave the game their heart and soul.'},
} as const;
export const collectionSchema = z.enum(['india','world']);
export type Collection = z.infer<typeof collectionSchema>;
export const eras = ['Before 1950','1950–1969','1970–1989','1990–2009','2010 onwards'] as const;
const sourceUrl = z.string().trim().url().refine(value => value.startsWith('https://'), 'Use an HTTPS source URL');
const mediaUrl = z.string().trim().max(1500).refine(value => /^https:\/\/[^\s]+$/i.test(value) || /^\/api\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/?$/i.test(value), 'Select library media or enter a valid HTTPS URL');
export const imageSchema = z.object({
  url: mediaUrl, alt: z.string().trim().min(1).max(250), caption: z.string().trim().max(500).default(''),
  credit: z.string().trim().max(250).default(''), rights: z.string().trim().max(500).default(''), rightsConfirmed: z.boolean().default(false),
});
export type LegendImage = z.infer<typeof imageSchema>;
const text = z.string().trim().max(20000);
export const blockSchema = z.object({
  type: z.enum(['story','milestone','moment','gallery','quote','legacy']),
  heading: z.string().trim().min(1).max(150),
  date: z.string().trim().max(80).default(''),
  body: z.array(text.min(1)).max(40).default([]),
  layout: z.enum(['full','left','right','gallery']).default('full'),
  images: z.array(imageSchema).max(8).default([]),
  sourceUrl: sourceUrl.optional(),
}).superRefine((value, ctx)=>{
  if(value.type==='gallery' && value.images.length===0) ctx.addIssue({code:'custom',path:['images'],message:'Add at least one gallery image'});
  if(value.type!=='gallery' && value.body.length===0) ctx.addIssue({code:'custom',path:['body'],message:'Add content'});
  if(value.type==='milestone' && !value.date) ctx.addIssue({code:'custom',path:['date'],message:'Add a milestone date or era'});
  if(value.type==='quote' && !value.sourceUrl) ctx.addIssue({code:'custom',path:['sourceUrl'],message:'Add a source for the quotation'});
});
export type LegendBlock = z.infer<typeof blockSchema>;
const nonNegative = z.number().int().nonnegative().nullable().default(null);
const average = z.number().finite().nonnegative().nullable().default(null);
export const statisticsSchema = z.object({
  format: z.enum(['Test','ODI','T20I','First-class','List A','Domestic T20']),
  matches: nonNegative, runs: nonNegative, highestScore: z.string().trim().max(20).default(''),
  battingAverage: average, centuries: nonNegative, fifties: nonNegative, wickets: nonNegative,
  bowlingAverage: average, bestBowling: z.string().trim().max(20).default(''),
  fiveWicketHauls: nonNegative, catches: nonNegative, sourceUrl,
});
export type LegendStatistics = z.infer<typeof statisticsSchema>;
const achievementSchema = z.object({title:z.string().trim().min(1).max(160),year:z.string().trim().max(40).default(''),description:text.min(1),sourceUrl});
export const legendSchema = z.object({
  title:z.string().trim().min(1).max(160), slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  status:z.enum(['draft','published','archived']).default('draft'), collection:collectionSchema,
  name:z.string().trim().min(1).max(100), country:z.string().trim().min(1).max(100),
  era:z.enum(eras), careerSpan:z.string().trim().max(80).default(''), role:z.string().trim().max(100).default(''),
  gender:z.enum(['men','women','other']).default('men'), subtitle:z.string().trim().max(220).default(''),
  introduction:z.string().trim().min(1).max(1000), portrait:imageSchema.nullable().default(null),
  cover:imageSchema.nullable().default(null), featured:z.boolean().default(false),
  blocks:z.array(blockSchema).max(60).default([]),
  statistics:z.array(statisticsSchema).max(6).default([]),
  achievements:z.array(achievementSchema).max(50).default([]),
  sources:z.array(z.object({label:z.string().trim().min(1).max(160),url:sourceUrl})).max(50).default([]),
  seoTitle:z.string().trim().max(70).default(''), seoDescription:z.string().trim().max(180).default(''),
  verified:z.boolean().default(false),
}).superRefine((value,ctx)=>{
  if(new Set(value.statistics.map(s=>s.format)).size!==value.statistics.length) ctx.addIssue({code:'custom',path:['statistics'],message:'Use each format only once'});
  if(value.status!=='published') return;
  if(!value.verified) ctx.addIssue({code:'custom',path:['verified'],message:'Review the facts and sources before publishing'});
  if(!value.sources.length) ctx.addIssue({code:'custom',path:['sources'],message:'Add at least one reference'});
  if(!value.blocks.some(b=>b.type==='story' && b.body.length)) ctx.addIssue({code:'custom',path:['blocks'],message:'Include at least one story block'});
  const check = (image:LegendImage|null, path:(string|number)[])=>{
    if(image && (!image.rightsConfirmed || !image.rights.trim() || !image.credit.trim())) ctx.addIssue({code:'custom',path,message:'Confirm publication permission, licence details and credit for every image'});
  };
  check(value.cover,['cover']);check(value.portrait,['portrait']);
  value.blocks.forEach((block,i)=>block.images.forEach((img,j)=>check(img,['blocks',i,'images',j])));
});
export type Legend = z.infer<typeof legendSchema>;
export type LegendEntry = Legend & {id:string;revision:number;updatedAt:string;publishedAt:string|null};
export type LegendSummary = Pick<Legend,'title'|'slug'|'collection'|'name'|'country'|'era'|'careerSpan'|'role'|'gender'|'subtitle'|'portrait'|'cover'|'featured'> & {updatedAt:string};
export function legendPath(item:Pick<Legend,'collection'|'slug'>){return '/legends/'+item.collection+'/'+item.slug+'/';}

export function legendCacheTag(item:Pick<Legend,'collection'|'slug'>){return 'cms:legend:'+item.collection+':'+item.slug;}
