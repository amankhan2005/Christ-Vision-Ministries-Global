import { useLayoutEffect, useRef, useState } from 'react';
import emblem224 from '../assets/cvm-emblem-224.webp';
import { runLoader } from '../motion/motion.js';

/** The design's opening loader (emblem, name, gold progress rule). */
export function Loader() {
  const ref = useRef(null);
  const [gone, setGone] = useState(false);
  useLayoutEffect(() => runLoader(ref.current, () => setGone(true)), []);
  if (gone) return null;
  return (
    <div className="loader" ref={ref} aria-hidden="true">
      <div className="loader-mark" data-loader-mark="">
        <img src={emblem224} alt="" width="112" height="112" />
        <div className="loader-name">Christ Vision Ministries Global</div>
      </div>
      <div className="loader-track"><div className="loader-bar" data-loader-bar="" /></div>
    </div>
  );
}
