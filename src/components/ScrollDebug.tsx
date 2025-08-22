import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollDebug = () => {
  const { pathname } = useLocation();
  const [scrollPosition, setScrollPosition] = useState(0);

  useEffect(() => {
    const updateScrollPosition = () => {
      setScrollPosition(window.pageYOffset);
    };

    window.addEventListener('scroll', updateScrollPosition);
    updateScrollPosition(); // Initial call

    return () => window.removeEventListener('scroll', updateScrollPosition);
  }, []);

  useEffect(() => {
    console.log(`Route changed to: ${pathname}, Scroll position: ${scrollPosition}`);
  }, [pathname, scrollPosition]);

  // Only show in development
  if (import.meta.env.PROD) return null;

  return (
    <div 
      style={{
        position: 'fixed',
        top: '10px',
        right: '10px',
        background: 'rgba(0,0,0,0.8)',
        color: 'white',
        padding: '10px',
        borderRadius: '5px',
        fontSize: '12px',
        zIndex: 9999,
        fontFamily: 'monospace'
      }}
    >
      <div>Route: {pathname}</div>
      <div>Scroll: {scrollPosition}px</div>
    </div>
  );
};

export default ScrollDebug;
