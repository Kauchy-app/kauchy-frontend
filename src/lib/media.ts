/**
 * Delivery URLs for uploaded media.
 *
 * Uploads live on Cloudinary at full resolution. We ask Cloudinary for the
 * best automatic quality and a modern format, capped at `width` so phones
 * don't download a 12-megapixel original, and never crop (c_limit only
 * shrinks). Non-Cloudinary URLs are returned unchanged.
 */
export function mediaImageUrl(url: string | null | undefined, width = 2160): string {
    if (!url) return '';
    const marker = '/image/upload/';
    const i = url.indexOf(marker);
    if (i === -1) return url;
    const head = url.slice(0, i + marker.length);
    const tail = url.slice(i + marker.length);
    // Leave URLs that already carry a transformation alone.
    const first = tail.split('/', 1)[0];
    if (/(^|,)(f|q|w|c)_/.test(first)) return url;
    return `${head}f_auto,q_auto:best,c_limit,w_${width}/${tail}`;
}
