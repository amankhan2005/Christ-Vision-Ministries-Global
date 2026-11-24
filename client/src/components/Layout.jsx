import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Header } from './Header.jsx';
import { Footer } from './Footer.jsx';
import { Loader } from './Loader.jsx';
import { Announcement } from './Announcement.jsx';
import { startParallax, startReveal } from '../motion/motion.js';

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) { el.scrollIntoView(); return; }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function Layout({ showLoader }) {
  useEffect(() => {
    const stopReveal = startReveal();
    const stopParallax = startParallax();
    return () => { stopReveal(); stopParallax(); };
  }, []);
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      {showLoader && <Loader />}
      <ScrollManager />
      <Header />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div style={{ minHeight: '100svh', background: 'var(--deep)' }} />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <Announcement />
    </>
  );
}
