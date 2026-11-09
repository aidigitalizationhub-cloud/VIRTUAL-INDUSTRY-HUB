/** Resize only a provider whose URL transformation contract is known. Never alter signed URLs. */
export const responsiveImageSources = (src: string | undefined): string | undefined => {
  if (!src) return undefined;
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.hostname !== 'images.unsplash.com') return undefined;
    return [480, 768, 1280, 1920].map((width) => {
      const variant = new URL(url);
      variant.searchParams.set('w', String(width));
      return `${variant.href} ${width}w`;
    }).join(', ');
  } catch { return undefined; }
};
