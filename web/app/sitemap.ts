import type { MetadataRoute } from 'next';
import { publicationOrigin, publicPaths } from '../publication.mjs';
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicationOrigin();
  return origin ? publicPaths.map((route) => ({ url: origin + route })) : [];
}
