import {z} from 'zod';
import {database} from '../../../../../lib/cms/db';
import {renderSocialImage} from '../../../../../lib/cms/social-image';
import {SOCIAL_IMAGE_TYPE} from '../../../../../lib/seo';

export const runtime = 'nodejs';

export async function GET(_: Request, {params}: {params: Promise<{id:string}>}) {
  const {id} = await params;
  if (!z.uuid().safeParse(id).success) return new Response('Not found', {status:404});

  try {
    const [media] = await database()`SELECT bytes FROM cms_media WHERE id=${id}`;
    if (!media) return new Response('Not found', {status:404});
    const preview = await renderSocialImage(media.bytes);
    return new Response(new Uint8Array(preview), {
      headers: {
        'Content-Type': SOCIAL_IMAGE_TYPE,
        'Content-Length': String(preview.length),
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Preview image unavailable', {status:503});
  }
}
