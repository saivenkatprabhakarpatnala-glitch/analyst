import React from 'react';
import { Certification } from '../types';

type CertificationImageProps = {
  cert: Pick<Certification, 'title' | 'issuer' | 'date' | 'badgeUrl'>;
  className?: string;
  mediaClassName?: string;
};

const CertificationFallback: React.FC<{
  cert: CertificationImageProps['cert'];
}> = ({ cert }) => (
  <div
    className="absolute inset-0 flex flex-col justify-between p-6"
    style={{ background: 'linear-gradient(135deg, #0d1b3e 0%, #0a1628 60%, #0d1b3e 100%)' }}
  >
    {/* Top row */}
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-[8px] font-black uppercase tracking-[0.5em] text-blue-400 mb-1">Certificate</p>
        <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-white/40">{cert.date || 'Issued'}</p>
      </div>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-500/30 bg-blue-600/15">
        <svg className="h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M9 12l2 2 4-4" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
        </svg>
      </div>
    </div>

    {/* Bottom: title + issuer */}
    <div>
      <h4 className="text-white font-black text-sm leading-snug mb-2 line-clamp-2">
        {cert.title || 'Certification'}
      </h4>
      <p className="text-[9px] font-black uppercase tracking-[0.4em] text-blue-400">
        {cert.issuer || 'Issuing Organization'}
      </p>
      <div className="mt-3 h-1 w-full rounded-full bg-gradient-to-r from-blue-600 via-sky-400 to-transparent opacity-60" />
    </div>
  </div>
);

const CertificationImage: React.FC<CertificationImageProps> = ({
  cert,
  className = 'absolute inset-0',
  mediaClassName = '',
}) => {
  const [imageFailed, setImageFailed] = React.useState(false);
  const imageUrl = cert.badgeUrl?.trim();

  React.useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <div className={`overflow-hidden bg-[#0a0f1e] ${className}`}>
      {imageUrl && !imageFailed ? (
        <img
          src={imageUrl}
          alt={cert.title || 'Certification'}
          referrerPolicy="no-referrer"
          onError={() => setImageFailed(true)}
          className={`h-full w-full object-cover ${mediaClassName}`}
        />
      ) : (
        <CertificationFallback cert={cert} />
      )}
    </div>
  );
};

export default CertificationImage;
