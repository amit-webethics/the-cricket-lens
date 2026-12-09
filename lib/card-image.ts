// Only resize images stored in our own media library; leave remote URLs untouched.
export function cardImageUrl(url:string,width:480|640|960=640){return /^\/api\/media\/[0-9a-f-]+\/?$/i.test(url)?url.replace(/\/$/,'')+'/?width='+width:url}
