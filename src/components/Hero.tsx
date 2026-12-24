import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, MapPin, Loader2, Soup } from "lucide-react";
import { searchRestaurants } from "../services/mapsService";
import { RestaurantSearchResult } from "../types";
import { useNavigate, Link } from "react-router-dom";

interface HeroProps {
  app?: boolean;
  onOpenSearch?: () => void;
}

export function Hero({ app = false, onOpenSearch }: HeroProps = {}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RestaurantSearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [photoFailed, setPhotoFailed] = useState(false);
  const [currentCity, setCurrentCity] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!onOpenSearch && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setLocation({ lat, lng });
        
        try {
          const { getCurrentCity } = await import("../services/mapsService");
          const city = await getCurrentCity(lat, lng);
          if (city) setCurrentCity(city);
        } catch (err) {
          console.error("Failed to get city:", err);
        }
      });
    }

    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowResults(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onOpenSearch]);

  useEffect(() => {
    if (onOpenSearch) return;
    const timer = setTimeout(async () => {
      if (query.trim().length >= 1) {
        setIsLoading(true);
        try {
          const searchResults = await searchRestaurants(query.trim(), location?.lat, location?.lng);
          setResults(searchResults);
          setShowResults(true);
        } catch (error) {
          console.error("Search error:", error);
        } finally {
          setIsLoading(false);
        }
      } else {
        setResults([]);
        setShowResults(false);
      }
    }, 800);

    return () => clearTimeout(timer);
  }, [query, location, onOpenSearch]);

  const handleGetStarted = () => {
    const element = document.getElementById(app ? "app-community-feed" : "popular-meals");
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <section className={`me-web-hero ${app ? "me-app-hero" : ""}`}>
      <div className="me-hero-inner">
        <div className="me-hero-copy">
          <h1>Good food.<br /><span>Great discoveries.</span></h1>
          <p>{app ? "Discover great dishes, new restaurants and honest food reviews." : "Find signature dishes, discover restaurants, and share food experiences with people who love eating as much as you do."}</p>
          {onOpenSearch ? (
            <button type="button" className="me-hero-search me-home-search" onClick={onOpenSearch}>
              <Search size={20} aria-hidden="true" /><span>Search dishes, restaurants or critics</span>
            </button>
          ) : <div className="me-hero-search mb-5 relative" ref={searchRef}>
            <div className="relative group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-orange-400 transition-colors duration-300" />
              <input
                type="text"
                aria-label="Search food spots"
                placeholder={currentCity ? `Search food spots in ${currentCity}...` : "Search dishes or spots across India..."}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => query.length >= 1 && setShowResults(true)}
                className="me-search-field w-full rounded-2xl py-4 pl-12 pr-12 focus:outline-none font-medium text-base"
              />
              {isLoading && (
                <Loader2 className="absolute right-5 top-1/2 -translate-y-1/2 w-5 h-5 text-orange-400 animate-spin" />
              )}
            </div>

            <AnimatePresence>
              {showResults && results.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.98 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-zinc-950/95 backdrop-blur-2xl border border-white/15 rounded-2xl shadow-2xl z-50 text-left overflow-hidden"
                >
                  <div className="max-h-[400px] overflow-y-auto scrollbar-hide">
                    {results.map((res, i) => (
                      <button
                        key={i}
                        className="w-full p-4 hover:bg-white/5 flex items-start gap-4 transition-colors border-b border-white/10 last:border-0 group/item cursor-pointer"
                        onClick={() => {
                          setShowResults(false);
                          navigate(`/restaurant/${res.id}`);
                        }}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-zinc-900 shrink-0 border border-white/10 group-hover/item:border-orange-500 transition-all">
                          <img 
                            src={res.image || `https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=100&q=80`} 
                            alt={res.name}
                            className="w-full h-full object-cover group-hover/item:scale-110 transition-transform duration-700"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-sm text-white group-hover/item:text-orange-400 transition-colors">{res.name}</p>
                          <p className="text-[11px] text-white/50 line-clamp-1 mb-1">{res.location}</p>
                          <div className="flex items-center gap-2">
                             <span className="font-black text-[9px] uppercase tracking-wider text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded-md border border-orange-500/20">{res.cuisine}</span>
                            {res.menuItems && res.menuItems.length > 0 && (
                              <>
                                <span className="text-white/20 text-xs font-light">/</span>
                                <p className="text-[10px] text-white/50 font-medium line-clamp-1">
                                  Try {res.menuItems.slice(0, 2).join(", ")}
                                </p>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>}

          {/* Quick trending suggestions */}
          {!onOpenSearch && <div className="me-hero-suggestions flex flex-wrap items-center gap-2 mb-6 text-xs text-white/60">
            <span className="text-[10px] uppercase font-bold tracking-widest text-white/40">Try:</span>
            {["Hyderabadi Biryani", "Butter Dosa", "Irani Chai", "Seafood Thali"].map((item, idx) => (
              <button
                key={idx}
                onClick={() => setQuery(item)}
                className="px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-orange-500/40 text-[11px] text-white/70 hover:text-white transition-all cursor-pointer"
              >
                {item}
              </button>
            ))}
          </div>}

          <div className="me-hero-actions flex flex-wrap items-center gap-3 w-full">
            <button 
              onClick={handleGetStarted}
              className="me-primary px-6 py-3 rounded-xl font-semibold text-sm cursor-pointer"
            >
              Explore the feed
            </button>
            <Link to={app ? "/app/dishes" : "/dishes"} className="me-secondary px-5 py-3 rounded-xl flex items-center justify-center group font-semibold text-sm">
              Browse dishes
              <span className="ml-2 text-white/50 group-hover:translate-x-1 group-hover:text-orange-400 transition-all">→</span>
            </Link>
          </div>
        </div>
        <div className="me-hero-photo">
          {photoFailed ? <div className="me-photo-placeholder" aria-hidden="true"><Soup size={70} strokeWidth={1.2} /></div> : <img src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=960&q=82" alt="A bowl of aromatic biryani" width="960" height="800" fetchPriority="high" onError={() => setPhotoFailed(true)} />}
        </div>
      </div>
    </section>
  );
}
