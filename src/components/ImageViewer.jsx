import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import cx from './cx.js';

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

// Overlays that want a minimum on-screen size (so tiny detections stay legible)
// need to convert screen pixels into image pixels; the viewer owns that scale.
export const ViewerScaleContext = createContext({ screenPerUnit: null });

/**
 * Zoomable image panel.
 *
 * The old markup capped every preview at a fixed 520px and let the browser
 * letterbox it, which made big rasters unreadable on small screens and tiny on
 * large ones. This panel keeps a responsive viewport (clamped to the window
 * height), fits the image inside it, and adds wheel/button zoom plus drag-to-pan
 * so detected trees can actually be inspected.
 *
 * Props:
 *  src, alt        - image source and alt text
 *  footer          - optional node rendered under the viewport
 *  minHeight       - viewport floor in px (default 320)
 *  maxHeight       - viewport ceiling in px (default 760)
 *  imageWidth/
 *  imageHeight     - natural pixel size of the image; when given, `children` are
 *                    rendered in a layer that tracks the displayed image box,
 *                    so callers can position overlays in image coordinates
 *  children        - overlay nodes (e.g. detection boxes) in that layer
 */
export default function ImageViewer({
  src,
  alt,
  footer,
  minHeight = 320,
  maxHeight = 760,
  imageWidth,
  imageHeight,
  children,
}) {
  const frameRef = useRef(null);
  const dragRef = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  // Rendered rectangle of the letterboxed image inside the frame.
  const [contentBox, setContentBox] = useState(null);

  const reset = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Reset when a different image arrives.
  useEffect(() => {
    reset();
  }, [src, reset]);

  // object-contain letterboxes the image; mirror that geometry for the overlay.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !imageWidth || !imageHeight) {
      setContentBox(null);
      return undefined;
    }
    const measure = () => {
      const width = frame.clientWidth;
      const height = frame.clientHeight;
      if (!width || !height) return;
      const scale = Math.min(width / imageWidth, height / imageHeight);
      const shownWidth = imageWidth * scale;
      const shownHeight = imageHeight * scale;
      setContentBox({
        left: (width - shownWidth) / 2,
        top: (height - shownHeight) / 2,
        width: shownWidth,
        height: shownHeight,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [imageWidth, imageHeight, src]);

  const zoomBy = useCallback((factor, origin) => {
    setZoom((current) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current * factor));
      if (next === MIN_ZOOM) setOffset({ x: 0, y: 0 });
      else if (origin) {
        // Keep the point under the cursor roughly in place.
        const ratio = next / current;
        setOffset((off) => ({
          x: off.x - origin.x * (ratio - 1),
          y: off.y - origin.y * (ratio - 1),
        }));
      }
      return next;
    });
  }, []);

  // Wheel zoom needs a non-passive listener; React attaches wheel passively.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const onWheel = (event) => {
      event.preventDefault();
      const rect = frame.getBoundingClientRect();
      const origin = {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      };
      zoomBy(event.deltaY < 0 ? 1.15 : 1 / 1.15, origin);
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [zoomBy]);

  const onPointerDown = (event) => {
    if (zoom <= MIN_ZOOM) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      x: event.clientX,
      y: event.clientY,
      startX: offset.x,
      startY: offset.y,
    };
    setDragging(true);
  };

  const onPointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    setOffset({
      x: drag.startX + (event.clientX - drag.x),
      y: drag.startY + (event.clientY - drag.y),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  if (!src) return null;

  return (
    <div className="w-full space-y-2">
      <div
        ref={frameRef}
        className={cx(
          'relative w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100',
          zoom > MIN_ZOOM ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default',
          'touch-none select-none',
        )}
        style={{ height: 'clamp(' + minHeight + 'px, 52vh, ' + maxHeight + 'px)' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={reset}
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="h-full w-full object-contain"
          style={{
            transform: 'translate(' + offset.x + 'px, ' + offset.y + 'px) scale(' + zoom + ')',
            transformOrigin: 'center center',
            transition: dragging ? 'none' : 'transform 120ms ease-out',
          }}
        />

        {contentBox && children && (
          <div
            className="pointer-events-none absolute"
            style={{
              left: contentBox.left,
              top: contentBox.top,
              width: contentBox.width,
              height: contentBox.height,
              transform:
                'translate(' + offset.x + 'px, ' + offset.y + 'px) scale(' + zoom + ')',
              transformOrigin: 'center center',
              transition: dragging ? 'none' : 'transform 120ms ease-out',
            }}
          >
            <ViewerScaleContext.Provider
              value={{
                screenPerUnit:
                  contentBox && imageWidth ? (contentBox.width / imageWidth) * zoom : null,
              }}
            >
              {children}
            </ViewerScaleContext.Provider>
          </div>
        )}

        <div className="absolute right-2 top-2 flex items-center gap-1 rounded-lg bg-white/90 p-1 shadow-sm backdrop-blur">
          <button
            type="button"
            onClick={() => zoomBy(1 / 1.4)}
            className="h-7 w-7 rounded-md text-base font-semibold text-neutral-600 hover:bg-neutral-100"
            aria-label="Zoom out"
          >
            −
          </button>
          <span className="min-w-[3rem] text-center text-xs font-medium text-neutral-600">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => zoomBy(1.4)}
            className="h-7 w-7 rounded-md text-base font-semibold text-neutral-600 hover:bg-neutral-100"
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            onClick={reset}
            className="h-7 rounded-md px-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100"
          >
            Fit
          </button>
        </div>

      </div>
      {footer}
    </div>
  );
}
