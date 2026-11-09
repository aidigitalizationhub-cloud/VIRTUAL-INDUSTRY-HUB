import React, { useState } from 'react';
import { responsiveImageSources } from '../lib/responsiveImages';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({ fallbackSrc = '/image-fallback.svg', onError, src, srcSet, sizes, loading = 'lazy', decoding = 'async', ...props }) => {
  const [failedSrc, setFailedSrc] = useState<string | undefined>();
  const currentSrc = !src || failedSrc === src ? fallbackSrc : src;
  const sources = currentSrc === src ? srcSet || responsiveImageSources(src) : undefined;

  return (
    <img
      {...props}
      src={currentSrc}
      srcSet={sources}
      sizes={sources ? sizes || '100vw' : undefined}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        if (currentSrc !== fallbackSrc) setFailedSrc(src);
        onError?.(event);
      }}
    />
  );
};

export default ImageWithFallback;
