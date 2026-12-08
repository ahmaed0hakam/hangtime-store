import { Link } from "react-router-dom";

export function LogoMark() {
  return (
    <svg viewBox="0 0 30 24" aria-hidden="true">
      <path d="M15 8.2V6.6c0-.9.6-1.4 1.4-1.8A2.6 2.6 0 1 0 12.6 2.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M15 8.4 2.2 18.2c-.9.7-.4 2.1.7 2.1h24.2c1.1 0 1.6-1.4.7-2.1Z" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M9 20.3h12" stroke="#a4492a" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link className="logo" to="/" aria-label="Hangtime home">
      <LogoMark />
      <span>
        <span className="word">Hangtime</span>
        <span className="sub">CLOTHING CO.</span>
      </span>
    </Link>
  );
}
