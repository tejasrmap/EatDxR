/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AppExplore } from "./pages/AppExplore";
import React, { useEffect, useState, createContext, useContext, ReactNode, ErrorInfo, Component, lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "./components/ThemeProvider";
import { AdminSeed } from "./components/AdminSeed";
import { Toaster, toast } from "sonner";
import { User as DishdUser } from "./types";
import { auth } from "./firebase";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { EditProfileModal } from "./components/EditProfileModal";
import { isNative } from "./services/nativeService";
import { 
  getProfile, 
  getProfileByEmail,
  upsertProfile, 
  ensureProfile, 
  onSupabaseAuthStateChange, 
  getCurrentSession, 
  signOutUser 
} from "./services/supabaseService";

// Website Components
import { WebsiteLayout } from "./components/website/WebsiteLayout";
import { WebsiteHome } from "./pages/WebsiteHome";
import { MadeaterSplashIntro } from "./components/MadeaterSplashIntro";
import { NativeBackHandler } from "./components/NativeBackHandler";

// Custom App Components
import { AppLayout } from "./components/app/AppLayout";
import { CustomAppHome } from "./pages/CustomAppHome";

// Shared Madeater Feature Views
const CravingsFeed = lazy(() => import("./components/CravingsFeed").then(module => ({ default: module.CravingsFeed })));
const DishesDirectory = lazy(() => import("./components/DishesDirectory").then(module => ({ default: module.DishesDirectory })));
const DishPage = lazy(() => import("./components/DishPage").then(module => ({ default: module.DishPage })));
const FoodLists = lazy(() => import("./components/FoodLists").then(module => ({ default: module.FoodLists })));
const ListDetail = lazy(() => import("./components/ListDetail").then(module => ({ default: module.ListDetail })));
const FoodMap = lazy(() => import("./components/FoodMap").then(module => ({ default: module.FoodMap })));
const YearInFood = lazy(() => import("./components/YearInFood").then(module => ({ default: module.YearInFood })));
const Profile = lazy(() => import("./components/Profile").then(module => ({ default: module.Profile })));
const Restaurant = lazy(() => import("./components/Restaurant").then(module => ({ default: module.Restaurant })));
const Restaurants = lazy(() => import("./components/Restaurants").then(module => ({ default: module.Restaurants })));
const Critics = lazy(() => import("./components/Critics").then(module => ({ default: module.Critics })));
const Journal = lazy(() => import("./components/Journal").then(module => ({ default: module.Journal })));
const FoodTrails = lazy(() => import("./components/FoodTrails").then(module => ({ default: module.FoodTrails })));
import { ApecERPPrivacy } from "./pages/ApecERPPrivacy";
import { MadeaterPrivacy } from "./pages/MadeaterPrivacy";
import { AccountDeletion } from "./pages/AccountDeletion";

// --- Error Boundary ---
interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-3xl font-bold mb-4 serif italic text-white">Something went wrong.</h1>
          <p className="text-white/60 mb-8 max-w-md">
            {this.state.error?.message.startsWith('{') 
              ? "A database error occurred. Please check your permissions." 
              : this.state.error?.message || "An unexpected error occurred."}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="px-8 py-2.5 rounded-full bg-white text-black font-bold text-xs uppercase tracking-wider"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

import { AuthModal } from "./components/AuthModal";

// --- Auth Context ---
export interface AuthUser {
  uid: string;
  id: string;
  email?: string | null;
  displayName?: string | null;
  photoURL?: string | null;
  emailVerified?: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  dishdUser: DishdUser | null;
  loading: boolean;
  login: (redirectUrl?: string) => void;
  logout: () => Promise<void>;
  isAuthModalOpen: boolean;
  openAuthModal: (redirectUrl?: string) => void;
  closeAuthModal: () => void;
  updateDishdUser: (updated: Partial<DishdUser>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [dishdUser, setDishdUser] = useState<DishdUser | null>(() => {
    try {
      const cached = localStorage.getItem("madeater_dishd_user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [onboardingDismissed, setOnboardingDismissed] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const syncUser = async (sessionUser: any) => {
      if (!sessionUser) {
        // Also check if fallback firebase user is signed in
        if (auth.currentUser) {
          const fb = auth.currentUser;
          const mapped: AuthUser = {
            uid: fb.uid,
            id: fb.uid,
            email: fb.email,
            displayName: fb.displayName,
            photoURL: fb.photoURL,
            emailVerified: fb.emailVerified
          };
          if (!isMounted) return;
          setUser(mapped);
          let profile = await getProfile(fb.uid);
          if (!profile) {
            await ensureProfile(fb.uid, fb.displayName || undefined, fb.photoURL || undefined, fb.email || undefined);
            profile = await getProfile(fb.uid);
          }
          if (profile && isMounted) {
            setDishdUser(profile);
            localStorage.setItem("madeater_dishd_user", JSON.stringify(profile));
          }
          if (isMounted) setLoading(false);
          return;
        }

        if (isMounted) {
          setUser(null);
          setDishdUser(null);
          localStorage.removeItem("madeater_dishd_user");
          setLoading(false);

          const prompted = sessionStorage.getItem("madeater_initial_login_prompted");
          if (!prompted) {
            sessionStorage.setItem("madeater_initial_login_prompted", "true");
            setTimeout(() => {
              if (isMounted) setIsAuthModalOpen(true);
            }, 400);
          }
        }
        return;
      }

      const mapped: AuthUser = {
        uid: sessionUser.id,
        id: sessionUser.id,
        email: sessionUser.email,
        displayName: sessionUser.user_metadata?.display_name || sessionUser.user_metadata?.full_name || sessionUser.email?.split('@')[0] || "Food Lover",
        photoURL: sessionUser.user_metadata?.avatar_url || sessionUser.user_metadata?.picture || `https://api.dicebear.com/7.x/bottts/svg?seed=${sessionUser.id}`,
        emailVerified: !!sessionUser.email_confirmed_at
      };

      if (!isMounted) return;
      setUser(mapped);

      try {
        let profile = await getProfile(sessionUser.id);

        // If no profile found by auth ID, check if an existing profile exists for this email!
        if (!profile && sessionUser.email) {
          const existingByEmail = await getProfileByEmail(sessionUser.email);
          if (existingByEmail) {
            profile = { ...existingByEmail, uid: sessionUser.id };
            // Auto-link existing profile in Supabase to this session auth ID
            if (existingByEmail.uid !== sessionUser.id) {
              try {
                const { supabase } = await import("./supabase");
                await supabase.from('profiles').update({ id: sessionUser.id }).eq('id', existingByEmail.uid);
                await supabase.from('cravings').update({ user_id: sessionUser.id }).eq('user_id', existingByEmail.uid);
                await supabase.from('reviews').update({ user_id: sessionUser.id }).eq('user_id', existingByEmail.uid);
                await supabase.from('lists').update({ user_id: sessionUser.id }).eq('user_id', existingByEmail.uid);
              } catch (linkErr) {
                console.warn("[App] Error auto-linking profile by email:", linkErr);
              }
            }
          }
        }

        if (!profile) {
          const defaultUsername = (mapped.displayName || 'critic').toLowerCase().replace(/[^a-z0-9]/g, '_').slice(0, 15);
          const newUser: DishdUser = {
            uid: sessionUser.id,
            displayName: mapped.displayName || "Food Lover",
            email: sessionUser.email || "",
            photoURL: mapped.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${sessionUser.id}`,
            username: defaultUsername,
            bio: "Food critic on Madeater",
            tasteDNA: {
              spice: 60,
              indian: 75,
              nonVeg: 50,
              asian: 40,
              desserts: 50,
              coffee: 70,
              personaTitle: "The Flavor Explorer"
            },
            stats: {
              mealsLogged: 0,
              reviewsWritten: 0,
              followers: 0,
              following: 0,
              followingList: []
            },
            createdAt: new Date().toISOString()
          };
          await upsertProfile(newUser);
          profile = newUser;
        }
        if (isMounted) {
          setDishdUser(profile);
          localStorage.setItem("madeater_dishd_user", JSON.stringify(profile));
        }
      } catch (err) {
        console.warn("[App] Error syncing Supabase profile:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    // 1. Check current Supabase session on startup
    getCurrentSession().then(session => {
      if (session?.user) {
        syncUser(session.user);
      } else {
        // Fallback check to see if Firebase was active
        const unsubscribeFb = onAuthStateChanged(auth, (fbUser) => {
          if (fbUser) {
            syncUser({
              id: fbUser.uid,
              email: fbUser.email,
              user_metadata: {
                display_name: fbUser.displayName,
                avatar_url: fbUser.photoURL
              },
              email_confirmed_at: fbUser.emailVerified ? new Date().toISOString() : null
            });
          } else {
            syncUser(null);
          }
        });
        return () => unsubscribeFb();
      }
    });

    // 2. Real-time Supabase auth state change subscription
    const { data: authSub } = onSupabaseAuthStateChange((event, session) => {
      if (session?.user) {
        syncUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        if (isMounted) {
          setUser(null);
          setDishdUser(null);
          localStorage.removeItem("madeater_dishd_user");
        }
      }
    });

    return () => {
      isMounted = false;
      authSub?.subscription?.unsubscribe();
    };
  }, []);

  const logout = async () => {
    try {
      await signOutUser();
      await signOut(auth).catch(() => {});
      setDishdUser(null);
      setUser(null);
      localStorage.removeItem("madeater_dishd_user");
      toast.success("Logged out successfully.");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const updateDishdUser = (updated: Partial<DishdUser>) => {
    setDishdUser(prev => {
      if (!prev) return null;
      const next = { ...prev, ...updated };
      try {
        localStorage.setItem("madeater_dishd_user", JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);

  const login = (targetUrl?: string) => {
    if (targetUrl) setRedirectUrl(targetUrl);
    setIsAuthModalOpen(true);
  };

  const openAuthModal = (targetUrl?: string) => {
    if (targetUrl) setRedirectUrl(targetUrl);
    setIsAuthModalOpen(true);
  };

  const isOnboarding = !onboardingDismissed && !!user && !!dishdUser && (!dishdUser.username || dishdUser.username === "");

  return (
    <AuthContext.Provider 
      value={{ 
        user, 
        dishdUser, 
        loading, 
        login, 
        logout, 
        isAuthModalOpen, 
        openAuthModal, 
        closeAuthModal: () => { setIsAuthModalOpen(false); setRedirectUrl(null); },
        updateDishdUser
      }}
    >
      {children}
      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => { setIsAuthModalOpen(false); setRedirectUrl(null); }} 
        redirectUrl={redirectUrl}
        onRedirectDone={() => setRedirectUrl(null)}
      />
      {isOnboarding && (
        <EditProfileModal 
          isOpen={true} 
          onClose={() => setOnboardingDismissed(true)} 
          user={dishdUser} 
          isOnboarding={true} 
        />
      )}
    </AuthContext.Provider>
  );
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return null;
  
  if (user?.email !== 'tejag.vijay@gmail.com') {
    return <Navigate to="/" replace />;
  }
  
  return <>{children}</>;
}

function MyProfileRoute() {
  const { user, dishdUser, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-orange-500" />
      </div>
    );
  }
  
  const isAppMode = isNative || location.pathname.startsWith("/app");
  if (!user) {
    return <Navigate to={isAppMode ? "/app" : "/"} replace />;
  }
  
  const handle = dishdUser?.username || user.uid;
  const target = isAppMode ? `/app/profile/${handle}` : `/profile/${handle}`;
  return <Navigate to={target} replace />;
}

export function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" storageKey={isNative ? "madeater-website-theme-v1" : "eatdxr-theme"}>
        <Router>
          <AuthProvider>
            <MadeaterSplashIntro />
            <NativeBackHandler />
            <Suspense fallback={<div role="status" className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-3"><div className="h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" /><span className="text-sm">Loading Madeater…</span></div>}>
            <Routes>
              {/* 1. PUBLIC WEBSITE ROUTES (Wrapped in WebsiteLayout on web, AppLayout on Native APK) */}
              <Route 
                path="/" 
                element={
                  isNative ? (
                    <Navigate to="/app" replace />
                  ) : (
                    <WebsiteLayout>
                      <WebsiteHome />
                    </WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/cravings" 
                element={
                  isNative ? (
                    <AppLayout><CravingsFeed /></AppLayout>
                  ) : (
                    <WebsiteLayout><CravingsFeed /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/dishes" 
                element={
                  isNative ? (
                    <AppLayout><DishesDirectory /></AppLayout>
                  ) : (
                    <WebsiteLayout><DishesDirectory /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/explore" 
                element={
                  isNative ? (
                    <AppLayout><DishesDirectory /></AppLayout>
                  ) : (
                    <WebsiteLayout><DishesDirectory /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/dish/:dishId" 
                element={
                  isNative ? (
                    <AppLayout><DishPage /></AppLayout>
                  ) : (
                    <WebsiteLayout><DishPage /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/restaurants" 
                element={
                  isNative ? (
                    <AppLayout><Restaurants /></AppLayout>
                  ) : (
                    <WebsiteLayout><Restaurants /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/restaurant/:restaurantId" 
                element={
                  isNative ? (
                    <AppLayout><Restaurant /></AppLayout>
                  ) : (
                    <WebsiteLayout><Restaurant /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/map" 
                element={
                  isNative ? (
                    <AppLayout><FoodMap /></AppLayout>
                  ) : (
                    <WebsiteLayout><FoodMap /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/critics" 
                element={
                  isNative ? (
                    <AppLayout><Critics /></AppLayout>
                  ) : (
                    <WebsiteLayout><Critics /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/lists" 
                element={
                  isNative ? (
                    <AppLayout><FoodLists /></AppLayout>
                  ) : (
                    <WebsiteLayout><FoodLists /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/list/:listId" 
                element={
                  isNative ? (
                    <AppLayout><ListDetail /></AppLayout>
                  ) : (
                    <WebsiteLayout><ListDetail /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/journal" 
                element={
                  isNative ? (
                    <AppLayout><Journal /></AppLayout>
                  ) : (
                    <WebsiteLayout><Journal /></WebsiteLayout>
                  )
                } 
              />
              <Route 
                path="/wrapped" 
                element={
                  isNative ? (
                    <AppLayout><YearInFood /></AppLayout>
                  ) : (
                    <WebsiteLayout><YearInFood /></WebsiteLayout>
                  )
                } 
              />

              {/* 2. APP EXPERIENCE ROUTES (Fully accessible on laptop and Android APK in AppLayout) */}
              <Route 
                path="/app" 
                element={
                  <AppLayout>
                    <CustomAppHome />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/cravings" 
                element={
                  <AppLayout>
                    <CravingsFeed />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/dishes" 
                element={
                  <AppLayout>
                    <DishesDirectory />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/explore" 
                element={
                  <AppLayout>
                    <AppExplore />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/dish/:dishId" 
                element={
                  <AppLayout>
                    <DishPage />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/restaurants" 
                element={
                  <AppLayout>
                    <Restaurants />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/restaurant/:restaurantId" 
                element={
                  <AppLayout>
                    <Restaurant />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/map" 
                element={
                  <AppLayout>
                    <FoodMap />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/critics" 
                element={
                  <AppLayout>
                    <Critics />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/trails" 
                element={
                  <AppLayout>
                    <FoodTrails />
                  </AppLayout>
                } 
              />
              <Route 
                path="/trails" 
                element={
                  <WebsiteLayout>
                    <FoodTrails />
                  </WebsiteLayout>
                } 
              />
              <Route 
                path="/app/lists" 
                element={
                  <AppLayout>
                    <FoodLists />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/list/:listId" 
                element={
                  <AppLayout>
                    <ListDetail />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/profile/:userId" 
                element={
                  <AppLayout>
                    <Profile />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/journal" 
                element={
                  <AppLayout>
                    <Journal />
                  </AppLayout>
                } 
              />
              <Route 
                path="/app/wrapped" 
                element={
                  <AppLayout>
                    <YearInFood />
                  </AppLayout>
                } 
              />

              {/* Personal Profile Routes */}
              <Route path="/app/profile" element={<MyProfileRoute />} />
              <Route path="/profile" element={<MyProfileRoute />} />

              {/* Profile Route for /profile/:userId */}
              <Route 
                path="/profile/:userId" 
                element={
                  <WebsiteLayout>
                    <Profile />
                  </WebsiteLayout>
                } 
              />

              {/* Admin Route */}
              <Route 
                path="/admin/seed" 
                element={
                  <AdminRoute>
                    <WebsiteLayout>
                      <AdminSeed />
                    </WebsiteLayout>
                  </AdminRoute>
                } 
              />

              {/* Privacy Policy Routes (Google Play & Web) */}
              <Route path="/privacy" element={<MadeaterPrivacy />} />
              <Route path="/madeater/privacy" element={<MadeaterPrivacy />} />
              <Route path="/apecerp/privacy" element={<ApecERPPrivacy />} />

              {/* Account Deletion Routes (Google Play Mandate) */}
              <Route path="/delete-account" element={<AccountDeletion />} />
              <Route path="/account-deletion" element={<AccountDeletion />} />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            </Suspense>
            <Toaster position="bottom-right" />
          </AuthProvider>
        </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
export default App;
