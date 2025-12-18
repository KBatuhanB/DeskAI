/**
 * useAIReply Hook
 * 
 * Custom hook for streaming AI reply generation.
 * Provides real-time response streaming with loading states.
 * 
 * @module hooks/useAIReply
 */

'use client';

import { useState, useCallback } from 'react';

interface UseAIReplyOptions {
  ticketId: string;
  customerMessage: string;
  customerName: string;
  sentiment: string;
  priority: string;
  ticketStatus: string;
}

interface UseAIReplyReturn {
  reply: string;
  isStreaming: boolean;
  isLoading: boolean;
  error: string | null;
  generateReply: () => Promise<void>;
  setReply: (reply: string) => void;
  clearReply: () => void;
}

/**
 * Hook for streaming AI reply generation
 */
export function useAIReply(options: UseAIReplyOptions): UseAIReplyReturn {
  const [reply, setReply] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  const generateReply = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    setReply('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: options.ticketId,
          customerMessage: options.customerMessage,
          customerName: options.customerName,
          sentiment: options.sentiment,
          priority: options.priority,
          ticketStatus: options.ticketStatus,
        }),
      });

      // Check if response is JSON (error or fallback)
      const contentType = response.headers.get('content-type');
      if (contentType?.includes('application/json')) {
        const json = await response.json();
        if (json.error && json.fallback) {
          setReply(json.fallback);
          setIsStreaming(false);
          setIsLoading(false);
          return;
        }
        if (json.error) {
          throw new Error(json.error);
        }
      }

      // Handle streaming response
      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulatedReply = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        // Decode chunk - toTextStreamResponse returns plain text
        const chunk = decoder.decode(value, { stream: true });
        
        // Directly accumulate text (toTextStreamResponse sends plain text)
        accumulatedReply += chunk;
        setReply(accumulatedReply);
      }

      setIsStreaming(false);
    } catch (err: any) {
      console.error('[useAIReply] Error:', err);
      setError(err.message || 'Failed to generate reply');
      setIsStreaming(false);
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  const clearReply = useCallback(() => {
    setReply('');
    setError(null);
  }, []);

  return {
    reply,
    isStreaming,
    isLoading,
    error,
    generateReply,
    setReply,
    clearReply,
  };
}


