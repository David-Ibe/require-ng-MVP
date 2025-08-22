import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export const useScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    // Force scroll to top immediately
    window.scrollTo(0, 0);
    
    // Also try scrolling the document element
    if (document.documentElement) {
      document.documentElement.scrollTop = 0;
    }
    
    // And the body element
    if (document.body) {
      document.body.scrollTop = 0;
    }
  }, [pathname]);
};
