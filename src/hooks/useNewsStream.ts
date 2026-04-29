import { useState, useEffect } from 'react';
import { analyzeSentiment } from '../services/sentiment';

export interface MarketEvent {
  id: string;
  timestamp: string;
  headline: string;
  sentiment_score: number;
}

export function useNewsStream() {
  const [events, setEvents] = useState<MarketEvent[]>([]);

  useEffect(() => {
    let isMounted = true;
    const seenIds = new Set<string>();

    const fetchNews = async () => {
      try {
        // Fetch from a public JSON feed (using Reddit as a proxy for live crypto news)
        const response = await fetch('https://www.reddit.com/r/CryptoCurrency/new.json?limit=5');
        const data = await response.json();
        
        const children = data.data?.children || [];
        
        for (const child of children.reverse()) {
          const post = child.data;
          // Avoid adding duplicates
          if (seenIds.has(post.name)) continue;
          seenIds.add(post.name);

          // Calculate sentiment
          const sentiment = await analyzeSentiment(post.title);
          
          const newEvent: MarketEvent = {
            id: post.name,
            timestamp: new Date(post.created_utc * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            headline: post.title,
            sentiment_score: sentiment
          };

          if (isMounted) {
            setEvents(prev => {
              // Keep only the last 15 events to avoid infinite list
              const updated = [newEvent, ...prev];
              return updated.slice(0, 15);
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch live news stream:", err);
      }
    };

    // Initial fetch
    fetchNews();

    // Poll every 30 seconds
    const interval = setInterval(fetchNews, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return events;
}
