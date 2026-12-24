import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { 
  ArrowLeft,
  Search,
  Bookmark,
  History,
  Activity,
  Bell,
  Clock,
  Lock,
  Star,
  Ban,
  MessageCircle,
  MessageSquare,
  AtSign,
  Share2,
  ShieldCheck,
  Sun,
  Moon,
  Smartphone,
  Download,
  Accessibility,
  Volume2,
  BarChart2,
  HelpCircle,
  FileText,
  UserPlus,
  LogOut,
  Trash2,
  ChevronRight,
  X,
  User,
  Layers,
  Radio,
  Users,
  UserX,
  SlidersHorizontal,
  Type,
  VolumeX,
  Heart,
  Sliders,
  Sparkles,
  Shield,
  Dna,
  Check,
  Flame,
  Utensils,
  CheckCircle2,
  BellOff,
  Camera,
  MapPin,
  Crown
} from "lucide-react";
import { useAuth } from "../App";
import { useTheme } from "./ThemeProvider";
import { 
  triggerHaptic, 
  isNative 
} from "../services/nativeService";
import { Geolocation } from "@capacitor/geolocation";
import { Camera as CapCamera } from "@capacitor/camera";
import { PushNotifications } from "@capacitor/push-notifications";
import { toast } from "sonner";

interface SettingsOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onEditProfile?: () => void;
}

interface SettingItem {
  label: string;
  icon: React.ReactNode;
  action: () => void;
  value?: string;
  badge?: string;
  isDestructive?: boolean;
}

interface SettingSection {
  title: string;
  items: SettingItem[];
}

type SubView = 
  | null 
  | "account_privacy" 
  | "close_friends" 
  | "notifications" 
  | "like_counts" 
  | "content_preferences"
  | "device_permissions"
  | "data_saver"
  | "hidden_words"
  | "madeater_plus"
  | "appearance";

import { getTopCritics } from "../services/supabaseService";

