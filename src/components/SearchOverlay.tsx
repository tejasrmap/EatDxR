import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Search, X, User as UserIcon, UtensilsCrossed, Loader2, ChevronRight, Soup, Plus } from "lucide-react";
import { User, Restaurant, DishEntity } from "../types";
import { Link, useNavigate } from "react-router-dom";
import { searchRestaurants } from "../services/mapsService";
import { searchProfiles, searchRestaurants as searchRestaurantsSupabase, getDishes } from "../services/supabaseService";
import { AddRestaurantModal } from "./AddRestaurantModal";
import { useAppUrl } from "../hooks/useAppUrl";

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const FILTERS = ["All", "Dishes", "Restaurants", "People"] as const;
type Filter = typeof FILTERS[number];
type Place = Restaurant & { isAiGenerated?: boolean };
const SUGGESTIONS = ["Biryani", "Dosa", "Pizza", "Coffee"];

export const SearchOverlay: React.FC<SearchOverlayProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [people, setPeople] = useState<User[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [dishes, setDishes] = useState<DishEntity[]>([]);
  const [searching, setSearching] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const navigate = useNavigate();
  const { getAppUrl } = useAppUrl();
  const term = query.trim().replace(/^@/, "");
  const dishMatches = useMemo(() => {
    const q = term.toLowerCase();
    return q.length < 2 || query.trim().startsWith("@") ? [] : dishes.filter(d =>
      [d.name, d.description, d.cuisine].some(value => (value || "").toLowerCase().includes(q))
    );
  }, [term, query, dishes]);

  useEffect(() => {
    if (!isOpen) {
      setQuery(""); setFilter("All"); setPeople([]); setPlaces([]); setSearching(false); setSearchError(false);
      return;
    }
    const root = document.documentElement;
    const previous = root.style.overflowY;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    root.style.overflowY = "hidden";
    const timer = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 150);
    const viewport = window.visualViewport;
    const resize = () => {
      if (!viewport || !layerRef.current) return;
      layerRef.current.style.setProperty("--me-search-height", `${viewport.height}px`);
      layerRef.current.style.setProperty("--me-search-top", `${viewport.offsetTop}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); closeRef.current(); }
      if (event.key !== "Tab") return;
      const targets = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled]), a[href]") || []).filter(el => el.getClientRects().length);
      if (!targets.length) return;
      if (event.shiftKey && document.activeElement === targets[0]) { event.preventDefault(); targets.at(-1)?.focus(); }
      else if (!event.shiftKey && document.activeElement === targets.at(-1)) { event.preventDefault(); targets[0]?.focus(); }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      window.clearTimeout(timer);
      root.style.overflowY = previous;
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      document.removeEventListener("keydown", keydown);
      if (active?.isConnected) active.focus({ preventScroll: true });
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || dishes.length) return;
    let active = true;
    setCatalogLoading(true);
    getDishes(100).then(items => { if (active) setDishes(items || []); })
      .catch(() => { if (active) setSearchError(true); })
      .finally(() => { if (active) setCatalogLoading(false); });
    return () => { active = false; };
  }, [isOpen]); // Load the existing catalog once per opening if not cached.

  useEffect(() => {
    if (!isOpen || term.length < 2 || filter === "Dishes") { setPeople([]); setPlaces([]); setSearching(false); return; }
    const wantPeople = filter === "All" || filter === "People";
    const wantPlaces = (filter === "All" || filter === "Restaurants") && !query.trim().startsWith("@");
    let active = true;
    setSearching(true); setSearchError(false); setPeople([]); setPlaces([]);
    const timer = window.setTimeout(async () => {
      const [users, restaurants] = await Promise.allSettled([
        wantPeople ? searchProfiles(term) : Promise.resolve([] as User[]),
        wantPlaces ? searchRestaurantsSupabase(term) : Promise.resolve([] as Restaurant[])
      ]);
      if (!active) return;
      setPeople(users.status === "fulfilled" ? users.value : []);
      const local = restaurants.status === "fulfilled" ? restaurants.value : [];
      setPlaces(local);
      if (users.status === "rejected" || restaurants.status === "rejected") setSearchError(true);
      // Preserve the existing maps backfill, without letting old requests overwrite a newer query.
      if (wantPlaces && local.length < 2) {
        try {
          const remote = await searchRestaurants(term);
          if (!active) return;
          const names = new Set(local.map(item => item.name.toLowerCase()));
          const more: Place[] = [];
          for (const item of remote) {
            if (!item.name || names.has(item.name.toLowerCase())) continue;
            names.add(item.name.toLowerCase());
            more.push({ ...item, id: item.id || `ai_${item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, rating: item.rating || 4.5, reviewCount: item.reviewCount || 10, isAiGenerated: true } as Place);
          }
          setPlaces([...local, ...more]);
        } catch { if (active) setSearchError(true); }
      }
      if (active) setSearching(false);
    }, 400);
    return () => { active = false; window.clearTimeout(timer); };
  }, [isOpen, term, query, filter]);

  const showDishes = filter === "All" || filter === "Dishes";
  const showPlaces = filter === "All" || filter === "Restaurants";
  const showPeople = filter === "All" || filter === "People";
  const hasMatches = (showDishes && dishMatches.length > 0) || (showPlaces && places.length > 0) || (showPeople && people.length > 0);
  const busy = (showDishes && catalogLoading) || ((showPlaces || showPeople) && searching);
  const handleAdd = () => { setAddName(query.trim()); onClose(); setAddOpen(true); };

  return (
    <>
      {createPortal(<AnimatePresence>
        {isOpen && <div ref={layerRef} className="me-search-layer">
          <motion.div className="me-search-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Search Madeater" className="me-search-dialog" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <div className="me-search-dialog-top">
              <div className="me-search-title"><h2>Search</h2><button type="button" aria-label="Close search" className="me-search-icon" onClick={onClose}><X size={22}/></button></div>
              <div className="me-search-input-wrap">
                <Search size={20} aria-hidden="true"/>
                <input ref={inputRef} type="search" value={query} onChange={e => setQuery(e.target.value)} aria-label="Search food, places or people" placeholder="Food, places or people" autoComplete="off" enterKeyHint="search" />
                {query && <button type="button" aria-label="Clear search" className="me-search-icon" onClick={() => { setQuery(""); inputRef.current?.focus(); }}><X size={18}/></button>}
              </div>
              <div className="me-search-filters" aria-label="Result type">
                {FILTERS.map(item => <button type="button" key={item} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
              </div>
            </div>
            <div className="me-search-results" aria-live="polite">
              {term.length < 2 ? <div className="me-search-start">
                <h3>Try searching for</h3>
                <div className="me-search-suggestions">{SUGGESTIONS.map(item => <button type="button" key={item} onClick={() => setQuery(item)}><Search size={15}/>{item}</button>)}</div>
                <div className="me-search-browse">
                  <Link to={getAppUrl("/dishes")} onClick={onClose}><Soup size={20}/> Browse dishes <ChevronRight size={18}/></Link>
                  <Link to={getAppUrl("/restaurants")} onClick={onClose}><UtensilsCrossed size={20}/> Browse restaurants <ChevronRight size={18}/></Link>
                  <Link to={getAppUrl("/critics")} onClick={onClose}><UserIcon size={20}/> Find people <ChevronRight size={18}/></Link>
                </div>
              </div> : <>
                {showDishes && dishMatches.length > 0 && <section className="me-search-group"><h3>Dishes <span>{dishMatches.length}</span></h3>{dishMatches.map(dish => <Link key={dish.id} to={getAppUrl(`/dish/${dish.id}`)} onClick={onClose} className="me-search-result">
                  <span className="me-search-thumb me-search-thumb-dish">{dish.image ? <img src={dish.image} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = "none"; }}/> : null}<Soup size={20}/></span>
                  <span><strong>{dish.name}</strong><small>{dish.cuisine}</small></span><ChevronRight size={18}/>
                </Link>)}</section>}
                {showPlaces && places.length > 0 && <section className="me-search-group"><h3>Restaurants <span>{places.length}</span></h3>{places.map(place => <Link key={place.id} to={getAppUrl(`/restaurant/${place.id}`)} onClick={onClose} className="me-search-result">
                  <span className="me-search-thumb me-search-thumb-place"><UtensilsCrossed size={20}/></span>
                  <span><strong>{place.name}</strong><small>{[place.cuisine, place.location].filter(Boolean).join(" · ")}</small>{place.isAiGenerated && <small className="me-search-source">Suggested place</small>}</span><ChevronRight size={18}/>
                </Link>)}</section>}
                {showPeople && people.length > 0 && <section className="me-search-group"><h3>People <span>{people.length}</span></h3>{people.map(person => <Link key={person.uid} to={getAppUrl(`/profile/${person.username || person.uid}`)} onClick={onClose} className="me-search-result">
                  <span className="me-search-thumb me-search-thumb-person">{person.photoURL && <img src={person.photoURL} alt="" loading="lazy" referrerPolicy="no-referrer" onError={e=>{e.currentTarget.style.display="none";}}/>}<UserIcon size={20}/></span>
                  <span><strong>{person.displayName || person.username}</strong><small>@{person.username || "critic"}</small></span><ChevronRight size={18}/>
                </Link>)}</section>}
                {busy && <p role="status" className="me-search-status"><Loader2 size={20} className="animate-spin"/> Searching…</p>}
                {!busy && !hasMatches && <div className="me-search-empty"><Search size={28}/><h3>{searchError ? "Search is temporarily unavailable" : "No matches yet"}</h3><p>{searchError ? "Try again or browse the food directory." : "Try another name or switch the result type."}</p><Link to={getAppUrl("/dishes")} onClick={onClose}>Browse dishes <ChevronRight size={16}/></Link></div>}
              </>}
            </div>
            <div className="me-search-footer"><button type="button" onClick={handleAdd}><Plus size={18}/> Add a restaurant</button></div>
          </motion.div>
        </div>}
      </AnimatePresence>, document.body)}
      <AddRestaurantModal isOpen={addOpen} onClose={() => setAddOpen(false)} initialName={addName} onSuccess={newRest => navigate(getAppUrl(`/restaurant/${newRest.id}`))}/>
    </>
  );
};
