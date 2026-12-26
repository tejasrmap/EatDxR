import { useState } from "react";
import { Link } from "react-router-dom";
import { Search, Flame, Route, ChevronRight, Dna, Trophy, BookOpen, Sparkles } from "lucide-react";
import { DiscoverShortcuts } from "../components/DiscoverShortcuts";
import { SearchOverlay } from "../components/SearchOverlay";
import { CravingMatcherModal } from "../components/CravingMatcherModal";
import { TasteQuizModal } from "../components/TasteQuizModal";
import { CriticQuestsModal } from "../components/CriticQuestsModal";
import { AIFoodAssistant } from "../components/AIFoodAssistant";
import { triggerHaptic } from "../services/nativeService";

export function AppExplore() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [matcherOpen, setMatcherOpen] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const tools = [
    { label: "Craving matcher", detail: "Pick a dish solo or with friends", icon: Flame, tone: "rose", action: () => setMatcherOpen(true) },
    { label: "Food assistant", detail: "Get help deciding what to eat", icon: Sparkles, tone: "gold", action: () => setAssistantOpen(true) },
    { label: "Taste profile", detail: "Discover your Taste DNA", icon: Dna, tone: "lilac", action: () => setQuizOpen(true) },
    { label: "Critic quests", detail: "View challenges and city ranks", icon: Trophy, tone: "mint", action: () => setQuestsOpen(true) },
  ];
  return (
    <section className="me-explore-hub mx-auto max-w-3xl py-5 sm:py-8">
      <h1 className="me-editorial text-3xl sm:text-4xl">Discover</h1>
      <button type="button" className="me-explore-search" onClick={() => { triggerHaptic(); setSearchOpen(true); }}>
        <Search size={21} aria-hidden="true"/><span>Search food, places or people</span><ChevronRight size={18} aria-hidden="true"/>
      </button>
      <DiscoverShortcuts app />
      <div className="me-section-heading me-explore-section-title"><h2>Plan your next meal</h2></div>
      <div className="me-explore-extras">
        {tools.map(({ label, detail, icon: Icon, tone, action }) => (
          <button key={label} type="button" className={`me-explore-feature me-tool-row me-tone-${tone}`} onClick={() => { triggerHaptic(); action(); }}>
            <span className="me-shortcut-icon"><Icon size={22} aria-hidden="true"/></span><span><strong>{label}</strong><small>{detail}</small></span><ChevronRight size={18} aria-hidden="true"/>
          </button>
        ))}
        <Link to="/app/trails" className="me-explore-feature me-tool-row me-tone-sky">
          <span className="me-shortcut-icon"><Route size={22} aria-hidden="true"/></span>
          <span><strong>Food trails</strong><small>Explore curated food stops</small></span><ChevronRight size={18} aria-hidden="true"/>
        </Link>
        <Link to="/app/journal" className="me-explore-feature me-tool-row me-tone-peach">
          <span className="me-shortcut-icon"><BookOpen size={22} aria-hidden="true"/></span>
          <span><strong>Food diary</strong><small>See your dining history</small></span><ChevronRight size={18} aria-hidden="true"/>
        </Link>
      </div>
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)}/>
      <CravingMatcherModal isOpen={matcherOpen} onClose={() => setMatcherOpen(false)}/>
      <TasteQuizModal isOpen={quizOpen} onClose={() => setQuizOpen(false)}/>
      <CriticQuestsModal isOpen={questsOpen} onClose={() => setQuestsOpen(false)}/>
      <AIFoodAssistant isOpen={assistantOpen} onClose={() => setAssistantOpen(false)}/>
    </section>
  );
}
