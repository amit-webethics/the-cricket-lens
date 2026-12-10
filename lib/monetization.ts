// Any site monetisation (including sponsorship or affiliate advertising) must use this flag.
export function monetizationEnabled(value=process.env.SITE_MONETIZATION_ENABLED){return value?.trim().toLowerCase()==='true'}
export function eligibleGettyEmbed(code:unknown,confirmed:unknown,monetized=monetizationEnabled()):string{
 return !monetized&&confirmed===true&&typeof code==='string'?code:'';
}
