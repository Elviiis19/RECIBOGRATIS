import React from 'react';
import { AdSense } from './AdSense';

interface AdSenseBlockProps {
  slot?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | string;
  className?: string;
}

export const AdSenseBlock: React.FC<AdSenseBlockProps> = ({
  slot = '9970959984',
  format = 'auto',
  className = ''
}) => {
  // Se o slot passado for um placeholder antigo ("1234567890", etc), usa o slot verificado oficial
  const safeSlot = (!slot || slot === '1234567890' || slot === '0987654321' || slot === '9876543210' || slot.includes('intro') || slot.includes('faq')) 
    ? '9970959984' 
    : slot;

  return (
    <AdSense 
      slot={safeSlot} 
      format={(format as any) || 'auto'} 
      className={className} 
    />
  );
};

export default AdSenseBlock;
