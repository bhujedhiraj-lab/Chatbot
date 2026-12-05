import { useCallback, useEffect, useRef, useState } from 'react';

interface UseSmartScrollOptions {
  messageCount: number;
  streamingContentLength: number;
  activeConversationId: string | null;
}

const BOTTOM_THRESHOLD_PX = 56;

export function useSmartScroll({
  messageCount,
  streamingContentLength,
  activeConversationId,
}: UseSmartScrollOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoFollowRef = useRef<boolean>(true);
  const [isAtBottom, setIsAtBottom] = useState<boolean>(true);

  const checkIsNearBottom = useCallback((el: HTMLDivElement): boolean => {
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    return distanceFromBottom <= BOTTOM_THRESHOLD_PX;
  }, []);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const nearBottom = checkIsNearBottom(el);
    shouldAutoFollowRef.current = nearBottom;
    setIsAtBottom(nearBottom);
  }, [checkIsNearBottom]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const el = containerRef.current;
    if (!el) return;
    shouldAutoFollowRef.current = true;
    setIsAtBottom(true);
    el.scrollTo({
      top: el.scrollHeight,
      behavior,
    });
  }, []);

  // Reset to bottom when switching conversations
  useEffect(() => {
    shouldAutoFollowRef.current = true;
    setIsAtBottom(true);
    const raf = requestAnimationFrame(() => {
      const el = containerRef.current;
      if (el) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [activeConversationId]);

  // Follow streamed tokens or newly appended messages ONLY if user is at bottom
  useEffect(() => {
    if (!shouldAutoFollowRef.current) return;
    const el = containerRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: 'auto',
    });
  }, [messageCount, streamingContentLength]);

  return {
    containerRef,
    bottomAnchorRef,
    isAtBottom,
    showScrollButton: !isAtBottom && messageCount > 0,
    handleScroll,
    scrollToBottom,
  };
}
