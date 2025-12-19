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
  ticketId?: string;
  customerMessage?: string;
  customerName?: string;
  sentiment?: string;
  priority?: string;
  ticketStatus?: string;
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
export function useAIReply(options?: UseAIReplyOptions): UseAIReplyReturn {
  const [reply, setReply] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);

  // Destructure with defaults to avoid undefined errors
  const {
    ticketId = '',
    customerMessage = '',
    customerName = 'Customer',
    sentiment = 'neutral',
    priority = 'normal',
    ticketStatus = 'open',
  } = options || {};

  const generateReply = useCallback(async () => {
    // Validate required fields before making request
    const trimmedMessage = (customerMessage || '').trim();
    if (!trimmedMessage) {
      console.warn('[useAIReply] No customer message provided');
      setError('No customer message available');
      return;
    }

    setIsLoading(true);
    setError(null);
    setReply('');
    setIsStreaming(true);

    try {
      const response = await fetch('/api/ai/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: ticketId || '',
          customerMessage: trimmedMessage,
          customerName: customerName || 'Customer',
          sentiment: sentiment || 'neutral',
          priority: priority || 'normal',
          ticketStatus: ticketStatus || 'open',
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
  }, [ticketId, customerMessage, customerName, sentiment, priority, ticketStatus]);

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


