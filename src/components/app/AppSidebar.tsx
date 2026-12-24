import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Home, Search, Compass, UtensilsCrossed, Clapperboard,
  MapPin, Bookmark, Sparkles, Plus, Settings,
  User as UserIcon
} from "lucide-react";
import { useAuth } from "../../App";
import { triggerHaptic } from "../../services/nativeService";
import { SearchOverlay } from "../SearchOverlay";
import { CravingMatcherModal } from "../CravingMatcherModal";
import { LogMealModal } from "../LogMealModal";
import { SettingsOverlay } from "../SettingsOverlay";

export function AppSidebar() {
  const { user, dishdUser, login } = useAuth();
  const routerLocation = useLocation();
  const pathname = routerLocation.pathname;

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMatcherOpen, setIsMatcherOpen] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const open = () => setIsSettingsOpen(true);
    window.addEventListener("madeater_open_settings", open);
    return () => window.removeEventListener("madeater_open_settings", open);
  }, []);

  const profileLink = user ? `/app/profile/${dishdUser?.username || user.uid}` : "/app";

  const isHome = pathname === "/app" || pathname === "/app/";
  const isDishes = pathname.startsWith("/app/dishes") || pathname.startsWith("/app/explore") || pathname.startsWith("/app/dish");
  const isRestaurants = pathname.startsWith("/app/restaurants") || pathname.startsWith("/app/restaurant");
  const isCravings = pathname.startsWith("/app/cravings");
  const isRadar = pathname.startsWith("/app/map");
  const isLists = pathname.startsWith("/app/lists") || pathname.startsWith("/app/list");
  const isProfile = pathname.startsWith("/app/profile");

  return (
    <>
      <aside aria-label="App navigation" className={`me-sidebar hidden lg:flex flex-col justify-between overflow-y-auto overscroll-contain w-56 xl:w-64 shrink-0 select-none pb-6 pr-2 ${
        isCravings ? "sticky top-4 h-[calc(100vh-2rem)]" : "sticky top-16 h-[calc(100vh-4.5rem)]"
      }`}>
        <div className="space-y-1.5 pt-2">
          {/* 1. Home */}
          <Link
            to="/app" aria-current={isHome ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isHome
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <Home size={20} className={isHome ? "text-orange-500 dark:text-orange-400" : ""} />
            <span>Home</span>
          </Link>

          {/* 2. Cravings (Reels) - Position #2 */}
          <Link
            to="/app/cravings" aria-current={isCravings ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isCravings
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <Clapperboard size={20} className={isCravings ? "text-orange-500 dark:text-orange-400" : ""} />
            <div className="flex items-center gap-2">
              <span>Cravings</span>
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 " />
            </div>
          </Link>

          {/* 3. Search */}
          <button
            onClick={() => { triggerHaptic(); setIsSearchOpen(true); }}
            className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium text-sm transition-all cursor-pointer text-left"
          >
            <Search size={20} />
            <span>Search</span>
          </button>

          {/* 4. Explore Dishes */}
          <Link
            to="/app/explore" aria-current={isDishes ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isDishes
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <Compass size={20} className={isDishes ? "text-orange-500 dark:text-orange-400" : ""} />
            <span>Discover</span>
          </Link>

          {/* 5. Restaurants */}
          <Link
            to="/app/restaurants" aria-current={isRestaurants ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isRestaurants
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <UtensilsCrossed size={20} className={isRestaurants ? "text-orange-500 dark:text-orange-400" : ""} />
            <span>Restaurants</span>
          </Link>

          {/* 6. Food Radar */}
          <Link
            to="/app/map" aria-current={isRadar ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isRadar
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <MapPin size={20} className={isRadar ? "text-orange-500 dark:text-orange-400" : ""} />
            <span>Food Radar</span>
          </Link>

          {/* 7. Saved Lists */}
          <Link
            to="/app/lists" aria-current={isLists ? "page" : undefined}
            onClick={() => triggerHaptic()}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isLists
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            <Bookmark size={20} className={isLists ? "text-orange-500 dark:text-orange-400" : ""} />
            <span>Saved Lists</span>
          </Link>

          {/* 8. Craving Matcher */}
          <button
            onClick={() => { triggerHaptic(); setIsMatcherOpen(true); }}
            className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium text-sm transition-all cursor-pointer text-left"
          >
            <Sparkles size={20} className="text-amber-500 dark:text-amber-400" />
            <span>Craving Matcher</span>
          </button>

          {/* 9. Profile */}
          <Link
            to={profileLink}
            aria-current={isProfile ? "page" : undefined}
            onClick={(event) => { triggerHaptic(); if (!user) { event.preventDefault(); login("/app/profile"); } }}
            className={`flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
              isProfile
                ? "me-sidebar-active font-semibold"
                : "text-slate-600 dark:text-white/70 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium"
            }`}
          >
            {(dishdUser?.photoURL || user?.photoURL) ? (
              <img
                src={dishdUser?.photoURL || user?.photoURL}
                alt={dishdUser?.displayName || user?.displayName || "Profile"}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(dishdUser?.displayName || user?.displayName || "User")}&background=f97316&color=fff&bold=true`;
                }}
                className="w-5 h-5 rounded-full object-cover border border-slate-300 dark:border-white/20"
              />
            ) : (
              <UserIcon size={20} className={isProfile ? "text-orange-500 dark:text-orange-400" : ""} />
            )}
            <span>Profile</span>
          </Link>

          {/* Log A Meal Button */}
          <div className="pt-3">
            <button
              onClick={() => {
                triggerHaptic();
                if (!user) {
                  login();
                } else {
                  setIsLogModalOpen(true);
                }
              }}
              className="me-primary w-full py-3 px-4 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 active:scale-98 transition-all cursor-pointer"
            >
              <Plus size={16} strokeWidth={3} />
              <span>Log a meal</span>
            </button>
          </div>
        </div>

        {/* Bottom: Settings */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-white/10">
          <button
            onClick={() => { triggerHaptic(); setIsSettingsOpen(true); }}
            className="w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-white/60 hover:text-slate-950 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-white/5 font-medium text-sm transition-all cursor-pointer text-left"
          >
            <Settings size={20} />
            <span>Settings</span>
          </button>
        </div>
      </aside>

      {/* Global Modals opened from persistent sidebar */}
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <CravingMatcherModal isOpen={isMatcherOpen} onClose={() => setIsMatcherOpen(false)} />
      <LogMealModal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} />
      <SettingsOverlay isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </>
  );
}
