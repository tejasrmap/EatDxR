import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Flame, Route, ChevronRight } from "lucide-react";
import { DiscoverShortcuts } from "../components/DiscoverShortcuts";
import { SearchOverlay } from "../components/SearchOverlay";
import { CravingMatcherModal } from "../components/CravingMatcherModal";
import { triggerHaptic } from "../services/nativeService";

export function AppExplore() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [matcherOpen, setMatcherOpen] = useState(false);
  return (
    <section className="me-explore-hub mx-auto max-w-3xl py-5 sm:py-8">
      <h1 className="me-editorial text-3xl sm:text-4xl mb-2">Discover</h1>
      <button type="button" className="me-explore-search" onClick={() => { triggerHaptic(); setSearchOpen(true); }}>
        <Search size={21} aria-hidden="true"/><span>Search dishes, restaurants or people</span>
      </button>
      <DiscoverShortcuts app />
      <div className="me-explore-extras">
        <button type="button" className="me-explore-feature me-tone-peach" onClick={() => { triggerHaptic(); setMatcherOpen(true); }}>
          <span className="me-shortcut-icon"><Flame size={23}/></span>
          <span><strong>Craving matcher</strong><small>Find something you feel like eating</small></span><ChevronRight size={18}/>
        </button>
        <Link to="/app/trails" className="me-explore-feature me-tone-mint">
          <span className="me-shortcut-icon"><Route size={23}/></span>
          <span><strong>Food trails</strong><small>Explore curated food stops</small></span><ChevronRight size={18}/>
        </Link>
      </div>
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)}/>
      <CravingMatcherModal isOpen={matcherOpen} onClose={() => setMatcherOpen(false)}/>
    </section>
  );
}
