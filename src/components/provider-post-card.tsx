"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Heart, MessageCircle, Share2, Play, Badge } from "lucide-react";
import type { ProviderPost } from "@/types";
import CommentsDialog from "./comments-dialog";
import ShareModal from "./share-modal";
import { showRequestError, showResponseError } from "@/lib/request-error-modal";

interface ProviderPostCardProps {
  post: ProviderPost;
  onLike?: () => void;
}

export default function ProviderPostCard({
  post,
  onLike,
}: ProviderPostCardProps) {
  const [isHovering, setIsHovering] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comments);
  const [shareCount, setShareCount] = useState(post.shares);

  const [likeCount, setLikeCount] = useState(post.likes);

  const handleLike = async () => {
    const prevLiked = isLiked;
    try {
      setIsLiked(!prevLiked);
      setLikeCount(prev => prevLiked ? prev - 1 : prev + 1);
      onLike?.();

      const response = await fetch(`/api/posts/${post.id}/like`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: prevLiked ? "unlike" : "like" })
      });

      if (!response.ok) {
        setIsLiked(prevLiked);
        setLikeCount(prev => prevLiked ? prev + 1 : prev - 1);
        await showResponseError(response, "Failed to update like");
      }
    } catch (e) {
      showRequestError(e, "Failed to update like");
      setIsLiked(prevLiked);
      setLikeCount((count) => prevLiked ? count + 1 : Math.max(0, count - 1));
    }
  };

  return (
    <>
      <motion.div
        whileHover={{ y: -2 }}
        className="bg-card border border-border rounded-xl overflow-hidden hover:shadow-lg transition-all"
      >
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold">
              {post.providerName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-foreground">
                  {post.providerName}
                </h4>
                {post.verified && (
                  <span title="Verified Provider">
                    <Badge className="w-4 h-4 flex items-center justify-center text-secondary p-0">
                      ✓
                    </Badge>
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground">
                {post.businessName}
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            {new Date(post.createdAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            })}
          </p>
        </div>

        {/* Caption */}
        <div className="p-4">
          <p className="text-sm text-foreground leading-relaxed">
            {post.caption}
          </p>
        </div>

        {/* Media */}
        {(post.mediaUrls?.length || post.mediaUrl) && (
          <div
            className="relative bg-black/5 overflow-hidden"
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
          >
            {post.mediaUrls && post.mediaUrls.length > 0 && !(post.type.includes("video")) ? (
               <div className={`grid gap-1 ${post.mediaUrls.length === 1 ? 'grid-cols-1 aspect-video' : post.mediaUrls.length === 2 ? 'grid-cols-2 aspect-[2/1]' : post.mediaUrls.length === 3 ? 'grid-cols-2 grid-rows-2 aspect-square' : 'grid-cols-2 grid-rows-2 aspect-square'}`}>
                 {post.mediaUrls.map((url, i) => (
                   <div key={url} className={`relative block overflow-hidden ${post.mediaUrls!.length === 3 && i === 0 ? 'row-span-2 h-full' : 'h-full'}`}>
                     <img src={url} alt={`Post content ${i+1}`} className="w-full h-full object-cover" />
                   </div>
                 ))}
               </div>
            ) : post.type === "text" || (!post.mediaUrl?.includes(".mp4") && !post.mediaUrl?.includes(".webm") && !post.mediaUrl?.includes(".mov")) ? (
              <div className="aspect-video">
                <img
                  src={post.mediaUrl || "/placeholder.svg"}
                  alt="Post content"
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <div className="aspect-video">
                <video
                  src={post.mediaUrl || ""}
                  poster={post.mediaThumbnail || ""}
                  className="w-full h-full object-cover bg-black"
                  controls
                  controlsList="nodownload"
                />
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="px-4 py-3 border-t border-border flex gap-4 text-muted-foreground">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleLike}
            className="flex items-center gap-2 text-sm hover:text-primary transition-colors group"
          >
            <Heart
              className={`w-4 h-4 ${
                isLiked ? "fill-primary text-primary" : ""
              }`}
            />
            <span className="group-hover:text-primary">{likeCount}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowComments(true)}
            className="flex items-center gap-2 text-sm hover:text-primary transition-colors group"
          >
            <MessageCircle className="w-4 h-4" />
            <span className="group-hover:text-primary">{commentCount}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowShare(true)}
            className="flex items-center gap-2 text-sm hover:text-primary transition-colors group"
          >
            <Share2 className="w-4 h-4" />
            <span className="group-hover:text-primary">{shareCount}</span>
          </motion.button>
        </div>
      </motion.div>

      <CommentsDialog
        postId={post.id}
        isOpen={showComments}
        onClose={() => setShowComments(false)}
        initialCommentCount={commentCount}
        onCommentAdded={(count) => setCommentCount(count)}
      />

      <ShareModal
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        postId={post.id}
        onShare={async (platform) => {
          setShareCount(prev => prev + 1);
          try {
            const response = await fetch(`/api/posts/${post.id}/share`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ platform, userId: "current_user" }),
            });
            if (!response.ok) {
              setShareCount((count) => count - 1);
              await showResponseError(response, "Failed to share post");
            }
          } catch (error) {
            setShareCount((count) => count - 1);
            showRequestError(error, "Failed to share post");
          }
        }}
      />
    </>
  );
}
