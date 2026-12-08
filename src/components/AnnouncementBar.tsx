import { useEffect, useState } from "react";
import { announcements } from "../../shared/catalog";

export function AnnouncementBar() {
  const [i, setI] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => {
      setVisible(false);
      window.setTimeout(() => {
        setI((n) => (n + 1) % announcements.length);
        setVisible(true);
      }, 400);
    }, 4000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="announce">
      <span style={{ opacity: visible ? 1 : 0 }}>{announcements[i]}</span>
    </div>
  );
}
