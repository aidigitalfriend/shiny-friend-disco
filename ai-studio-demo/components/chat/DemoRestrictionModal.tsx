'use client';

import { XMarkIcon } from '@heroicons/react/24/outline';

interface DemoRestrictionModalProps {
  isOpen: boolean;
  onClose: () => void;
  feature: string;
  description: string;
  icon?: React.ReactNode;
}

export default function DemoRestrictionModal({
  isOpen,
  onClose,
  feature,
  description,
  icon,
}: DemoRestrictionModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-400 dark:bg-black/60 backdrop-blur-sm">
      <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-8 max-w-md w-full mx-4 border border-gray-700 shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          title="Close"
          aria-label="Close modal"
        >
          <XMarkIcon className="w-6 h-6" />
        </button>

        <div className="text-center">
          {icon && (
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
              {icon}
            </div>
          )}

          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
            🚫 {feature}
          </h2>

          <p className="text-gray-300 mb-6 leading-relaxed">
            {description}
          </p>

          <p className="text-gray-300 mb-8">
            Visit{' '}
            <a
              href="https://www.onelastai.co"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-400 hover:text-blue-300 underline font-semibold"
            >
              www.onelastai.co
            </a>{' '}
            and sign up for full access.
          </p>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl border border-gray-600 text-gray-300 hover:bg-gray-700 transition-all"
            >
              Got it
            </button>
            <a
              href="https://www.onelastai.co"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 px-4 py-3 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-slate-900 dark:text-white font-semibold hover:from-purple-600 hover:to-pink-600 transition-all text-center"
            >
              Sign Up Free 🚀
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
