'use client';

import { forwardRef } from 'react';
import { mediaImageUrl } from '@/lib/media';

/*
 * Full-screen feed media that never crops.
 *
 * Phones: the media fills the slide with object-contain, so the whole picture or
 * video is always visible. Any empty space around it shows a soft blurred copy
 * of the image (or black for video) instead of hard bars.
 * Desktop (md+): the media sizes to its natural aspect, capped to the viewport,
 * so the frame hugs it.
 *
 * Plain <img> on purpose: next/image would re-encode the upload (quality 75 by
 * default), which is where the visible quality loss came from. Cloudinary
 * already serves an optimised file at its best automatic quality.
 */

const MEDIA_CLASS =
    'relative z-10 block w-full h-full object-contain md:w-auto md:h-auto md:max-h-[92vh] md:max-w-[88vw] md:rounded-2xl md:shadow-xl';

export function FeedImage({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
    return (
        <div className="w-full h-full relative flex items-center justify-center overflow-hidden md:overflow-visible md:w-auto md:h-auto">
            {/* Blurred fill behind the picture on phones. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={mediaImageUrl(src, 96)}
                alt=""
                aria-hidden
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-50 md:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={mediaImageUrl(src)}
                alt={alt}
                loading={priority ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                className={MEDIA_CLASS}
            />
        </div>
    );
}

export const FeedVideo = forwardRef<HTMLVideoElement, { src: string; className?: string }>(function FeedVideo({ src, className = '' }, ref) {
    return (
        <video
            ref={ref}
            src={src}
            className={`${MEDIA_CLASS} bg-black ${className}`}
            loop
            playsInline
            preload="metadata"
        />
    );
});

/** One image inside a carousel slide: whole image visible, blurred fill around it. */
export function CarouselImage({ src, alt }: { src: string; alt: string }) {
    return (
        <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaImageUrl(src, 96)} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-50" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaImageUrl(src)} alt={alt} loading="lazy" decoding="async" draggable={false} className="relative z-10 w-full h-full object-contain" />
        </div>
    );
}
