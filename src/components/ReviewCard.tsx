import React, { useState, useEffect, useRef } from "react";
import { Review, Interaction } from "../types";
import { Link } from "react-router-dom";
import { 
  Heart, 
  MessageSquare, 
  Star, 
  Share2, 
  MoreVertical, 
  Trash2, 
  Edit2, 
  Send, 
  Loader2, 
  Sparkles,
  MapPin,
  Bookmark,
  EyeOff,
  ImageOff,
  Crown
} from "lucide-react";
import { useAuth } from "../App";
import { deleteReview, toggleLike as toggleSupabaseLike, addComment, getComments, createNotification } from "../services/supabaseService";
import { toast } from "sonner";
import { StarRating } from "./StarRating";
import { LogMealModal } from "./LogMealModal";
import { ShareMenu } from "./ShareMenu";
import { DiaryEntryModal } from "./DiaryEntryModal";
import { StoryCardModal } from "./StoryCardModal";
import { useAppUrl } from "../hooks/useAppUrl";
import { triggerHaptic } from "../services/nativeService";
import { formatDistanceToNow } from "date-fns";
import { parseFirebaseDate } from "../lib/utils";
import { motion, AnimatePresence } from "motion/react";
import { optimizeImage } from "../lib/imageOptimization";

interface ReviewCardProps {
  review: Review;
}

