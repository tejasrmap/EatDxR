import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { getDishes } from "../services/supabaseService";
import { DishEntity } from "../types";
import { Star, Utensils, Search, Flame, ArrowRight, Trophy, MapPin, Users, Bookmark, Navigation } from "lucide-react";
import { useAppUrl } from "../hooks/useAppUrl";
import { triggerHaptic } from "../services/nativeService";

export function DishesDirectory() {
  const { getAppUrl, isAppMode } = useAppUrl();
  const [dishes, setDishes] = useState<DishEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCuisine, setSelectedCuisine] = useState("All");

  useEffect(() => {
    let active = true;
    getDishes(50).then(items => { if (active) setDishes(items); }).catch(() => {}).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const cuisines = ["All", "Hyderabadi / Mughlai", "South Indian", "Seafood / Konkan", "Beverage / Heritage", "Andhra"];

  const filteredDishes = dishes.filter(dish => {
    const matchesSearch = dish.name.toLowerCase().includes(search.toLowerCase()) || 
                          dish.description.toLowerCase().includes(search.toLowerCase());
    const matchesCuisine = selectedCuisine === "All" || dish.cuisine === selectedCuisine;
    return matchesSearch && matchesCuisine;
  });

  return (
    <div className="me-directory min-h-screen bg-black text-white pt-2 sm:pt-6 pb-20 sm:pb-16 px-3.5 sm:px-6 max-w-7xl mx-auto">
      
      {isAppMode && <div className="mb-7 pt-4">
        <h1 className="me-editorial text-3xl mb-4">Explore</h1>
        <div className="me-discovery-grid grid grid-cols-2 gap-x-5">
          {[{path:"/restaurants", label:"Restaurants", Icon:Utensils}, {path:"/map", label:"Food radar", Icon:MapPin}, {path:"/critics", label:"Critics", Icon:Users}, {path:"/lists", label:"Guides", Icon:Bookmark}, {path:"/trails", label:"Food trails", Icon:Navigation}, {path:"/journal", label:"Diary", Icon:Trophy}].map(({path,label,Icon}) => <Link className="me-discovery-tile" key={path} to={getAppUrl(path)} onClick={() => triggerHaptic()}><Icon size={19} strokeWidth={1.65}/><span>{label}</span><ArrowRight size={15} className="me-discovery-arrow" /></Link>)}
        </div>
      </div>}
      {/* Compact Header */}
      <div className={`flex flex-col mb-4 sm:mb-8 ${isAppMode ? "items-start text-left" : "items-center text-center"}`}>
        {!isAppMode && <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 text-[10px] font-black uppercase tracking-widest mb-1.5">
          <Utensils size={11} />
          <span>The Dish Graph</span>
        </div>}
        <h2 className="me-editorial text-2xl sm:text-3xl mb-1">Signature dishes</h2>
        {!isAppMode && <p className="text-white/50 text-[11px] sm:text-xs font-serif italic max-w-lg px-2">
          Madeater rates individual dishes—not just venues. Discover where to eat the finest biryanis, dosas, and seafood.
        </p>}

        {/* Search Bar */}
        <div className="w-full max-w-md relative mt-3 sm:mt-5">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30" />
          <input 
            type="text"
            aria-label="Search dishes" placeholder="Search dishes, flavours..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="me-search-field w-full bg-zinc-900 border border-white/10 rounded-xl pl-9 pr-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-orange-500 transition-colors"
          />
        </div>

        {/* Cuisine Filter Pills with touch horizontal scroll */}
        <div className="w-full overflow-x-auto no-scrollbar py-1.5 mt-2 sm:mt-3">
          <div className="flex items-center sm:justify-center gap-1.5 px-1 min-w-max mx-auto">
            {cuisines.map(c => (
              <button
                key={c}
                aria-pressed={selectedCuisine === c}
                onClick={() => { triggerHaptic(); setSelectedCuisine(c); }}
                className={`me-cuisine-chip px-3 py-2 rounded-full text-xs font-semibold transition-all border shrink-0 active:scale-95 touch-manipulation ${
                  selectedCuisine === c
                    ? "bg-white text-black border-white font-black shadow-md"
                    : "bg-zinc-900/80 text-white/60 border-white/10 hover:border-white/30 hover:text-white"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? <p role="status" className="py-10 text-center me-muted">Loading dishes…</p> : filteredDishes.length === 0 ? <p className="py-10 text-center me-muted">No dishes found. Try a different search or cuisine.</p> : null}
      {/* Dish Grid */}
      <div className={`grid gap-x-3 gap-y-6 sm:gap-5 ${isAppMode ? "grid-cols-2 lg:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
        {filteredDishes.map((dish) => (
          <Link
            key={dish.id}
            to={getAppUrl(`/dish/${dish.id}`)}
            onClick={() => triggerHaptic()}
            className="me-discovery-card group rounded-2xl bg-zinc-900/40 hover:bg-zinc-900/80 border border-white/10 hover:border-orange-500/40 p-3.5 sm:p-4 transition-all flex flex-col justify-between shadow-xl active:scale-[0.98] touch-manipulation"
          >
            <div>
              <div className="me-dish-photo relative aspect-[16/10] rounded-xl overflow-hidden mb-3 border border-white/10">
                <div className="me-photo-fallback absolute inset-0 flex items-center justify-center" aria-hidden="true"><Utensils size={32} strokeWidth={1.25}/></div>
                <img 
                  src={dish.image} 
                  alt={dish.name}
                  className="relative w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
                  onLoad={(event) => { event.currentTarget.style.visibility = "visible"; }}
                  loading="lazy"
                  decoding="async"
                />
                {!isAppMode && <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 rounded-lg bg-black/80 backdrop-blur-md border border-white/20">
                  <Star size={10} className="text-amber-400 fill-amber-400" />
                  <span className="text-[11px] font-black text-white">{dish.madeaterScore.toFixed(1)}</span>
                </div>}
                {!isAppMode && <div className="absolute bottom-2 left-2">
                  <span className="px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md border border-white/20 text-[9px] font-bold uppercase tracking-wider text-orange-400">
                    {dish.cuisine}
                  </span>
                </div>}
              </div>

              {isAppMode && <div className="me-dish-meta"><span className="truncate">{dish.cuisine}</span><span className="me-dish-rating"><Star size={12} strokeWidth={1.7}/>{dish.madeaterScore.toFixed(1)}</span></div>}
              <h2 className="me-dish-title text-sm sm:text-base font-black uppercase tracking-tight text-white group-hover:text-orange-400 transition-colors">
                {dish.name}
              </h2>
              <p className="text-xs text-white/50 line-clamp-2 mt-1 font-serif italic">
                {dish.description}
              </p>
            </div>

            <div className="pt-2.5 mt-2.5 border-t border-white/10 flex items-center justify-between text-xs text-white/60">
              <span className="text-[11px]">{dish.topRestaurants.length} Ranked Venues</span>
              <span className="me-dish-link flex items-center gap-1 text-orange-400 font-bold group-hover:translate-x-1 transition-transform text-[11px]">
                {isAppMode ? "View" : "Where to eat it"} <ArrowRight size={12} />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
