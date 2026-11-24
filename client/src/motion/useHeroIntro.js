import { useLayoutEffect, useRef } from 'react';
import { heroIn, loaderState, motionAllowed, prepareHero } from './motion.js';

/** Line-mask headline, staggered fades, Ken Burns and light sweep — after the loader if it is showing. */
export function useHeroIntro(deps = []) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return undefined;
    if (!motionAllowed()) { heroIn(root); return undefined; }
    prepareHero(root);
    let cancel = () => {};
    const off = loaderState.onDone(() => { cancel = heroIn(root); });
    return () => { off(); cancel(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
