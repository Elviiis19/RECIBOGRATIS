import { useEffect, useRef, useState } from 'react';

interface AdSenseProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal';
  className?: string;
  layoutKey?: string;
  responsive?: boolean;
  label?: string;
}

export function AdSense({
  slot = '9970959984',
  format = 'auto',
  className = '',
  layoutKey,
  responsive = true,
  label = 'Publicidade'
}: AdSenseProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const isRequestedRef = useRef(false);
  const [isUnfilled, setIsUnfilled] = useState(false);

  const INVALID_SLOTS = ['1234567890', '0987654321', '9876543210', ''];
  const effectiveSlot = slot && !INVALID_SLOTS.includes(slot) ? slot : '9970959984';

  useEffect(() => {
    // Evita chamadas duplicadas no React 18 e previne erros em nós já preenchidos
    if (isRequestedRef.current) return;
    const insElement = insRef.current;
    if (!insElement) return;

    if (insElement.getAttribute('data-adsbygoogle-status') === 'done') {
      return;
    }

    const loadAd = () => {
      try {
        if (typeof window !== 'undefined') {
          (window as any).adsbygoogle = (window as any).adsbygoogle || [];
          (window as any).adsbygoogle.push({});
          isRequestedRef.current = true;
        }
      } catch (error) {
        // Ignora silenciosamente erros comuns de recarregamento em SPAs
      }
    };

    // Pequeno delay para garantir montagem correta no DOM após renderização do React
    const timer = setTimeout(loadAd, 150);
    // Sem anúncio (ex.: cookies recusados): colapsa o espaço em vez de caixa vazia
    const checkTimer = setTimeout(() => {
      const status = insElement.getAttribute('data-ad-status');
      if (status === 'unfilled' || insElement.offsetHeight === 0) {
        setIsUnfilled(true);
      }
    }, 3000);
    return () => { clearTimeout(timer); clearTimeout(checkTimer); };
  }, [effectiveSlot]);

  return (
    <div 
      ref={containerRef}
      className={`w-full flex flex-col items-center justify-center my-6 overflow-hidden print:hidden ${isUnfilled ? 'hidden' : ''} ${className}`}
    >
      {label && (
        <span className="text-[10px] text-gray-400 uppercase tracking-wider mb-1.5 block select-none">
          {label}
        </span>
      )}
      <div className="w-full flex justify-center py-2 min-h-[100px] sm:min-h-[250px]">
        <ins
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block', minWidth: '250px', width: '100%', textAlign: 'center' }}
          data-ad-client="ca-pub-4064231456386943"
          data-ad-slot={effectiveSlot}
          data-ad-format={format}
          {...(responsive ? { 'data-full-width-responsive': 'true' } : {})}
          {...(layoutKey ? { 'data-ad-layout-key': layoutKey } : {})}
        ></ins>
      </div>
    </div>
  );
}

export default AdSense;
