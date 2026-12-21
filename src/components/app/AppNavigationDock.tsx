import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Home, 
  Compass,
  Plus, 
  Clapperboard, 
  User, 
  Flame, 
  Sparkles, 
  Navigation, 
  Dna, 
  Trophy,
  Bookmark,
  Video
} from 'lucide-react';
import { useAuth } from '../../App';
import { LogMealModal } from '../LogMealModal';
import { CravingUploadModal } from '../CravingUploadModal';
import { CravingMatcherModal } from '../CravingMatcherModal';
import { TasteQuizModal } from '../TasteQuizModal';
import { CriticQuestsModal } from '../CriticQuestsModal';
import { QuickActionDrawer } from '../QuickActionDrawer';
import { motion, AnimatePresence } from 'motion/react';
import { triggerHaptic } from '../../services/nativeService';

export function AppNavigationDock() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, dishdUser, login } = useAuth();
  const currentPhoto = dishdUser?.photoURL || user?.photoURL;
  const userDisplayName = dishdUser?.displayName || user?.displayName || "Profile";
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isCravingModalOpen, setIsCravingModalOpen] = useState(false);
  const [isMatcherOpen, setIsMatcherOpen] = useState(false);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isQuestsOpen, setIsQuestsOpen] = useState(false);
  const [showActionMenu, setShowActionMenu] = useState(false);

  useEffect(() => { setShowActionMenu(false); }, [location.pathname]);
  useEffect(() => {
    if (!showActionMenu) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setShowActionMenu(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [showActionMenu]);

  const isFeedActive = 
    location.pathname === '/app' || 
    location.pathname === '/app/';

  const isExploreActive = /^\/(?:app\/)?(?:explore|dishes|dish|restaurants|restaurant|map|critics|trails|lists|list|journal)(?:\/|$)/.test(location.pathname);

  const isCravingsActive = 
    location.pathname.startsWith('/app/cravings') ||
    location.pathname.startsWith('/cravings');

  const isProfileActive = 
    location.pathname.startsWith('/app/profile') || 
    location.pathname.startsWith('/profile');

  const profilePath = user ? `/app/profile/${dishdUser?.username || user.uid}` : '/app';

  return (
    <>
      <nav aria-label="Main navigation" className="me-dock-wrap fixed bottom-0 left-0 right-0 z-50 pointer-events-none lg:hidden">
        <div className="max-w-md mx-auto px-3">
          <div className="me-dock w-full pointer-events-auto flex items-center justify-between relative select-none touch-manipulation">
            
            {/* 1. Home Feed */}
            <Link
              to="/app" aria-current={isFeedActive ? "page" : undefined}
              onClick={() => triggerHaptic()}
              className={`me-dock-tab flex-1 flex flex-col items-center justify-center rounded-xl transition-colors relative ${
                isFeedActive ? 'me-tab-active' : 'me-tab-inactive'
              }`}
            >
              <Home size={20} className={isFeedActive ? 'fill-orange-400/20 stroke-[2.5]' : 'stroke-[1.75]'} />
              <span className="me-dock-label">Feed</span>
              {isFeedActive && (
                <motion.div 
                  layoutId="dockActiveDot"
                  className="w-1 h-1 rounded-full bg-orange-500 absolute -bottom-0.5 shadow-[0_0_6px_rgba(249,115,22,1)]"
                />
              )}
            </Link>

            {/* 2. Cravings (Video Reels) - Slot #2 */}
            <Link
              to="/app/cravings" aria-current={isCravingsActive ? "page" : undefined}
              onClick={() => triggerHaptic()}
              className={`me-dock-tab flex-1 flex flex-col items-center justify-center rounded-xl transition-colors relative ${
                isCravingsActive ? 'me-tab-active' : 'me-tab-inactive'
              }`}
            >
              <div className="relative">
                <Clapperboard size={20} className={isCravingsActive ? 'fill-orange-400/20 stroke-[2.5]' : 'stroke-[1.75]'} />

              </div>
              <span className="me-dock-label">Cravings</span>
              {isCravingsActive && (
                <motion.div 
                  layoutId="dockActiveDot"
                  className="w-1 h-1 rounded-full bg-orange-500 absolute -bottom-0.5 shadow-[0_0_6px_rgba(249,115,22,1)]"
                />
              )}
            </Link>

            {/* 3. CENTER CREATE BUTTON (+) */}
            <div className="relative px-1 shrink-0">
              <motion.button
                whileTap={{ scale: 0.88 }}
                onClick={() => {
                  triggerHaptic();
                  if (!user) {
                    login();
                    return;
                  }
                  setShowActionMenu(!showActionMenu);
                }}
                className="me-create rounded-2xl flex items-center justify-center cursor-pointer"
                title="Create or Log" aria-label="Create or log" aria-expanded={showActionMenu}
              >
                <Plus size={26} className={`transition-transform duration-300 stroke-[3] ${showActionMenu ? 'rotate-45' : ''}`} />
              </motion.button>
            </div>

            {/* 4. Food Radar (Live Map) - Slot #4 */}
            <Link
              to="/app/explore" aria-current={isExploreActive ? "page" : undefined}
              onClick={() => triggerHaptic()}
              className={`me-dock-tab flex-1 flex flex-col items-center justify-center rounded-xl transition-colors relative ${
                isExploreActive ? 'me-tab-active' : 'me-tab-inactive'
              }`}
            >
              <Compass size={20} className={isExploreActive ? 'fill-orange-400/20 stroke-[2.5]' : 'stroke-[1.75]'} />
              <span className="me-dock-label">Explore</span>
              {isExploreActive && (
                <motion.div 
                  layoutId="dockActiveDot"
                  className="w-1 h-1 rounded-full bg-orange-500 absolute -bottom-0.5 shadow-[0_0_6px_rgba(249,115,22,1)]"
                />
              )}
            </Link>

            {/* 5. Profile */}
            <button aria-current={isProfileActive ? "page" : undefined}
              onClick={() => {
                triggerHaptic();
                if (!user) {
                  login('/app/profile');
                } else {
                  navigate(profilePath);
                }
              }}
              className={`me-dock-tab flex-1 flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer relative ${
                isProfileActive ? 'me-tab-active' : 'me-tab-inactive'
              }`}
            >
              {currentPhoto ? (
                <div className={`w-5.5 h-5.5 rounded-full p-0.5 border transition-all ${
                  isProfileActive ? 'border-orange-400 shadow-[0_0_8px_rgba(249,115,22,0.5)]' : 'border-white/30'
                }`}>
                  <img 
                    src={currentPhoto} 
                    alt="Profile" 
                    referrerPolicy="no-referrer"
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(userDisplayName)}&background=f97316&color=fff&bold=true`;
                    }}
                    className="w-full h-full rounded-full object-cover" 
                  />
                </div>
              ) : (
                <User size={20} className={isProfileActive ? 'fill-orange-400/20 stroke-[2.5]' : 'stroke-[1.75]'} />
              )}
              <span className="me-dock-label">Profile</span>
              {isProfileActive && (
                <motion.div 
                  layoutId="dockActiveDot"
                  className="w-1 h-1 rounded-full bg-orange-500 absolute -bottom-0.5 shadow-[0_0_6px_rgba(249,115,22,1)]"
                />
              )}
            </button>

          </div>
        </div>
      </nav>

      {/* Floating Action Modal Sheet */}
      <AnimatePresence>
        {showActionMenu && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowActionMenu(false)}
              className="fixed inset-0 bg-black/70 z-[200]"
            />
            <motion.div
              initial={{ opacity: 0, y: 120, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 120, scale: 0.95 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className="me-create-sheet fixed left-3 right-3 max-w-md mx-auto rounded-3xl p-4 z-[210]"
            >
              <div className="flex justify-between items-center mb-3"><h2 className="me-editorial text-2xl">Create & discover</h2><button aria-label="Close creation menu" onClick={() => setShowActionMenu(false)} className="me-icon-button rounded-full text-xl">×</button></div>
              
              <div className="space-y-2">
                {/* 1. Log an Eat */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    setIsLogModalOpen(true);
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-orange-500/20 text-orange-400 flex items-center justify-center shrink-0">
                    <Plus size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Log an Eat / Try</span>
                    <span className="text-xs text-white/60">Save dish review with ratings, notes & photo</span>
                  </div>
                </button>

                {/* 2. Post a Video Craving Reel */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    setIsCravingModalOpen(true);
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                    <Video size={20} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Post Craving Reel</span>
                    <span className="text-xs text-white/60">Share short vertical food video or bite reaction</span>
                  </div>
                </button>

                {/* 3. Craving Matcher */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    setIsMatcherOpen(true);
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-pink-500/20 text-pink-400 flex items-center justify-center shrink-0">
                    <Flame size={20} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Craving Matcher</span>
                    <span className="text-xs text-white/60">Swipe dishes solo or live with friends</span>
                  </div>
                </button>

                {/* 4. Food Crawls & Trails */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    navigate('/app/trails');
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Navigation size={20} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Food Crawls & Trails</span>
                    <span className="text-xs text-white/60">Explore curated multi-stop food itineraries</span>
                  </div>
                </button>

                {/* 5. Food Lists */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    navigate('/app/lists');
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                    <Bookmark size={20} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Food Lists & Guides</span>
                    <span className="text-xs text-white/60">Curated bucket lists and saved culinary spots</span>
                  </div>
                </button>

                {/* 6. Taste DNA Quiz */}
                <button
                  onClick={() => {
                    triggerHaptic();
                    setIsQuizOpen(true);
                    setShowActionMenu(false);
                  }}
                  className="w-full flex items-center gap-3.5 p-3 rounded-2xl bg-zinc-900/90 hover:bg-zinc-850 border border-white/10 active:scale-98 transition-all text-left group cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center shrink-0">
                    <Dna size={20} />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold text-white">Taste DNA Quiz</span>
                    <span className="text-xs text-white/60">Discover your unique flavor fingerprint</span>
                  </div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Associated Modals */}
      <LogMealModal 
        isOpen={isLogModalOpen} 
        onClose={() => setIsLogModalOpen(false)} 
      />

      <CravingUploadModal
        isOpen={isCravingModalOpen}
        onClose={() => setIsCravingModalOpen(false)}
      />

      <CravingMatcherModal 
        isOpen={isMatcherOpen} 
        onClose={() => setIsMatcherOpen(false)} 
      />

      <TasteQuizModal 
        isOpen={isQuizOpen} 
        onClose={() => setIsQuizOpen(false)} 
      />

      <CriticQuestsModal
        isOpen={isQuestsOpen}
        onClose={() => setIsQuestsOpen(false)}
      />

      {/* Quick Action Drawer */}
      <QuickActionDrawer
        onOpenLogMeal={() => setIsLogModalOpen(true)}
        onOpenCravingMatcher={() => setIsMatcherOpen(true)}
        onOpenTrails={() => navigate('/app/trails')}
        onOpenTasteQuiz={() => setIsQuizOpen(true)}
        onOpenQuests={() => setIsQuestsOpen(true)}
      />
    </>
  );
}

