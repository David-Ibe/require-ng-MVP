import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

const DemoBanner: React.FC = () => {
  const [isVisible, setIsVisible] = React.useState(true);

  if (!isVisible) return null;

  return (
    <div className="bg-yellow-500 text-black px-4 py-3 relative">
      <div className="flex items-center justify-center space-x-2">
        <AlertTriangle className="h-5 w-5" />
        <span className="font-medium">
          🚀 DEMO MODE - This is a demonstration of the Require.ng platform with mock data
        </span>
        <button
          onClick={() => setIsVisible(false)}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 hover:bg-yellow-600 rounded p-1"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

export default DemoBanner;
