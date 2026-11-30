import React, { useState } from 'react';
import { responsiveImageSources } from '../lib/responsiveImages';

interface ImageWithFallbackProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

const ImageWithFallback: React.FC<ImageWithFallbackProps> = ({ fallbackSrc = '/image-fallback.svg', onError, src, srcSet, sizes, loading = 'lazy', decoding = 'async', ...props }) => {
  const [failedSrc, setFailedSrc] = useState<string | undefined>();
  const primary = src?.trim() || undefined;
  const fallback = fallbackSrc?.trim() || '/image-fallback.svg';
  const usingPrimary = Boolean(primary && failedSrc !== primary);
  const currentSrc = usingPrimary ? primary : fallback;
  const sources = usingPrimary ? srcSet?.trim() || responsiveImageSources(primary) : undefined;

  return (
    <img
      {...props}
      src={currentSrc}
      srcSet={sources}
      sizes={sources ? sizes || '100vw' : undefined}
      loading={loading}
      decoding={decoding}
      onError={(event) => {
        if (usingPrimary) setFailedSrc(primary);
        onError?.(event);
      }}
    />
  );
};

export default ImageWithFallback;
