import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowRight, Soup, Store, MapPin, BookOpen, Clapperboard, Users } from "lucide-react";

const destinations = [
  { path: "/dishes", label: "Dishes", detail: "Find a favorite", icon: Soup, tone: "peach" },
  { path: "/restaurants", label: "Restaurants", detail: "Places to try", icon: Store, tone: "mint" },
  { path: "/map", label: "Nearby", detail: "Explore the map", icon: MapPin, tone: "gold" },
  { path: "/lists", label: "Food guides", detail: "Curated picks", icon: BookOpen, tone: "lilac" },
  { path: "/cravings", label: "Cravings", detail: "Watch food stories", icon: Clapperboard, tone: "rose" },
  { path: "/critics", label: "Critics", detail: "Meet food lovers", icon: Users, tone: "sky" },
] as const;

export function DiscoverShortcuts({ app = false, compact = false }: { app?: boolean; compact?: boolean }) {
  return (
    <section className={`me-discover-section ${compact ? "me-discover-compact" : ""}`} aria-label="Explore Madeater">
      <div className="me-section-heading">
        <h2>{compact ? "Explore" : "Find what you’re craving"}</h2>
        {compact && <Link to="/app/explore" className="me-section-link">View all <ArrowRight size={14}/></Link>}
      </div>
      <div className="me-shortcuts">
        {(compact ? destinations.slice(0, 4) : destinations).map(({ path, label, detail, icon: Icon, tone }) => (
          <Link key={path} to={(app ? "/app" : "") + path} className={`me-shortcut me-tone-${tone}`}>
            <span className="me-shortcut-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true" /></span>
            <span className="me-shortcut-copy"><strong>{label}</strong>{!compact && <small>{detail}</small>}</span>
            <ArrowUpRight className="me-shortcut-arrow" size={15} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
