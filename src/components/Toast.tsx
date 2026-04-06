import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface Props {
  message: string;
  type: 'error' | 'success' | 'info';
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: Props) {
  useEffect(() => {
    const t = setTimeout(onClose, 4000);
    return () => clearTimeout(t);
  }, [onClose]);

  const bg =
    type === 'error'
      ? 'bg-red-50 border-red-200 text-red-800'
      : type === 'success'
      ? 'bg-green-50 border-green-200 text-green-800'
      : 'bg-blue-50 border-blue-200 text-blue-800';

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium max-w-sm ${bg}`}
    >
      <span>{message}</span>
      <button onClick={onClose} className="ml-auto flex-shrink-0 opacity-70 hover:opacity-100">
        <X size={14} />
      </button>
    </div>
  );
}
