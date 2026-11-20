// BrainBud's signature mark, themed to sit on YouTube: the loop (an idea is
// open until you link the video you made, which closes it) wraps a play glyph.
// This is BrainBud's own mark in YouTube red — not YouTube's logo.
export default function LoopMark({ size = 56, animate = false, closed = true }) {
  return (
    <svg
      className={`loopmark ${animate ? 'loopmark--animate' : ''}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="BrainBud"
      fill="none"
    >
      {/* Faint full ring as the track */}
      <circle cx="50" cy="50" r="34" className="loopmark__track" strokeWidth="8" />
      {/* The loop itself: open (gap) or closed */}
      <circle
        cx="50"
        cy="50"
        r="34"
        className="loopmark__loop"
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray="214 214"
        strokeDashoffset={closed && !animate ? 0 : 44}
        transform="rotate(-90 50 50)"
      />
      {/* Play glyph at the center — the video the idea is about */}
      <polygon className="loopmark__play" points="43,37 43,63 67,50" />
    </svg>
  );
}
