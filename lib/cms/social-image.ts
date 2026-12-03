import sharp from 'sharp';
import {SOCIAL_IMAGE_HEIGHT, SOCIAL_IMAGE_WIDTH} from '../seo';

export function renderSocialImage(bytes: Buffer) {
  const background = '#142a33';
  return sharp(bytes, {limitInputPixels: 40_000_000})
    .autoOrient()
    .resize(SOCIAL_IMAGE_WIDTH, SOCIAL_IMAGE_HEIGHT, {fit:'contain', background})
    .flatten({background})
    .jpeg({quality:84})
    .toBuffer();
}
