import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Categories } from "../components/Categories";
import { Footwear } from "../components/Footwear";
import { Hero } from "../components/Hero";
import { LookBook } from "../components/LookBook";
import { Newsletter } from "../components/Newsletter";
import { Rack } from "../components/Rack";
import { Story } from "../components/Story";

export function Home() {
  const { hash } = useLocation();

  // Links like "/#footwear" from other pages land here: scroll to the section once it exists.
  useEffect(() => {
    if (!hash) return;
    const id = window.setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    return () => window.clearTimeout(id);
  }, [hash]);

  return (
    <main id="top">
      <Hero />
      <Categories />
      <LookBook />
      <Footwear />
      <Story />
      <Rack />
      <Newsletter />
    </main>
  );
}