export const SettingsOverlay: React.FC<SettingsOverlayProps> = ({ 
  isOpen, 
  onClose,
  onEditProfile
}) => {
  const { user, dishdUser, logout, openAuthModal } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSubView, setActiveSubView] = useState<SubView>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocus.current = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    return () => {
      cancelAnimationFrame(frame);
      previousFocus.current?.focus();
    };
  }, [isOpen]);

  // 1. Account Privacy State
  const [isPrivate, setIsPrivate] = useState<boolean>(() => {
    return localStorage.getItem("madeater_account_privacy") === "private";
  });

  // 2. Close Friends State
  const [closeFriends, setCloseFriends] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("madeater_close_friends");
      if (saved && saved.includes("priya_eats")) {
        localStorage.removeItem("madeater_close_friends");
        return [];
      }
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [friendSearch, setFriendSearch] = useState("");
  const [criticsList, setCriticsList] = useState<{ id: string; name: string; username: string; photo: string }[]>([]);

  useEffect(() => {
    if (!isOpen || activeSubView !== "close_friends") return;
    let cancelled = false;
    getTopCritics(30).then((users) => {
      if (cancelled) return;
      setCriticsList(users.filter(u => u.uid !== user?.uid).map(u => ({
        id: u.uid,
        name: u.displayName || u.username || "Food Critic",
        username: u.username || "critic",
        photo: u.photoURL || `https://api.dicebear.com/7.x/bottts/svg?seed=${u.uid}`
      })));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [isOpen, activeSubView, user?.uid]);

  // 3. Notifications Config State
  const [notifConfig, setNotifConfig] = useState(() => {
    try {
      const saved = localStorage.getItem("madeater_notifications_config");
      return saved ? JSON.parse(saved) : {
        pauseAll: false,
        likes: true,
        comments: true,
        newFollowers: true,
        nearbyDrops: true,
        mealReminders: true
      };
    } catch {
      return {
        pauseAll: false,
        likes: true,
        comments: true,
        newFollowers: true,
        nearbyDrops: true,
        mealReminders: true
      };
    }
  });

  // 4. Like & Share Counts State
  const [hideLikeCounts, setHideLikeCounts] = useState<boolean>(() => {
    return localStorage.getItem("madeater_hide_like_counts") === "true";
  });

  // 5. Content Preferences State
  const [contentPrefs, setContentPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem("madeater_content_preferences");
      return saved ? JSON.parse(saved) : {
        dietary: ["Halal", "Non-Veg"],
        spiceTolerance: "Spicy",
        preferredCuisines: ["Biryani & Hyderabadi", "South Indian", "Pan-Asian"]
      };
    } catch {
      return {
        dietary: ["Halal", "Non-Veg"],
        spiceTolerance: "Spicy",
        preferredCuisines: ["Biryani & Hyderabadi", "South Indian", "Pan-Asian"]
      };
    }
  });

  // 6. Additional Activated Settings States
  const [dataSaver, setDataSaver] = useState<boolean>(() => {
    return localStorage.getItem("madeater_data_saver") === "true";
  });

  const [hiddenWords, setHiddenWords] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("madeater_hidden_words");
      return saved ? JSON.parse(saved) : ["stale", "spoiled", "raw egg"];
    } catch {
      return ["stale", "spoiled", "raw egg"];
    }
  });
  const [newWordInput, setNewWordInput] = useState("");

  const [isVip, setIsVip] = useState<boolean>(() => {
    return localStorage.getItem("madeater_vip_critic") === "true";
  });


  useEffect(() => {
    if (!isOpen) {
      setActiveSubView(null);
      setSearchQuery("");
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Tab" && panelRef.current) {
        const items = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]'
        )).filter(el => el.getClientRects().length > 0);
        if (items.length) {
          const first = items[0], last = items[items.length - 1];
          if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
            e.preventDefault(); last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault(); first.focus();
          }
        }
      }
      if (e.key === "Escape") {
        if (activeSubView) {
          setActiveSubView(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, activeSubView, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const username = dishdUser?.username || user?.displayName?.toLowerCase().replace(/\s+/g, "_") || "critic";
  const userPhoto = dishdUser?.photoURL || user?.photoURL;

  // Handlers for the 5 full-fledged settings
  const handleTogglePrivacy = () => {
    triggerHaptic();
    const nextVal = !isPrivate;
    setIsPrivate(nextVal);
    localStorage.setItem("madeater_account_privacy", nextVal ? "private" : "public");
    window.dispatchEvent(new Event("storage"));
    toast.success(nextVal ? "Account set to Private" : "Account set to Public");
  };

  const handleToggleCloseFriend = (criticId: string) => {
    triggerHaptic();
    setCloseFriends(prev => {
      const next = prev.includes(criticId) ? prev.filter(id => id !== criticId) : [...prev, criticId];
      localStorage.setItem("madeater_close_friends", JSON.stringify(next));
      return next;
    });
  };

  const handleToggleNotifKey = (key: string) => {
    triggerHaptic();
    setNotifConfig((prev: any) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("madeater_notifications_config", JSON.stringify(next));
      toast.success("Notification preferences updated");
      return next;
    });
  };

  const handleToggleHideLikeCounts = () => {
    triggerHaptic();
    const nextVal = !hideLikeCounts;
    setHideLikeCounts(nextVal);
    localStorage.setItem("madeater_hide_like_counts", nextVal ? "true" : "false");
    window.dispatchEvent(new Event("madeater_like_counts_changed"));
    toast.success(nextVal ? "Like and view counts hidden" : "Like and view counts visible");
  };

  const handleToggleDietary = (rule: string) => {
    triggerHaptic();
    setContentPrefs((prev: any) => {
      const currentDietary: string[] = prev.dietary || [];
      const nextDietary = currentDietary.includes(rule)
        ? currentDietary.filter(r => r !== rule)
        : [...currentDietary, rule];
      const next = { ...prev, dietary: nextDietary };
      localStorage.setItem("madeater_content_preferences", JSON.stringify(next));
      return next;
    });
  };

  const handleSelectSpice = (spice: string) => {
    triggerHaptic();
    setContentPrefs((prev: any) => {
      const next = { ...prev, spiceTolerance: spice };
      localStorage.setItem("madeater_content_preferences", JSON.stringify(next));
      toast.success(`Spice tolerance set to ${spice}`);
      return next;
    });
  };

  const handleToggleCuisine = (cuisine: string) => {
    triggerHaptic();
    setContentPrefs((prev: any) => {
      const currentCuisines: string[] = prev.preferredCuisines || [];
      const nextCuisines = currentCuisines.includes(cuisine)
        ? currentCuisines.filter(c => c !== cuisine)
        : [...currentCuisines, cuisine];
      const next = { ...prev, preferredCuisines: nextCuisines };
      localStorage.setItem("madeater_content_preferences", JSON.stringify(next));
      return next;
    });
  };

  // Additional settings handlers
  const handleToggleDataSaver = () => {
    triggerHaptic();
    const nextVal = !dataSaver;
    setDataSaver(nextVal);
    localStorage.setItem("madeater_data_saver", nextVal ? "true" : "false");
    toast.success(nextVal ? "Data Saver activated (saving 70% data)" : "Full HD media streaming enabled");
  };

  const handleAddHiddenWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWordInput.trim()) return;
    triggerHaptic();
    const word = newWordInput.trim().toLowerCase();
    if (!hiddenWords.includes(word)) {
      const next = [...hiddenWords, word];
      setHiddenWords(next);
      localStorage.setItem("madeater_hidden_words", JSON.stringify(next));
      window.dispatchEvent(new Event("madeater_hidden_words_changed"));
      window.dispatchEvent(new Event("storage"));
      toast.success(`Added "${word}" to food filter`);
    }
    setNewWordInput("");
  };

  const handleRemoveHiddenWord = (word: string) => {
    triggerHaptic();
    const next = hiddenWords.filter(w => w !== word);
    setHiddenWords(next);
    localStorage.setItem("madeater_hidden_words", JSON.stringify(next));
    window.dispatchEvent(new Event("madeater_hidden_words_changed"));
    window.dispatchEvent(new Event("storage"));
    toast.info(`Removed "${word}"`);
  };

  const handleToggleVip = () => {
    triggerHaptic();
    const nextVal = !isVip;
    setIsVip(nextVal);
    localStorage.setItem("madeater_vip_critic", nextVal ? "true" : "false");
    window.dispatchEvent(new Event("madeater_vip_changed"));
    window.dispatchEvent(new Event("storage"));
    toast.success(nextVal ? "🎉 Madeater Plus VIP Pass Activated!" : "VIP Pass deactivated");
  };

  // Request native permissions
  const handleRequestCamera = async () => {
    triggerHaptic();
    try {
      if (isNative) {
        await CapCamera.requestPermissions();
        toast.success("Camera permission granted!");
      } else {
        toast.success("Web Camera access is active.");
      }
    } catch {
      toast.error("Camera permission prompt cancelled.");
    }
  };

  const handleRequestLocation = async () => {
    triggerHaptic();
    try {
      if (isNative) {
        await Geolocation.requestPermissions();
        toast.success("GPS Location permission granted!");
      } else {
        navigator.geolocation?.getCurrentPosition(() => toast.success("GPS Location is active!"));
      }
    } catch {
      toast.error("Location permission prompt cancelled.");
    }
  };

  const handleRequestPush = async () => {
    triggerHaptic();
    try {
      if (isNative) {
        await PushNotifications.requestPermissions();
        toast.success("Push Notifications permission granted!");
      } else {
        toast.success("Web Push Notifications are enabled.");
      }
    } catch {
      toast.error("Push Notifications permission cancelled.");
    }
  };

  // Instagram-style organized sections
  const sections: SettingSection[] = [
    {
      title: "How you use Madeater",
      items: [
        { 
          label: "Saved", 
          icon: <Bookmark size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            onClose();
            navigate(`/app/profile/${username}?tab=eatlist`);
          } 
        },
        { 
          label: "Archive", 
          icon: <History size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            onClose();
            navigate(`/app/profile/${username}?tab=diary`);
          } 
        },
        { 
          label: "Your activity", 
          icon: <Activity size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            onClose();
            navigate(`/app/profile/${username}?tab=profile`);
          } 
        },
        { 
          label: "Taste DNA & Quests", 
          icon: <Dna size={20} className="me-overlay-accent" />, 
          action: () => {
            triggerHaptic();
            onClose();
            navigate(`/app/profile/${username}?tab=taste`);
          } 
        },
        { 
          label: "Notifications", 
          value: notifConfig.pauseAll ? "Paused" : "Active",
          icon: notifConfig.pauseAll ? <BellOff size={20} className="me-overlay-muted" /> : <Bell size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("notifications");
          } 
        },
        { 
          label: "Time management", 
          icon: <Clock size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Dining log reminders and active screen limits configured.");
          } 
        }
      ]
    },
    {
      title: "Who can see your content",
      items: [
        { 
          label: "Account privacy", 
          value: isPrivate ? "Private" : "Public",
          icon: <Lock size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("account_privacy");
          } 
        },
        { 
          label: "Close Friends", 
          value: closeFriends.length.toString(),
          icon: <Star size={20} className="text-amber-400" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("close_friends");
          } 
        },
        { 
          label: "Crossposting", 
          icon: <Layers size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Auto-sharing to external Instagram & Twitter accounts.");
          } 
        },
        { 
          label: "Blocked", 
          value: "0",
          icon: <Ban size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("0 blocked critics.");
          } 
        },
        { 
          label: "Story, live and location", 
          icon: <Radio size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Food stories & live location broadcasting.");
          } 
        },
        { 
          label: "Activity in Friends feed", 
          icon: <Users size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Friends feed activity sharing is enabled.");
          } 
        }
      ]
    },
    {
      title: "How others can interact with you",
      items: [
        { 
          label: "Messages and story replies", 
          icon: <MessageCircle size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Direct foodie conversations & inquiries.");
          } 
        },
        { 
          label: "Tags and mentions", 
          icon: <AtSign size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Allowing tags and mentions from everyone.");
          } 
        },
        { 
          label: "Comments", 
          icon: <MessageSquare size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Comments enabled on all food reviews & cravings.");
          } 
        },
        { 
          label: "Sharing", 
          icon: <Share2 size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Public resharing of dishes & food lists permitted.");
          } 
        },
        { 
          label: "Restricted", 
          value: "0",
          icon: <UserX size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("0 restricted accounts.");
          } 
        },
        { 
          label: "Limit interactions", 
          value: "Off",
          icon: <SlidersHorizontal size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Interaction limits are turned Off.");
          } 
        },
        { 
          label: "Hidden Words", 
          value: `${hiddenWords.length} Filtered`,
          icon: <Type size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("hidden_words");
          } 
        }
      ]
    },
    {
      title: "What you see",
      items: [
        { 
          label: "Favorites", 
          value: "0",
          icon: <Star size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Favorites list currently empty.");
          } 
        },
        { 
          label: "Muted accounts", 
          value: "0",
          icon: <VolumeX size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("0 muted accounts.");
          } 
        },
        { 
          label: "Content preferences", 
          value: `${contentPrefs.spiceTolerance} · ${contentPrefs.dietary?.length || 0} Rules`,
          icon: <Sliders size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("content_preferences");
          } 
        },
        { 
          label: "Like and share counts", 
          value: hideLikeCounts ? "Hidden" : "Visible",
          icon: <Heart size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("like_counts");
          } 
        }
      ]
    },
    {
      title: "Your app and media",
      items: [
        { 
          label: "Device permissions", 
          value: "3 Active",
          icon: <Smartphone size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("device_permissions");
          } 
        },
        { 
          label: "Archiving and downloading", 
          icon: <Download size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("High-res photos & menus auto-cached locally.");
          } 
        },
        { 
          label: "Accessibility", 
          icon: <Accessibility size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Screen reader labels, haptics, and high-contrast support.");
          } 
        },
        { 
          label: "Language and sound", 
          value: "English (US)",
          icon: <Volume2 size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Default language: English (US)");
          } 
        },
        { 
          label: "Data usage and media quality", 
          value: dataSaver ? "Data Saver" : "Full HD",
          icon: <BarChart2 size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("data_saver");
          } 
        },
        { 
          label: "Appearance & Theme", 
          value: theme === 'dark' ? "Dark Mode" : theme === 'light' ? "Light Mode" : "System",
          icon: theme === 'dark' ? <Moon size={20} className="text-amber-400" /> : <Sun size={20} className="me-overlay-accent" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("appearance");
          } 
        }
      ]
    },
    {
      title: "Family Center",
      items: [
        { 
          label: "Supervision for Teen Accounts", 
          icon: <Shield size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            toast.info("Family Center and dining supervision tools.");
          } 
        }
      ]
    },
    {
      title: "Subscriptions",
      items: [
        { 
          label: "Madeater Plus", 
          value: isVip ? "VIP Active" : "Not subscribed",
          icon: <Crown size={20} className="text-amber-400" />, 
          action: () => {
            triggerHaptic();
            setActiveSubView("madeater_plus");
          } 
        }
      ]
    },
    {
      title: "More info and support",
      items: [
        { 
          label: "Help & Support", 
          icon: <HelpCircle size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            window.open("mailto:support@madeater.in", "_blank");
          } 
        },
        { 
          label: "Privacy Policy", 
          icon: <ShieldCheck size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            window.open("/privacy", "_blank");
          } 
        },
        { 
          label: "Terms of Service", 
          icon: <FileText size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            window.open("/privacy", "_blank");
          } 
        }
      ]
    },
    {
      title: "Login",
      items: [
        { 
          label: "Add or Switch Account", 
          icon: <UserPlus size={20} className="me-overlay-text" />, 
          action: () => {
            triggerHaptic();
            onClose();
            openAuthModal();
          } 
        },
        { 
          label: `Log out @${username}`, 
          icon: <LogOut size={20} className="me-overlay-danger" />, 
          action: () => {
            triggerHaptic();
            logout();
            onClose();
          },
          isDestructive: true 
        },
        { 
          label: "Delete Account & Purge Data", 
          icon: <Trash2 size={20} className="me-overlay-danger" />, 
          action: () => {
            triggerHaptic();
            onClose();
            navigate("/delete-account");
          },
          isDestructive: true 
        }
      ]
    }
  ];

  // Search filtering
  const query = searchQuery.trim().toLowerCase();
  const searchTerms = query.split(/\s+/);
  const filteredSections = query
    ? sections.map(sec => ({
        ...sec,
        items: sec.items.filter(item => 
          searchTerms.every(term => `${item.label} ${sec.title} ${item.value || ""}`.toLowerCase().includes(term))
        )
      })).filter(sec => sec.items.length > 0)
    : sections;

  const filteredCritics = criticsList.filter(c => 
    c.name.toLowerCase().includes(friendSearch.toLowerCase()) ||
    c.username.toLowerCase().includes(friendSearch.toLowerCase())
  );

  return createPortal(
    <div className="me-overlay fixed inset-0 z-[99999] flex items-center justify-center overflow-hidden pointer-events-auto select-none">
      <div ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="madeater-settings-title" className="me-overlay-panel relative w-full h-full md:max-w-xl md:h-[92vh] md:rounded-3xl border-0 md:border md:border-white/10 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
        
        {/* ============================================================ */}
        {/* TOP HEADER BAR */}
        {/* ============================================================ */}
        <div className="sticky top-0 z-20 me-overlay-surface backdrop-blur-xl px-4 py-3.5 border-b border-white/[0.08] flex items-center gap-4">
          <button 
            type="button"
            onClick={() => {
              triggerHaptic();
              if (activeSubView) {
                setActiveSubView(null);
              } else {
                onClose();
              }
            }} 
            className="w-10 h-10 -ml-1 rounded-full flex items-center justify-center hover:bg-white/10 active:scale-90 transition-all cursor-pointer me-overlay-text"
            title={activeSubView ? "Back to settings" : "Close settings"}
            aria-label={activeSubView ? "Back to settings" : "Close settings"}
          >
            {activeSubView ? <ArrowLeft size={22} /> : <X size={22} />}
          </button>
          
          <h1 id="madeater-settings-title" className="text-lg sm:text-xl font-bold tracking-tight me-overlay-text flex-1">
            {activeSubView === "appearance" && "Appearance"}
            {activeSubView === "account_privacy" && "Account privacy"}
            {activeSubView === "close_friends" && "Close Friends"}
            {activeSubView === "notifications" && "Notifications"}
            {activeSubView === "like_counts" && "Like and share counts"}
            {activeSubView === "content_preferences" && "Content preferences"}
            {activeSubView === "device_permissions" && "Device permissions"}
            {activeSubView === "data_saver" && "Data usage and media quality"}
            {activeSubView === "hidden_words" && "Hidden Words"}
            {activeSubView === "madeater_plus" && "Madeater Plus"}
            {!activeSubView && "Settings and activity"}
          </h1>
        </div>

        {/* ============================================================ */}
        {/* 1. SUB-VIEW: ACCOUNT PRIVACY */}
        {/* ============================================================ */}
        {activeSubView === "appearance" && (
          <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
            <p className="text-sm me-overlay-muted">Choose how Madeater looks on this device.</p>
            <div className="me-settings-group" role="group" aria-label="Appearance preference">
              {([{ value: "light", label: "Light", detail: "Bright and colorful", Icon: Sun }, { value: "dark", label: "Dark", detail: "Comfortable in low light", Icon: Moon }, { value: "system", label: "System", detail: "Match your device", Icon: Smartphone }] as const).map(({value, label, detail, Icon}) => (
                <button key={value} type="button" aria-pressed={theme === value} className="me-settings-row w-full flex items-center gap-3 p-3 text-left" onClick={() => { triggerHaptic(); setTheme(value); }}>
                  <span className="me-settings-icon w-10 h-10 rounded-xl flex items-center justify-center"><Icon size={21}/></span>
                  <span className="flex-1 min-w-0"><strong className="block me-overlay-text text-sm">{label}</strong><span className="block me-overlay-muted text-xs">{detail}</span></span>
                  {theme === value && <Check size={20} className="me-overlay-accent shrink-0" aria-hidden="true"/>}
                </button>
              ))}
            </div>
          </div>
        )}
        {activeSubView === "account_privacy" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">
            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="pr-4 space-y-1">
                <span className="text-sm font-bold me-overlay-text block">Private account</span>
                <span className="text-xs me-overlay-muted block">
                  {isPrivate ? "Only approved followers can see your reviews & cravings." : "Anyone on or off Madeater can see your reviews."}
                </span>
              </div>
              <button
                type="button"
                onClick={handleTogglePrivacy}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                  isPrivate ? "bg-orange-500" : "bg-zinc-700"
                }`}
              >
                <div className={`w-6 h-6 rounded-full bg-white transition-transform ${
                  isPrivate ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            <div className="space-y-4 px-1 text-xs me-overlay-muted leading-relaxed">
              <p>
                <strong className="me-overlay-text">When your account is public:</strong> Your profile, ratings, dish reviews, and dining trails can be seen by anyone on Madeater or shared via web link. People can follow you instantly.
              </p>
              <p>
                <strong className="me-overlay-text">When your account is private:</strong> Only food critics you approve can follow you and view your dining logs, cravings, and food diary.
              </p>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 2. SUB-VIEW: CLOSE FRIENDS (CRITIC CIRCLE) */}
        {/* ============================================================ */}
        {activeSubView === "close_friends" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col space-y-4 scrollbar-hide">
            <p className="text-xs me-overlay-muted px-1 leading-relaxed">
              We don't send notifications when you edit your Close Friends list. Share secret foodie spots and private reviews only with this circle.
            </p>

            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 me-overlay-muted pointer-events-none" />
              <input
                type="text"
                value={friendSearch}
                onChange={(e) => setFriendSearch(e.target.value)}
                placeholder="Search food critics"
                className="w-full me-overlay-card border border-white/[0.08] rounded-xl pl-10 pr-9 py-2 text-sm me-overlay-text placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between px-1 text-xs">
              <span className="me-overlay-muted">
                <strong className="me-overlay-accent font-bold">{closeFriends.length}</strong> critics selected
              </span>
              {closeFriends.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    setCloseFriends([]);
                    localStorage.setItem("madeater_close_friends", JSON.stringify([]));
                    toast.info("Cleared Close Friends list");
                  }}
                  className="me-overlay-muted hover:text-white cursor-pointer font-medium"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="space-y-1 flex-1 overflow-y-auto divide-y divide-white/[0.04]">
              {filteredCritics.map(critic => {
                const isSelected = closeFriends.includes(critic.id);
                return (
                  <div
                    key={critic.id}
                    onClick={() => handleToggleCloseFriend(critic.id)}
                    className="w-full py-2.5 px-2 flex items-center justify-between hover:bg-white/[0.04] rounded-xl cursor-pointer transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={critic.photo}
                        alt={critic.name}
                        className="w-10 h-10 rounded-full object-cover border border-white/10"
                      />
                      <div className="text-left">
                        <p className="text-sm font-bold me-overlay-text">{critic.name}</p>
                        <p className="text-xs me-overlay-muted">@{critic.username}</p>
                      </div>
                    </div>

                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center transition-all ${
                      isSelected 
                        ? "me-overlay-primary border-orange-500" 
                        : "border-zinc-600 bg-transparent"
                    }`}>
                      {isSelected && <Check size={14} strokeWidth={3} />}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 sticky bottom-0 me-overlay-surface">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic();
                  toast.success(`Close Friends list saved (${closeFriends.length} critics)`);
                  setActiveSubView(null);
                }}
                className="w-full py-3 rounded-2xl me-overlay-primary font-bold text-sm shadow-lg active:scale-[0.98] transition-all cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 3. SUB-VIEW: NOTIFICATIONS */}
        {/* ============================================================ */}
        {activeSubView === "notifications" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">


            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="pr-4">
                <span className="text-sm font-bold me-overlay-text block">Pause all</span>
                <span className="text-xs me-overlay-muted block">Temporarily silence all push alerts</span>
              </div>
              <button
                type="button"
                onClick={() => handleToggleNotifKey("pauseAll")}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                  notifConfig.pauseAll ? "bg-orange-500" : "bg-zinc-700"
                }`}
              >
                <div className={`w-6 h-6 rounded-full bg-white transition-transform ${
                  notifConfig.pauseAll ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-bold me-overlay-muted px-1 mb-2">Dishes, Reviews & Comments</h3>
              
              <div className="p-3 rounded-2xl me-overlay-card border border-white/[0.06] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium me-overlay-text block">Likes on your reviews</span>
                    <span className="text-[11px] me-overlay-muted">When someone likes your ratings</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifConfig.likes}
                    onChange={() => handleToggleNotifKey("likes")}
                    className="w-5 h-5 accent-orange-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.05] pt-3">
                  <div>
                    <span className="text-sm font-medium me-overlay-text block">Comments and replies</span>
                    <span className="text-[11px] me-overlay-muted">When someone comments on your dish</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifConfig.comments}
                    onChange={() => handleToggleNotifKey("comments")}
                    className="w-5 h-5 accent-orange-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.05] pt-3">
                  <div>
                    <span className="text-sm font-medium me-overlay-text block">New followers</span>
                    <span className="text-[11px] me-overlay-muted">When a food critic follows you</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifConfig.newFollowers}
                    onChange={() => handleToggleNotifKey("newFollowers")}
                    className="w-5 h-5 accent-orange-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <h3 className="text-xs font-bold me-overlay-muted px-1 mb-2">Food Radar & Reminders</h3>
              
              <div className="p-3 rounded-2xl me-overlay-card border border-white/[0.06] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium me-overlay-text block">Trending nearby dining drops</span>
                    <span className="text-[11px] me-overlay-muted">Hot spots trending near your city</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifConfig.nearbyDrops}
                    onChange={() => handleToggleNotifKey("nearbyDrops")}
                    className="w-5 h-5 accent-orange-500 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/[0.05] pt-3">
                  <div>
                    <span className="text-sm font-medium me-overlay-text block">Daily meal journal reminders</span>
                    <span className="text-[11px] me-overlay-muted">Evening reminder to log what you ate</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={notifConfig.mealReminders}
                    onChange={() => handleToggleNotifKey("mealReminders")}
                    className="w-5 h-5 accent-orange-500 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 4. SUB-VIEW: LIKE AND SHARE COUNTS */}
        {/* ============================================================ */}
        {activeSubView === "like_counts" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">
            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="pr-4 space-y-1">
                <span className="text-sm font-bold me-overlay-text block">Hide like and view counts</span>
                <span className="text-xs me-overlay-muted block">
                  {hideLikeCounts ? "Numeric counts are hidden across all feeds." : "Numeric counts are visible."}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleHideLikeCounts}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                  hideLikeCounts ? "bg-orange-500" : "bg-zinc-700"
                }`}
              >
                <div className={`w-6 h-6 rounded-full bg-white transition-transform ${
                  hideLikeCounts ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            <div className="space-y-4 px-1 text-xs me-overlay-muted leading-relaxed">
              <p>
                On Madeater, you won't see the total number of likes and views on reviews and cravings from other accounts.
              </p>
              <p>
                You can also hide like counts on your own posts when you create them by going to Advanced settings in the meal logger.
              </p>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 5. SUB-VIEW: CONTENT PREFERENCES */}
        {/* ============================================================ */}
        {activeSubView === "content_preferences" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">
            <div className="space-y-2">
              <h3 className="text-xs font-bold me-overlay-muted px-1">Dietary Lifestyle Rules</h3>
              <div className="flex flex-wrap gap-2">
                {["Vegetarian", "Non-Veg", "Halal", "Vegan", "Jain", "Gluten-Free"].map(rule => {
                  const isChecked = contentPrefs.dietary?.includes(rule);
                  return (
                    <button
                      key={rule}
                      type="button"
                      onClick={() => handleToggleDietary(rule)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer flex items-center gap-1.5 ${
                        isChecked 
                          ? "me-overlay-primary shadow-sm" 
                          : "me-overlay-card me-overlay-muted border border-white/[0.08] hover:text-white"
                      }`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} />}
                      <span>{rule}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold me-overlay-muted px-1">Spice Tolerance</h3>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { level: "Mild", icon: "🌿", desc: "Gentle aromatic spices, zero chili burn" },
                  { level: "Medium", icon: "🌶️", desc: "Balanced traditional Indian warmth" },
                  { level: "Spicy", icon: "🔥", desc: "Authentic regional chili punch" },
                  { level: "Fiery", icon: "💥", desc: "Ghost pepper & extreme spice only" }
                ].map(item => {
                  const isSelected = contentPrefs.spiceTolerance === item.level;
                  return (
                    <div
                      key={item.level}
                      onClick={() => handleSelectSpice(item.level)}
                      className={`p-3 rounded-2xl border cursor-pointer transition-all ${
                        isSelected 
                          ? "bg-gradient-to-b from-orange-500/20 to-orange-500/5 border-orange-500 me-overlay-text" 
                          : "me-overlay-card border-white/[0.08] me-overlay-muted hover:text-white"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-bold me-overlay-text flex items-center gap-1.5">
                          <span>{item.icon}</span> {item.level}
                        </span>
                        {isSelected && <CheckCircle2 size={16} className="me-overlay-accent" />}
                      </div>
                      <p className="text-[11px] me-overlay-muted leading-snug">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold me-overlay-muted px-1">Preferred Regional Cuisines</h3>
              <div className="flex flex-wrap gap-2">
                {[
                  "Biryani & Hyderabadi", 
                  "South Indian", 
                  "North Indian", 
                  "Pan-Asian", 
                  "Italian & Pizza", 
                  "Middle Eastern", 
                  "Street Food & Chaat", 
                  "Desserts & Cafes"
                ].map(cuisine => {
                  const isChecked = contentPrefs.preferredCuisines?.includes(cuisine);
                  return (
                    <button
                      key={cuisine}
                      type="button"
                      onClick={() => handleToggleCuisine(cuisine)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium tracking-tight transition-all cursor-pointer flex items-center gap-1.5 ${
                        isChecked 
                          ? "me-overlay-primary font-bold shadow-sm" 
                          : "me-overlay-card me-overlay-muted border border-white/[0.08] hover:text-white"
                      }`}
                    >
                      {isChecked && <Check size={12} strokeWidth={3} />}
                      <span>{cuisine}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 6. SUB-VIEW: DEVICE PERMISSIONS */}
        {/* ============================================================ */}
        {activeSubView === "device_permissions" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-hide">
            <p className="text-xs me-overlay-muted px-1 leading-relaxed">
              Madeater requires device access to capture photos, pinpoint food stalls on the map, and notify you of dining drops.
            </p>

            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center me-overlay-accent">
                  <Camera size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold me-overlay-text">Camera & Photos</h4>
                  <p className="text-xs me-overlay-muted">Snap meal photos & scan QR menus</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRequestCamera}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold me-overlay-text transition-all cursor-pointer active:scale-95"
              >
                Test
              </button>
            </div>

            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <MapPin size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold me-overlay-text">GPS Precise Location</h4>
                  <p className="text-xs me-overlay-muted">Discover nearby stalls & accurate geo-pins</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRequestLocation}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold me-overlay-text transition-all cursor-pointer active:scale-95"
              >
                Test
              </button>
            </div>

            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
                  <Bell size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold me-overlay-text">Push Notifications</h4>
                  <p className="text-xs me-overlay-muted">Critic comments, likes, and meal reminders</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRequestPush}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold me-overlay-text transition-all cursor-pointer active:scale-95"
              >
                Test
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 7. SUB-VIEW: DATA SAVER & MEDIA QUALITY */}
        {/* ============================================================ */}
        {activeSubView === "data_saver" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">
            <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] flex items-center justify-between">
              <div className="pr-4 space-y-1">
                <span className="text-sm font-bold me-overlay-text block">Data Saver Mode</span>
                <span className="text-xs me-overlay-muted block">
                  {dataSaver ? "Compresses high-res food photos by 70% to save cellular data." : "Streaming full-resolution 4K food media."}
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleDataSaver}
                className={`w-12 h-7 rounded-full transition-colors relative cursor-pointer p-0.5 shrink-0 ${
                  dataSaver ? "bg-orange-500" : "bg-zinc-700"
                }`}
              >
                <div className={`w-6 h-6 rounded-full bg-white transition-transform ${
                  dataSaver ? "translate-x-5" : "translate-x-0"
                }`} />
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-bold me-overlay-muted px-1">Upload at highest quality</h3>
              <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] space-y-1 text-xs me-overlay-muted">
                <p>Always upload high-resolution food review photography even if upload takes longer.</p>
                <span className="text-emerald-400 font-bold block pt-1">Active</span>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 8. SUB-VIEW: HIDDEN WORDS / INGREDIENT FILTER */}
        {/* ============================================================ */}
        {activeSubView === "hidden_words" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 scrollbar-hide">
            <p className="text-xs me-overlay-muted px-1 leading-relaxed">
              Hide reviews and cravings that contain words or ingredients you don't want to see (allergens, specific meats, or offensive remarks).
            </p>

            <form onSubmit={handleAddHiddenWord} className="flex items-center gap-2">
              <input
                type="text"
                value={newWordInput}
                onChange={(e) => setNewWordInput(e.target.value)}
                placeholder="Add keyword (e.g. Peanuts, Pork)..."
                className="flex-1 me-overlay-card border border-white/[0.08] rounded-xl px-4 py-2.5 text-xs me-overlay-text placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newWordInput.trim()}
                className="px-4 py-2.5 rounded-xl me-overlay-primary text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                Add
              </button>
            </form>

            <div className="space-y-2 pt-2">
              <h3 className="text-xs font-bold me-overlay-muted px-1">Active Filtered Words</h3>
              <div className="flex flex-wrap gap-2">
                {hiddenWords.map(word => (
                  <span
                    key={word}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 me-overlay-text border border-white/10 text-xs font-medium"
                  >
                    <span>{word}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHiddenWord(word)}
                      className="me-overlay-muted hover:text-white cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* 9. SUB-VIEW: MADEATER PLUS (VIP CRITIC PASS) */}
        {/* ============================================================ */}
        {activeSubView === "madeater_plus" && (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6 scrollbar-hide">
            {/* VIP Card Banner */}
            <div className="p-5 rounded-3xl bg-gradient-to-tr from-amber-500/30 via-orange-500/20 to-rose-500/20 border border-amber-500/40 text-center space-y-3 shadow-2xl">
              <div className="w-14 h-14 mx-auto rounded-full bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-black shadow-lg">
                <Crown size={28} />
              </div>
              <div>
                <h3 className="text-xl font-black me-overlay-text tracking-tight">Madeater Plus</h3>
                <p className="text-xs text-amber-300 font-semibold">The Ultimate VIP Food Critic Pass</p>
              </div>

              <div className="pt-1">
                <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold border ${
                  isVip 
                    ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" 
                    : "bg-white/10 me-overlay-muted border-white/10"
                }`}>
                  {isVip ? "✓ VIP Status Active" : "30-Day Free Trial Available"}
                </span>
              </div>
            </div>

            {/* Perks list */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold me-overlay-muted px-1">Exclusive VIP Privileges</h4>
              <div className="p-4 rounded-2xl me-overlay-card border border-white/[0.08] space-y-3.5 text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-base">⭐</span>
                  <div>
                    <span className="font-bold me-overlay-text block">Verified Gold Critic Badge</span>
                    <span className="me-overlay-muted">Stands out on all reviews and top lists</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base">🤖</span>
                  <div>
                    <span className="font-bold me-overlay-text block">Unlimited Chef AI Assistant</span>
                    <span className="me-overlay-muted">Instant secret dish suggestions & wine pairings</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base">🎟️</span>
                  <div>
                    <span className="font-bold me-overlay-text block">Secret Dining Drops</span>
                    <span className="me-overlay-muted">First access to underground pop-up tastings</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base">🚫</span>
                  <div>
                    <span className="font-bold me-overlay-text block">100% Ad-Free Experience</span>
                    <span className="me-overlay-muted">Zero sponsored interruption in your feed</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Toggle VIP button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleToggleVip}
                className={`w-full py-3.5 rounded-2xl font-black text-sm shadow-xl transition-all cursor-pointer active:scale-[0.98] ${
                  isVip 
                    ? "bg-zinc-800 hover:bg-zinc-700 me-overlay-text border border-white/15" 
                    : "bg-gradient-to-r from-amber-400 via-orange-500 to-rose-500 text-black shadow-orange-500/20"
                }`}
              >
                {isVip ? "Cancel VIP Pass" : "Activate 30-Day VIP Pass (Free)"}
              </button>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* MAIN SETTINGS LIST */}
        {/* ============================================================ */}
        {!activeSubView && (
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-6 scrollbar-hide">
            
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 me-overlay-muted pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                aria-label="Search settings"
                className="w-full me-overlay-card border border-white/[0.08] rounded-xl pl-10 pr-9 py-2.5 text-sm me-overlay-text placeholder:text-zinc-500 focus:outline-none focus:border-white/20 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 me-overlay-muted hover:text-white p-0.5 cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            {!query && (
              <div className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold me-overlay-muted">Your account</span>
                  <div className="flex items-center gap-1 text-[11px] font-black uppercase tracking-wider me-overlay-accent">
                    <span>MADEATER</span>
                  </div>
                </div>

                <button type="button"
                  onClick={() => {
                    triggerHaptic();
                    onClose();
                    if (!user) openAuthModal();
                    else if (onEditProfile) onEditProfile();
                    else navigate("/app/profile");
                  }}
                  className="w-full text-left p-4 rounded-2xl me-overlay-card me-overlay-card-hover border border-white/[0.08] transition-all cursor-pointer group active:scale-[0.99] space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {userPhoto ? (
                        <img 
                          src={userPhoto} 
                          alt={username} 
                          className="w-11 h-11 rounded-full object-cover border border-white/15" 
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-orange-500/20 border border-orange-500/30 flex items-center justify-center me-overlay-accent">
                          <User size={22} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold me-overlay-text group-hover:text-orange-400 transition-colors truncate">
                          {user ? "Your profile" : "Sign in to Madeater"}
                        </h4>
                        <p className="text-xs me-overlay-muted truncate">
                          {user ? `@${username}` : "Access your food diary and saved places"}
                        </p>
                      </div>
                    </div>

                    <ChevronRight size={18} className="me-overlay-muted group-hover:text-white transition-colors shrink-0 mt-2" />
                  </div>

                  <p className="text-[11px] me-overlay-muted leading-relaxed pt-1">
                    {user ? "Manage your profile and dining preferences" : "Create an account or sign in to continue"}
                  </p>
                </button>
                <div className="grid grid-cols-3 gap-2" aria-label="Quick settings">
                  {([{view:"appearance",name:"Appearance",Icon:Sun}, {view:"account_privacy",name:"Privacy",Icon:Lock}, {view:"notifications",name:"Alerts",Icon:Bell}] as const).map(({view,name,Icon}) => (
                    <button key={view} type="button" className="me-settings-quick" onClick={() => { triggerHaptic(); setActiveSubView(view); }}><Icon size={20}/><span>{name}</span></button>
                  ))}
                </div>
              </div>
            )}
            {query && filteredSections.length === 0 && (
              <div role="status" className="me-settings-empty me-overlay-card rounded-2xl p-6 text-center space-y-3">
                <Search className="mx-auto me-overlay-muted" size={26}/>
                <p className="font-semibold me-overlay-text">No matching settings</p>
                <p className="text-sm me-overlay-muted">Try privacy, notifications or appearance.</p>
                <button type="button" className="me-overlay-primary rounded-xl px-4 py-2 text-sm font-semibold" onClick={() => setSearchQuery("")}>Clear search</button>
              </div>
            )}

            {filteredSections.map((section, sidx) => (
              <div key={section.title} className="space-y-2">
                <h3 className="px-1 text-xs font-semibold me-overlay-muted mb-1">
                  {section.title}
                </h3>

                <div className="me-settings-group divide-y divide-white/[0.04]">
                  {section.items.map((item, iidx) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        triggerHaptic();
                        item.action();
                      }}
                      className="me-settings-row w-full flex items-center justify-between py-3 px-2 rounded-xl transition-all group active:bg-white/[0.06] cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="me-settings-icon w-9 h-9 rounded-xl flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <span className={`text-sm font-medium leading-snug break-words ${
                          item.isDestructive 
                            ? 'me-overlay-danger font-medium' 
                            : 'me-overlay-text group-hover:text-white'
                        }`}>
                          {item.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 max-w-[35%]">
                        {item.value && (
                          <span className="text-xs me-overlay-muted font-normal text-right break-words">
                            {item.value}
                          </span>
                        )}
                        {!item.isDestructive && (
                          <ChevronRight size={16} className="me-overlay-muted group-hover:text-zinc-300 transition-colors" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="pt-4 pb-8 text-center space-y-1 select-none border-t border-white/[0.06]">
              <p className="text-xs me-overlay-muted">Madeater</p>
            </div>

          </div>
        )}

      </div>
    </div>,
    document.body
  );
};
