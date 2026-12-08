import { useCallback, useEffect, useRef, useState } from 'react';

// Aceeași logică ca script.js de pe site-ul vechi: clase center / left-1 / right-1 ..., săgeți, puncte, tastatură, swipe.
function positionClass(i, current, count) {
  const offset = (i - current + count) % count;
  if (offset === 0) return 'center';
  if (offset === 1) return 'right-1';
  if (offset === 2) return 'right-2';
  if (offset === count - 1) return 'left-1';
  if (offset === count - 2) return 'left-2';
  return 'hidden';
}

export default function Carousel({ photos }) {
  const count = photos.length;
  const [current, setCurrent] = useState(0);
  const animating = useRef(false);

  const go = useCallback(
    (index) => {
      if (animating.current) return;
      animating.current = true;
      setCurrent(((index % count) + count) % count);
      setTimeout(() => {
        animating.current = false;
      }, 800);
    },
    [count],
  );

  const currentRef = useRef(current);
  currentRef.current = current;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft') go(currentRef.current - 1);
      else if (e.key === 'ArrowRight') go(currentRef.current + 1);
    };
    let startX = 0;
    const onStart = (e) => {
      startX = e.changedTouches[0].screenX;
    };
    const onEnd = (e) => {
      const diff = startX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 50) go(currentRef.current + (diff > 0 ? 1 : -1));
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('touchstart', onStart);
    document.addEventListener('touchend', onEnd);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('touchstart', onStart);
      document.removeEventListener('touchend', onEnd);
    };
  }, [go]);

  return (
    <>
      <div className="carousel-container">
        <button className="nav-arrow left" onClick={() => go(current - 1)}>‹</button>
        <div className="carousel-track">
          {photos.map((src, i) => (
            <div key={src} className={`card ${positionClass(i, current, count)}`} data-index={i} onClick={() => go(i)}>
              <img src={encodeURI(`/${src}`)} alt={`Team Member ${i + 1}`} />
            </div>
          ))}
        </div>
        <button className="nav-arrow right" onClick={() => go(current + 1)}>›</button>
      </div>

      <div className="dots">
        {photos.map((src, i) => (
          <div key={src} className={`dot${i === current ? ' active' : ''}`} data-index={i} onClick={() => go(i)}></div>
        ))}
      </div>
    </>
  );
}