export const ReviewCard: React.FC<ReviewCardProps> = React.memo(({ review }) => {
  const { user: currentUser, login } = useAuth();
  const { getAppUrl } = useAppUrl();
  const [likes, setLikes] = useState<Interaction[]>([]);
  const [comments, setComments] = useState<Interaction[]>([]);
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [isCommentLoading, setIsCommentLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isDetailedViewOpen, setIsDetailedViewOpen] = useState(false);
  const [isStoryModalOpen, setIsStoryModalOpen] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const lastTapRef = useRef<number>(0);
  const optionsRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(event.target as Node)) {
        setShowOptions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDelete = async () => {
    if (!currentUser || currentUser.uid !== review.userId) return;
    if (!window.confirm("Are you sure you want to delete this diary entry? This action cannot be undone.")) return;
    
    try {
      await deleteReview(review.id);
      toast.success("Diary entry deleted successfully.");
    } catch (error) {
      console.error("Error deleting review:", error);
      toast.error("Failed to delete the diary entry.");
    }
  };

  useEffect(() => {
    if (!isVisible && !showComments) return;
    getComments(review.id).then(fetched => {
      setComments(fetched.map(c => ({
        id: c.id,
        reviewId: c.targetId,
        userId: c.userId,
        userName: c.userName,
        userPhoto: c.userPhoto,
        type: "COMMENT",
        content: c.text,
        createdAt: c.createdAt
      } as unknown as Interaction)));
    }).catch(() => {});
  }, [review.id, isVisible, showComments]);

  const [hideLikeCounts, setHideLikeCounts] = useState(() => {
    return typeof window !== 'undefined' && localStorage.getItem("madeater_hide_like_counts") === "true";
  });

  const [hiddenWords, setHiddenWords] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("madeater_hidden_words");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [dataSaverActive, setDataSaverActive] = useState<boolean>(() => {
    return typeof window !== 'undefined' && localStorage.getItem("madeater_data_saver") === "true";
  });

  const [isVipCritic, setIsVipCritic] = useState<boolean>(() => {
    return typeof window !== 'undefined' && localStorage.getItem("madeater_vip_critic") === "true";
  });

  const [isContentRevealed, setIsContentRevealed] = useState(false);

  useEffect(() => {
    const handleLikeCountsChange = () => {
      setHideLikeCounts(localStorage.getItem("madeater_hide_like_counts") === "true");
    };
    const handleHiddenWordsChange = () => {
      try {
        const saved = localStorage.getItem("madeater_hidden_words");
        setHiddenWords(saved ? JSON.parse(saved) : []);
      } catch {
        setHiddenWords([]);
      }
    };
    const handleVipChange = () => {
      setIsVipCritic(localStorage.getItem("madeater_vip_critic") === "true");
      setDataSaverActive(localStorage.getItem("madeater_data_saver") === "true");
    };

    window.addEventListener("madeater_like_counts_changed", handleLikeCountsChange);
    window.addEventListener("madeater_hidden_words_changed", handleHiddenWordsChange);
    window.addEventListener("madeater_vip_changed", handleVipChange);
    window.addEventListener("storage", () => {
      handleLikeCountsChange();
      handleHiddenWordsChange();
      handleVipChange();
    });

    return () => {
      window.removeEventListener("madeater_like_counts_changed", handleLikeCountsChange);
      window.removeEventListener("madeater_hidden_words_changed", handleHiddenWordsChange);
      window.removeEventListener("madeater_vip_changed", handleVipChange);
    };
  }, []);

  const matchingHiddenWord = hiddenWords.find(word => {
    if (!word || !word.trim()) return false;
    const w = word.toLowerCase().trim();
    const text = `${review.content || ""} ${review.attachedDish || ""} ${review.dishes?.map(d => d?.name).join(" ") || ""}`.toLowerCase();
    return text.includes(w);
  });

  const isAuthorVip = isVipCritic && currentUser && review.userId === currentUser.uid;

  const hasLiked = currentUser ? likes.some(l => l.userId === currentUser.uid) : false;
  const totalLikes = (review.likes || 0) + likes.length;

  const handleLike = async () => {
    if (!currentUser) {
      login();
      return;
    }
    triggerHaptic();

    const likeId = `${review.id}_${currentUser.uid}_LIKE`;
    const willLike = !hasLiked;

    // Instant optimistic update
    if (willLike) {
      setLikes(prev => [
        ...prev,
        {
          id: likeId,
          reviewId: review.id,
          userId: currentUser.uid,
          userName: currentUser.displayName || "User",
          userPhoto: currentUser.photoURL || "",
          type: "LIKE",
          createdAt: new Date()
        }
      ]);
    } else {
      setLikes(prev => prev.filter(l => l.userId !== currentUser.uid));
    }

    try {
      await toggleSupabaseLike(review.id, 'review', currentUser.uid);

      if (willLike && currentUser.uid !== review.userId) {
        createNotification({
          recipientId: review.userId,
          actorId: currentUser.uid,
          actorName: currentUser.displayName || "User",
          actorPhoto: currentUser.photoURL || undefined,
          type: "LIKE",
          targetId: review.id
        });
      }
    } catch (error) {
      console.error("Like error:", error);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      login();
      return;
    }
    if (!newComment.trim()) return;

    setIsCommentLoading(true);
    const commentText = newComment.trim();

    try {
      const saved = await addComment({
        targetId: review.id,
        targetType: "review",
        userId: currentUser.uid,
        userName: currentUser.displayName || "Critic",
        userPhoto: currentUser.photoURL || undefined,
        text: commentText
      });

      if (saved) {
        setComments(prev => [...prev, {
          id: saved.id,
          reviewId: review.id,
          userId: currentUser.uid,
          userName: currentUser.displayName || "Critic",
          userPhoto: currentUser.photoURL || "",
          type: "COMMENT",
          content: commentText,
          createdAt: saved.createdAt
        } as unknown as Interaction]);
      }

      if (currentUser.uid !== review.userId) {
        createNotification({
          recipientId: review.userId,
          actorId: currentUser.uid,
          actorName: currentUser.displayName || "Critic",
          actorPhoto: currentUser.photoURL || undefined,
          type: "COMMENT",
          targetId: review.id
        });
      }

      setNewComment("");
      toast.success("Comment posted!");
    } catch (error: any) {
      console.error("Comment error:", error);
      toast.error("Failed to post comment.");
    } finally {
      setIsCommentLoading(false);
    }
  };

  const handleImageTap = (e: React.MouseEvent) => {
    e.stopPropagation();
    const now = Date.now();
    if (now - lastTapRef.current < 320) {
      // Double tap detected!
      triggerHaptic();
      if (!hasLiked) {
        handleLike();
      }
      setShowHeartBurst(true);
      setTimeout(() => setShowHeartBurst(false), 800);
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
      setTimeout(() => {
        if (lastTapRef.current === now) {
          setIsDetailedViewOpen(true);
          lastTapRef.current = 0;
        }
      }, 330);
    }
  };

  const dishesWithImages = review.dishes?.filter(d => d && d.image) || [];
  const firstImage = dishesWithImages[0]?.image;
  const primaryDishName = review.dishes?.[0]?.name || review.attachedDish || "Special Dish";

  return (
    <div ref={cardRef} className="me-review group p-4 sm:p-5 mb-4 bg-white dark:bg-zinc-950/70 hover:bg-slate-50/80 dark:hover:bg-zinc-950/90 border border-slate-200/80 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20 rounded-3xl shadow-sm hover:shadow-md dark:shadow-xl dark:hover:shadow-2xl relative transition-all duration-300">
      
      {/* 1. TOP AUTHOR & META ROW */}
      <div className="flex items-center justify-between gap-2 mb-3">
        <Link 
          to={getAppUrl(`/profile/${review.userId}`)} 
          onClick={(e) => e.stopPropagation()}
          className="flex items-center gap-2.5 min-w-0 group/author"
        >
          <div className="relative shrink-0 w-9 h-9">
            <div className="me-avatar-fallback absolute inset-0 rounded-full flex items-center justify-center" aria-hidden="true">{(review.userName || "Critic").trim().slice(0, 1).toUpperCase()}</div>
            <img 
              src={optimizeImage(review.userPhoto, { width: 44 })} 
              alt={review.userName} 
              className="relative w-9 h-9 rounded-full border border-slate-200 dark:border-white/15 object-cover group-hover/author:border-orange-500 transition-colors"
              onError={(event) => { event.currentTarget.style.visibility = "hidden"; }}
              onLoad={(event) => { event.currentTarget.style.visibility = "visible"; }}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
            />
            {review.rating >= 9.0 && (
              <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-amber-400 rounded-full flex items-center justify-center border border-black" title="Top Rated Critic Review">
                <Sparkles size={8} className="text-black" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover/author:text-orange-500 dark:group-hover/author:text-orange-400 transition-colors truncate leading-tight">
                {review.userName}
              </span>
              {isAuthorVip && (
                <span className="inline-flex items-center gap-1 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-400/20 to-orange-500/20 border border-amber-400/40 text-amber-400 shadow-sm">
                  <Crown size={9} className="text-amber-400 fill-amber-400" />
                  VIP
                </span>
              )}
              {review.rating >= 9.0 && (
                <span className="hidden sm:inline-flex items-center text-[9px] font-bold px-1.5 py-0.2 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-300">
                  Critic's Choice
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-white/50 leading-tight mt-0.5">
              <MapPin size={9} className="text-orange-500/80 shrink-0" />
              <span className="truncate">{review.city || "Bangalore"}</span>
              <span>•</span>
              <span className="font-mono text-slate-400 dark:text-white/40">
                {formatDistanceToNow(parseFirebaseDate(review.createdAt), { addSuffix: true })}
              </span>
            </div>
          </div>
        </Link>

        {/* Rating Badge & Options */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="me-review-rating flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 font-mono font-bold text-xs shadow-sm">
            <Star size={15} strokeWidth={1.7} className="me-review-star" />
            <span>{review.rating ? Number(review.rating).toFixed(1) : "9.0"}</span>
          </div>

          {currentUser?.uid === review.userId && (
            <div className="relative" ref={optionsRef}>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowOptions(!showOptions);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white transition-colors cursor-pointer"
              >
                <MoreVertical size={16} />
              </button>
              {showOptions && (
                <div className="absolute right-0 top-full mt-1.5 w-36 bg-white dark:bg-zinc-950 border border-slate-200 dark:border-white/15 rounded-2xl shadow-xl py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowOptions(false);
                      setIsEditing(true);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-white/80 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <Edit2 size={12} /> Edit Entry
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowOptions(false);
                      handleDelete();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <Trash2 size={12} /> Delete
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. HERO DISH PHOTO (Clean Aspect Ratio & Double-Tap Heart Burst) */}
      {firstImage && (
        <div 
          onClick={handleImageTap}
          onDoubleClick={(e) => {
            e.stopPropagation();
            triggerHaptic();
            if (!hasLiked) handleLike();
            setShowHeartBurst(true);
            setTimeout(() => setShowHeartBurst(false), 800);
          }}
          className="me-review-media w-full aspect-[4/3] sm:aspect-[16/10] max-h-96 md:max-h-[420px] bg-slate-100 dark:bg-zinc-900 rounded-2xl border border-slate-200/80 dark:border-white/10 relative overflow-hidden block group/img shadow-sm mb-3 cursor-pointer select-none"
        >
          <div className="me-photo-fallback absolute inset-0 flex items-center justify-center" aria-hidden="true"><ImageOff size={27} strokeWidth={1.4} /></div>
          {/* Shimmer skeleton while image loads */}
          {!imageLoaded && (
            <div className="absolute inset-0 skeleton-shimmer z-0" />
          )}

          <img 
            src={optimizeImage(firstImage, { width: dataSaverActive ? 400 : 700, quality: dataSaverActive ? 60 : 85 })} 
            alt={primaryDishName} 
            onLoad={(event) => { event.currentTarget.style.visibility = "visible"; setImageLoaded(true); }}
            onError={(event) => { event.currentTarget.style.visibility = "hidden"; setImageLoaded(true); }}
            className={`w-full h-full object-cover group-hover/img:scale-105 transition-all duration-700 ease-out relative z-10 ${
              imageLoaded ? "opacity-100" : "opacity-0"
            } ${matchingHiddenWord && !isContentRevealed ? "blur-2xl scale-110" : ""}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            decoding="async"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover/img:opacity-100 transition-opacity z-10 pointer-events-none" />

          {/* Sensitive / Hidden Word Filter Overlay for Image */}
          {matchingHiddenWord && !isContentRevealed && (
            <div 
              onClick={(e) => {
                e.stopPropagation();
                setIsContentRevealed(true);
              }}
              className="absolute inset-0 z-20 backdrop-blur-md bg-black/65 flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-all hover:bg-black/75 select-none"
            >
              <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 mb-2 shadow-lg">
                <EyeOff size={18} />
              </div>
              <p className="text-xs font-bold text-white">Hidden Food Filter</p>
              <p className="text-[11px] text-zinc-300 mt-0.5 max-w-[220px]">
                Contains <span className="font-semibold text-amber-300">"{matchingHiddenWord}"</span>. Tap anywhere to reveal photo.
              </p>
            </div>
          )}

          {/* Double-Tap Heart Burst Overlay */}
          <AnimatePresence>
            {showHeartBurst && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: [0, 1.25, 1], opacity: [0, 1, 1] }}
                exit={{ scale: 1.4, opacity: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
              >
                <div className="p-4 sm:p-5 rounded-full bg-black/60 backdrop-blur-md border border-white/20 shadow-[0_0_50px_rgba(244,63,94,0.7)]">
                  <Heart size={64} className="text-rose-500 fill-rose-500 drop-shadow-[0_0_20px_rgba(244,63,94,0.9)]" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 3. DISH & RESTAURANT HEADLINE */}
      <div className="cursor-pointer mb-2" onClick={() => setIsDetailedViewOpen(true)}>
        <h3 className="me-review-title text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white hover:text-orange-500 dark:hover:text-orange-400 transition-colors tracking-tight line-clamp-1">
          {primaryDishName}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-white/60 mt-0.5">
          <span>at</span>
          <Link 
            to={getAppUrl(`/restaurant/${review.restaurantId}`)} 
            className="text-slate-900 dark:text-white hover:text-orange-500 dark:hover:text-orange-400 font-bold transition-colors underline decoration-slate-300 dark:decoration-white/20 hover:decoration-orange-500 underline-offset-4 line-clamp-1"
            onClick={(e) => e.stopPropagation()}
          >
            {review.restaurantName}
          </Link>
        </div>
      </div>

      {/* 4. REVIEW QUOTE */}
      {review.content && (
        matchingHiddenWord && !isContentRevealed ? (
          <div 
            onClick={(e) => {
              e.stopPropagation();
              setIsContentRevealed(true);
            }}
            className="p-3 mb-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-between gap-2 cursor-pointer hover:bg-amber-500/15 transition-colors"
          >
            <div className="flex items-center gap-2 min-w-0">
              <EyeOff size={14} className="text-amber-400 shrink-0" />
              <span className="text-xs text-amber-300 font-medium truncate">
                Hidden review (<span className="font-bold">{matchingHiddenWord}</span>)
              </span>
            </div>
            <span className="text-[10px] font-bold text-amber-400 shrink-0 underline decoration-amber-400/50">
              Tap to reveal
            </span>
          </div>
        ) : (
          <p 
            onClick={() => setIsDetailedViewOpen(true)}
            className="text-slate-700 dark:text-white/70 text-sm leading-relaxed mb-3 line-clamp-3 cursor-pointer font-normal"
          >
            {review.content}
          </p>
        )
      )}

      {/* 5. DECLUTTERED ACTION BAR */}
      <div className="me-review-actions flex items-center justify-between pt-2.5 border-t border-slate-100 dark:border-white/10 text-xs">
        
        {/* Left Actions: Like, Comment, Bookmark */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <motion.button aria-label={hasLiked ? "Unlike review" : "Like review"} aria-pressed={hasLiked}
            whileTap={{ scale: 0.8 }}
            onClick={(e) => {
              e.stopPropagation();
              handleLike();
            }}
            className={`flex items-center gap-1.5 transition-all cursor-pointer ${
              hasLiked ? 'text-rose-500 font-bold' : 'text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white'
            }`}
          >
            <Heart size={19} className={hasLiked ? "fill-rose-500" : ""} />
            <span className="text-[11px] font-bold">
              {hideLikeCounts ? (hasLiked ? "Liked" : "") : totalLikes}
            </span>
          </motion.button>

          <motion.button aria-label="Read and add comments"
            whileTap={{ scale: 0.8 }}
            onClick={(e) => {
              e.stopPropagation();
              setShowComments(!showComments);
            }}
            className={`flex items-center gap-1.5 transition-all cursor-pointer ${
              showComments ? 'text-slate-900 dark:text-white font-bold' : 'text-slate-500 hover:text-slate-900 dark:text-white/60 dark:hover:text-white'
            }`}
          >
            <MessageSquare size={19} className={showComments ? "fill-slate-900 dark:fill-white" : ""} />
            <span className="text-[11px] font-bold">
              {comments.length > 0 ? comments.length : 'Comment'}
            </span>
          </motion.button>

          <motion.button 
            whileTap={{ scale: 0.8 }}
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic();
              setIsBookmarked(!isBookmarked);
              toast.success(!isBookmarked ? "Saved to your food list!" : "Removed from list");
            }}
            className={`p-1 transition-all cursor-pointer ${
              isBookmarked ? 'text-amber-500' : 'text-slate-400 hover:text-slate-700 dark:text-white/50 dark:hover:text-white'
            }`}
            title={isBookmarked ? "Saved" : "Save to list"}
            aria-label={isBookmarked ? "Remove from saved" : "Save review"} aria-pressed={isBookmarked}
          >
            <Bookmark size={19} className={isBookmarked ? "fill-amber-500" : ""} />
            <span className="me-review-action-caption">{isBookmarked ? "Saved" : "Save"}</span>
          </motion.button>
        </div>

        {/* Right Actions: Story Card + Share */}
        <div className="flex items-center gap-2">
          <motion.button 
            whileTap={{ scale: 0.95 }}
            onClick={(e) => {
              e.stopPropagation();
              setIsStoryModalOpen(true);
            }}
            className="me-story-action flex items-center gap-1 px-3 py-1.5 rounded-full bg-gradient-to-r from-orange-500/20 via-rose-500/20 to-amber-500/20 hover:from-orange-500/30 hover:to-amber-500/30 border border-orange-500/40 text-orange-500 dark:text-orange-400 font-black text-[10px] uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap shadow-sm"
            title="Create a story card" aria-label="Create a story card"
          >
            <Sparkles size={11} className="text-orange-500 dark:text-orange-400" />
            <span>Story</span>
          </motion.button>

          <motion.button 
            whileTap={{ scale: 0.85 }}
            onClick={(e) => {
              e.stopPropagation();
              setIsShareMenuOpen(true);
            }}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:text-white/50 dark:hover:text-white dark:hover:bg-white/5 transition-all cursor-pointer"
            title="Share review" aria-label="Share review"
          >
            <Share2 size={16} />
            <span className="me-review-action-caption">Share</span>
          </motion.button>
        </div>

      </div>

      {/* Comments Drawer */}
      {showComments && (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-4 bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm dark:shadow-xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-h-72 overflow-y-auto p-4 space-y-4 scrollbar-hide">
            {comments.length === 0 ? (
              <div className="py-3 text-center">
                 <p className="text-xs text-slate-400 dark:text-white/50">No thoughts yet. Be the first to chime in!</p>
              </div>
            ) : (
              comments.map(comment => (
                <div key={comment.id} className="flex gap-3">
                  <Link to={getAppUrl(`/profile/${comment.userId}`)} className="shrink-0">
                    <img 
                      src={optimizeImage(comment.userPhoto, { width: 32 })} 
                      alt={comment.userName} 
                      className="w-6 h-6 rounded-full border border-slate-200 dark:border-white/10 object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </Link>
                  <div className="flex-1 bg-white dark:bg-white/5 rounded-2xl p-2.5 border border-slate-200/80 dark:border-white/5">
                    <div className="flex items-center justify-between mb-1">
                      <Link 
                        to={getAppUrl(`/profile/${comment.userId}`)}
                        className="text-[11px] font-bold text-slate-900 dark:text-white hover:text-orange-500 dark:hover:text-orange-400 transition-colors"
                      >
                        {comment.userName}
                      </Link>
                      <span className="text-[9px] text-slate-400 dark:text-white/40 font-mono">
                        {comment.createdAt?.toMillis ? formatDistanceToNow(comment.createdAt.toMillis(), { addSuffix: true }) : 'just now'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-white/80 leading-relaxed font-normal">
                      {comment.content}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="p-3 bg-white dark:bg-zinc-950 border-t border-slate-200 dark:border-white/10">
            <form onSubmit={handleCommentSubmit} className="flex gap-2">
              <input 
                type="text" 
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a thought..."
                className="flex-1 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full px-4 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-orange-500 placeholder:text-slate-400 dark:placeholder:text-white/30"
              />
              <button 
                type="submit" 
                disabled={isCommentLoading || !newComment.trim()}
                className="w-8 h-8 flex items-center justify-center bg-orange-500 text-white rounded-full transition-all disabled:opacity-30 hover:scale-105 shrink-0"
              >
                {isCommentLoading ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
              </button>
            </form>
          </div>
        </motion.div>
      )}

      {/* Associated Modals */}
      <LogMealModal 
        isOpen={isEditing} 
        onClose={() => setIsEditing(false)} 
        existingReview={review} 
      />

      <DiaryEntryModal 
        isOpen={isDetailedViewOpen} 
        onClose={() => setIsDetailedViewOpen(false)} 
        review={review} 
      />

      {isShareMenuOpen && (
        <ShareMenu 
          isOpen={isShareMenuOpen} 
          onClose={() => setIsShareMenuOpen(false)} 
          review={review} 
        />
      )}

      {isStoryModalOpen && (
        <StoryCardModal
          isOpen={isStoryModalOpen}
          onClose={() => setIsStoryModalOpen(false)}
          review={review}
        />
      )}
    </div>
  );
});
