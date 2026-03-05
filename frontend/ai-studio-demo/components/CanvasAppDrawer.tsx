'use client';

import React from 'react';
import CanvasMode from '../canvas-build/CanvasMode';

interface CanvasAppDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

const CanvasAppDrawer: React.FC<CanvasAppDrawerProps> = ({ isOpen, onClose }) => {
  return (
    <CanvasMode
      isOpen={isOpen}
      onClose={onClose}
      theme="neural"
    />
  );
};

export default CanvasAppDrawer;
