import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../App";
import { Review, Restaurant, User } from "../types";
import { DiscoverShortcuts } from "../components/DiscoverShortcuts";
import { ReviewCard } from "../components/ReviewCard";
import { AppStoriesBar } from "../components/app/AppStoriesBar";
import { LogMealModal } from "../components/LogMealModal";
import { CravingUploadModal } from "../components/CravingUploadModal";
import { CravingMatcherModal } from "../components/CravingMatcherModal";
import { SearchOverlay } from "../components/SearchOverlay";
import { SettingsOverlay } from "../components/SettingsOverlay";
import { triggerHaptic } from "../services/nativeService";
import { getReviews, getRestaurants, getTopCritics, subscribeToReviews } from "../services/supabaseService";
import {
  Home, Search, Compass, UtensilsCrossed, Clapperboard,
  MapPin, Bookmark, Sparkles, Plus, Settings,
  User as UserIcon, Star, ArrowRight
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "motion/react";

const FEED_TABS = [
  { id: "for-you", label: "For You" },
  { id: "following", label: "Following" },
] as const;

function ReviewCardSkeleton() {
  return (
    <div className="me-review p-4 mb-4 space-y-3.5">
      {/* Top author row skeleton */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full skeleton-shimmer shrink-0" />
          <div className="space-y-1.5">
            <div className="w-28 h-3.5 rounded-md skeleton-shimmer" />
            <div className="w-18 h-2.5 rounded-md skeleton-shimmer" />
          </div>
        </div>
        <div className="w-14 h-6 rounded-full skeleton-shimmer" />
      </div>

      {/* Hero image skeleton with exact aspect ratio */}
      <div className="w-full aspect-[4/3] sm:aspect-[16/10] max-h-96 md:max-h-[420px] rounded-2xl skeleton-shimmer" />

      {/* Dish & quote skeleton */}
      <div className="space-y-2 pt-1">
        <div className="w-3/4 h-4 rounded-md skeleton-shimmer" />
        <div className="w-1/2 h-3 rounded-md skeleton-shimmer" />
      </div>

      {/* Action bar skeleton */}
      <div className="flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-white/10">
        <div className="flex items-center gap-4">
          <div className="w-12 h-4 rounded-full skeleton-shimmer" />
          <div className="w-12 h-4 rounded-full skeleton-shimmer" />
          <div className="w-6 h-4 rounded-full skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2">
          <div className="w-14 h-6 rounded-full skeleton-shimmer" />
          <div className="w-6 h-6 rounded-full skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function CustomAppHome() {
  const { user, dishdUser, login } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [suggestedCritics, setSuggestedCritics] = useState<User[]>([]);
  const [popularRestaurants, setPopularRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedTab, setFeedTab] = useState<"for-you" | "following">("for-you");
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isCravingModalOpen, setIsCravingModalOpen] = useState(false);
  const [isMatcherOpen, setIsMatcherOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [followedCritics, setFollowedCritics] = useState<string[]>([]);

  useEffect(() => {
    // Clear old mock cache if any
    try {
      localStorage.removeItem("madeater_feed_cache");
    } catch {}

    // 1. Primary: Real-time Supabase reviews subscription
    const supaSub = subscribeToReviews((supaReviews) => {
      if (supaReviews && supaReviews.length > 0) {
        setReviews(supaReviews);
        setLoading(false);
      } else {
        // If Supabase table is empty yet, fallback to getReviews
        getReviews().then((revs) => {
          setReviews(revs || []);
          setLoading(false);
        }).catch(() => setLoading(false));
      }
    });

    // 2. Fetch real users for Suggested Critics from Supabase
    getTopCritics(8).then((critics) => {
      setSuggestedCritics(critics.filter(u => u.uid !== user?.uid));
    }).catch(() => {});

    // 3. Fetch popular restaurants from Supabase
    getRestaurants().then((rests) => {
      if (rests && rests.length > 0) {
        setPopularRestaurants(rests.slice(0, 4));
      }
    }).catch(() => {});

    return () => {
      supaSub?.unsubscribe();
    };
  }, [user?.uid]);

  const displayedReviews = reviews.filter((r) => {
    if (feedTab === "following") {
      const followingList = dishdUser?.stats?.followingList || followedCritics;
      return followingList.includes(r.userId);
    }
    // "For You": Curate personalized feed with user palate/dietary preferences if set
    try {
      const prefsStr = localStorage.getItem("madeater_content_preferences");
      if (prefsStr) {
        const prefs = JSON.parse(prefsStr);
        const isVegOnly = prefs.dietary?.includes("Vegetarian") || prefs.dietary?.includes("Vegan") || prefs.dietary?.includes("Jain");
        if (isVegOnly) {
          const text = ((r.dishes?.[0]?.name || "") + " " + (r.content || "")).toLowerCase();
          const isNonVeg = text.includes("chicken") || text.includes("mutton") || text.includes("fish") || text.includes("prawn") || text.includes("meat") || text.includes("beef") || text.includes("pork");
          if (isNonVeg) return false;
        }
      }
    } catch {}
    return true;
  });

  const toggleFollow = (criticId: string) => {
    triggerHaptic();
    setFollowedCritics(prev => {
      if (prev.includes(criticId)) {
        toast.success("Unfollowed critic");
        return prev.filter(id => id !== criticId);
      } else {
        toast.success("Now following critic!");
        return [...prev, criticId];
      }
    });
  };

  const profileLink = user ? `/app/profile/${dishdUser?.username || user.uid}` : "/app";

  return (
    <div className="w-full">
      <div className="flex justify-center xl:justify-between gap-6 xl:gap-8 items-start w-full py-1">
        {/* ========================================================================= */}
        {/* 1. CENTER FEED (Stories, Filter Pills, and Review Cards Stream)           */}
        {/* ========================================================================= */}
        <section className="me-feed me-home-feed w-full max-w-[680px] mx-auto min-w-0">

          <section className="me-home-intro" aria-label="Explore food">
            <div className="me-home-intro-heading">
              <h1>Explore good food.</h1>
              <button type="button" className="me-home-log" onClick={() => { triggerHaptic(); user ? setIsLogModalOpen(true) : login(); }}>
                <Plus size={17} aria-hidden="true" /> Log a meal
              </button>
            </div>
            <button type="button" className="me-home-search me-home-search-main" onClick={() => { triggerHaptic(); setIsSearchOpen(true); }}>
              <Search size={20} aria-hidden="true"/><span>Search food, places or people</span><ArrowRight size={17} aria-hidden="true"/>
            </button>
          </section>
          <DiscoverShortcuts app compact />
          <section className="me-home-stories" aria-label="Food stories">
            <div className="me-section-heading"><h2>Food stories</h2><Link className="me-section-link" to="/app/cravings">Watch videos <ArrowRight size={14}/></Link></div>
            <AppStoriesBar onLogClick={() => setIsCravingModalOpen(true)} cravings={reviews} />
          </section>

          {/* Fluid Spring Feed Tabs */}
          <div id="app-community-feed" className="me-feed-tabs sticky top-16 z-30 py-2">
            <div className="me-section-heading mb-2"><h2>Community feed</h2><Link className="me-section-link" to="/app/critics">Find people <ArrowRight size={14}/></Link></div>
            <div className="me-segment flex items-center gap-1 w-full">
              {FEED_TABS.map((tab) => {
                const isActive = feedTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    aria-pressed={isActive}
                    onClick={() => { triggerHaptic(); setFeedTab(tab.id); }}
                    className={`relative flex-1 py-3 px-3 sm:px-4 rounded-xl text-sm font-semibold transition-colors cursor-pointer select-none text-center ${isActive
                        ? "me-selected-text"
                        : "text-slate-600 hover:text-slate-900 dark:text-white/60 dark:hover:text-white"
                      }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="feedTabPill"
                        className="me-selected absolute bottom-0 left-3 right-3 z-0"
                        transition={{ type: "spring", stiffness: 450, damping: 35 }}
                      />
                    )}
                    <span className="relative z-10 font-semibold">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Review Cards Feed with Smooth Tab Transitions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={feedTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="me-home-reviews space-y-3"
            >
              {loading ? (
                <div className="space-y-4">
                  <ReviewCardSkeleton />
                  <ReviewCardSkeleton />
                  <ReviewCardSkeleton />
                </div>
              ) : displayedReviews.length === 0 ? (
                <div className="me-empty py-16 px-5 text-center space-y-3">
                  <p className="me-editorial text-xl">{feedTab === "following" ? "Your following feed is empty" : "No reviews yet"}</p>
                  <p className="text-xs text-white/40 max-w-sm mx-auto">
                    {feedTab === "following" ? "Follow food lovers to see their latest reviews here." : "Share your first food experience with the community."}
                  </p>
                  <button
                    onClick={() => feedTab === "following" ? navigate("/app/critics") : user ? setIsLogModalOpen(true) : login()}
                    className="me-primary px-6 py-3 rounded-full font-semibold text-sm cursor-pointer"
                  >
                    {feedTab === "following" ? "Find food lovers" : "Log a meal"}
                  </button>
                </div>
              ) : (
                displayedReviews.map((review) => (
                  <ReviewCard key={review.id} review={review} />
                ))
              )}
            </motion.div>
          </AnimatePresence>

        </section>

        {/* ========================================================================= */}
        {/* 3. RIGHT SIDEBAR (Instagram Web "Suggested For You" Style)                 */}
        {/* ========================================================================= */}
        <aside className="hidden xl:flex flex-col gap-5 xl:col-span-3 sticky top-18 select-none pl-2">

          {/* 1. Current User Row */}
          <div className="flex items-center justify-between py-1">
            <Link to={profileLink} className="flex items-center gap-3 min-w-0 group">
              <div className="p-0.5 rounded-full bg-gradient-to-tr from-orange-500 via-amber-400 to-pink-500 shrink-0">
                <img
                  src={user?.photoURL || "https://ui-avatars.com/api/?name=Critic&background=random"}
                  alt="Avatar"
                  className="w-11 h-11 rounded-full object-cover border border-black"
                />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-black text-white group-hover:text-orange-400 transition-colors block truncate">
                  {dishdUser?.username || (user ? user.displayName?.toLowerCase().replace(/\s+/g, '') : "food_critic")}
                </span>
                <span className="text-xs text-white/50 block truncate">
                  {user?.displayName || "Food Critic"}
                </span>
              </div>
            </Link>
            <Link
              to={profileLink}
              className="text-xs font-bold text-orange-400 hover:text-orange-300 transition-colors"
            >
              Profile
            </Link>
          </div>

          {/* 2. Suggested Critics Header */}
          <div>
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-bold text-white/60">Suggested for you</span>
              <Link to="/app/critics" className="text-[11px] font-bold text-white hover:text-white/80 transition-colors">
                See All
              </Link>
            </div>

            {/* Critics List */}
            <div className="space-y-3 pt-1">
              {suggestedCritics.length > 0 ? (
                suggestedCritics.slice(0, 4).map(critic => {
                  const isFollowing = followedCritics.includes(critic.uid);
                  return (
                    <div key={critic.uid} className="flex items-center justify-between gap-2 p-1.5 rounded-2xl hover:bg-white/[0.03] transition-colors">
                      <Link
                        to={`/app/profile/${critic.username || critic.uid}`}
                        onClick={() => triggerHaptic()}
                        className="flex items-center gap-3 min-w-0 group"
                      >
                        <div className="relative shrink-0">
                          <img
                            src={critic.photoURL || `https://ui-avatars.com/api/?name=${critic.displayName || 'Critic'}`}
                            alt={critic.displayName || "Critic"}
                            className="w-10 h-10 rounded-full object-cover border border-white/10"
                          />
                          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-purple-500 rounded-full flex items-center justify-center border border-black shadow-sm">
                            <Sparkles size={8} className="text-white" />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold text-white group-hover:text-orange-400 transition-colors truncate">
                              {critic.username || critic.displayName?.toLowerCase().replace(/\s+/g, '') || "critic"}
                            </span>
                          </div>
                          <span className="text-[11px] text-white/40 block truncate">
                            {critic.stats?.followers || 0} followers • {critic.favoriteCuisines?.[0] || "Food Critic"}
                          </span>
                        </div>
                      </Link>

                      <motion.button
                        whileTap={{ scale: 0.92 }}
                        onClick={() => toggleFollow(critic.uid)}
                        className={`text-[11px] font-bold px-3 py-1 rounded-full border transition-all cursor-pointer shrink-0 ${isFollowing
                            ? "border-white/15 bg-white/5 text-white/50 hover:border-rose-500/40 hover:text-rose-400"
                            : "border-orange-500/40 bg-orange-500/10 text-orange-400 hover:bg-orange-500/20"
                          }`}
                      >
                        {isFollowing ? "Following" : "Follow"}
                      </motion.button>
                    </div>
                  );
                })
              ) : (
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                  <p className="text-[11px] text-white/40">Connect with fellow critics & foodies</p>
                  <Link to="/app/critics" className="text-xs font-bold text-orange-400 hover:text-orange-300 mt-1 inline-block">
                    Explore Critics →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* 3. Popular Spots Header */}
          <div className="pt-2 border-t border-white/5">
            <div className="flex items-center justify-between pb-2">
              <span className="text-xs font-bold text-white/60">Popular restaurants</span>
              <Link to="/app/restaurants" className="text-[11px] font-bold text-white hover:text-white/80 transition-colors">
                See All
              </Link>
            </div>

            <div className="space-y-2.5 pt-1">
              {popularRestaurants.length > 0 ? (
                popularRestaurants.map(spot => (
                  <Link
                    key={spot.id}
                    to={`/app/restaurant/${spot.id}`}
                    onClick={() => triggerHaptic()}
                    className="flex items-center gap-3 group"
                  >
                    <img
                      src={spot.image || "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4"}
                      alt={spot.name}
                      className="w-10 h-10 rounded-xl object-cover border border-white/10 group-hover:scale-105 transition-transform shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white group-hover:text-orange-400 transition-colors truncate">
                          {spot.name}
                        </span>
                        <span className="text-[11px] font-bold text-amber-400 shrink-0 font-mono">
                          ★ {spot.rating}
                        </span>
                      </div>
                      <p className="text-[10px] text-white/40 truncate">{spot.location}</p>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 text-center">
                  <p className="text-[11px] text-white/40">Discover top dining destinations</p>
                  <Link to="/app/restaurants" className="text-xs font-bold text-orange-400 hover:text-orange-300 mt-1 inline-block">
                    Browse Restaurants →
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* 4. Instagram Web Minimalist Footer */}
          <div className="pt-4 border-t border-white/5 space-y-2 text-[11px] text-white/30">
            <div className="flex flex-wrap gap-x-2 gap-y-1">
              <Link to="/privacy" className="hover:underline">Privacy</Link>
              <span>•</span>
              <Link to="/delete-account" className="hover:underline">Delete Account</Link>
              <span>•</span>
              <Link to="/app/trails" className="hover:underline">Trails</Link>
              <span>•</span>
              <Link to="/app/map" className="hover:underline">Radar</Link>
              <span>•</span>
              <span>Guidelines</span>
            </div>
            <p className="font-mono text-[10px] text-white/20 uppercase tracking-wider">
              © 2026 MADEATER
            </p>
          </div>

        </aside>

      </div>

      {/* Associated Modals */}
      <LogMealModal isOpen={isLogModalOpen} onClose={() => setIsLogModalOpen(false)} />
      <CravingUploadModal isOpen={isCravingModalOpen} onClose={() => setIsCravingModalOpen(false)} />
      <CravingMatcherModal isOpen={isMatcherOpen} onClose={() => setIsMatcherOpen(false)} />
      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <SettingsOverlay isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} onEditProfile={() => navigate(profileLink)} />
    </div>
  );
}
