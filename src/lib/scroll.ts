/** Scroll a horizontal strip so that `child` sits in its centre, without moving the page. */
export function centerInStrip(strip: HTMLElement | null, child: Element | undefined) {
  if (!strip || !(child instanceof HTMLElement)) return;
  strip.scrollTo({ left: child.offsetLeft - strip.clientWidth / 2 + child.offsetWidth / 2, behavior: "smooth" });
}

export function goToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
}
