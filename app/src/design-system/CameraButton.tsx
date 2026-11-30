import { Link } from 'react-router';
import './CameraButton.css';

/** The 72 pt round camera button with a wand-star glyph. Opens the add flow. */
export function CameraButton({ pulse = false }: { pulse?: boolean }) {
  return (
    <Link to="/add" className={pulse ? 'camera-button camera-button--pulse' : 'camera-button'} aria-label="Add a Polaroid">
      <svg viewBox="0 0 32 32" width="34" height="34" aria-hidden="true">
        <path
          d="M19.5 4.5l1.9 4.6 4.6 1.9-4.6 1.9-1.9 4.6-1.9-4.6-4.6-1.9 4.6-1.9z"
          fill="currentColor"
        />
        <path d="M5 27l11-11" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="7.5" cy="9" r="1.4" fill="currentColor" />
        <circle cx="25" cy="22.5" r="1.4" fill="currentColor" />
      </svg>
    </Link>
  );
}
