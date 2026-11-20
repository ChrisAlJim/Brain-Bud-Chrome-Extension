import LoopMark from '../components/LoopMark.jsx';

// Empty states double as direction, not decoration. The loop mark's open/closed
// state echoes the filter it's standing in for.
export default function EmptyState({ variant }) {
  if (variant === 'open') {
    return (
      <div className="empty">
        <LoopMark size={44} closed />
        <h2 className="empty__title">No open ideas</h2>
        <p className="empty__sub">
          Every idea you&rsquo;ve captured has a video linked to it. Every loop is closed.
        </p>
      </div>
    );
  }

  if (variant === 'made') {
    return (
      <div className="empty">
        <LoopMark size={44} closed={false} />
        <h2 className="empty__title">Nothing made yet</h2>
        <p className="empty__sub">
          Link a video you made to an idea and it lands here as a closed loop.
        </p>
      </div>
    );
  }

  return (
    <div className="empty">
      <LoopMark size={56} animate />
      <h2 className="empty__title">No ideas yet</h2>
      <p className="empty__sub">
        Ideas you capture while watching YouTube show up here. Install the BrainBud extension, hit an
        idea mid-video, and it&rsquo;ll appear on this page.
      </p>
    </div>
  );
}
