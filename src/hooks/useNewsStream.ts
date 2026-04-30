import { useState, useEffect } from 'react';
import { analyzeSentiment } from '../services/sentiment';

export interface MarketEvent {
  id: string;
  timestamp: string;
  headline: string;
  sentiment_score: number;
  source: string;
}

const RSS_FEEDS = [
  // General News
  { name: 'BBC News', url: 'http://feeds.bbci.co.uk/news/world/rss.xml' },
  { name: 'CNN', url: 'http://rss.cnn.com/rss/cnn_topstories.rss' },
  // Tech
  { name: 'Wired', url: 'https://www.wired.com/feed/rss' },
  { name: 'TechCrunch', url: 'https://techcrunch.com/feed/' },
  // Crypto
  { name: 'CoinTelegraph', url: 'https://cointelegraph.com/rss' },
  { name: 'CoinDesk', url: 'https://www.coindesk.com/arc/outboundfeeds/rss/' },
  // Finance & Trading
  { name: 'Yahoo Finance', url: 'https://finance.yahoo.com/news/rssindex' },
  { name: 'CNBC', url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664' },
  { name: 'MarketWatch', url: 'http://feeds.marketwatch.com/marketwatch/topstories/' },
  { name: 'OilPrice.com', url: 'https://oilprice.com/rss/main' }
];

export function useNewsStream() {
  const [events, setEvents] = useState<MarketEvent[]>([]);

  useEffect(() => {
    let isMounted = true;
    const seenIds = new Set<string>();

    const fetchNews = async () => {
      try {
        const newItems: Array<{ id: string, title: string, time: Date, source: string }> = [];

        // 1. Fetch Reddit Crypto (fallback for crypto specific news)
        try {
          const redditRes = await fetch('https://www.reddit.com/r/CryptoCurrency/new.json?limit=3');
          const redditData = await redditRes.json();
          const children = redditData.data?.children || [];
          for (const child of children) {
            newItems.push({
              id: child.data.name,
              title: child.data.title,
              time: new Date(child.data.created_utc * 1000),
              source: 'Reddit /r/CryptoCurrency'
            });
          }
        } catch (e) {
          console.error("Reddit fetch failed", e);
        }

        // 2. Fetch RSS Feeds via rss2json proxy (from AdrikaPanwar/NEWS-RSS)
        for (const feed of RSS_FEEDS) {
          try {
            const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed.url)}`);
            const data = await res.json();
            if (data.status === 'ok' && data.items) {
              // Take top 3 from each feed to avoid overwhelming the sentiment API
              const items = data.items.slice(0, 3);
              for (const item of items) {
                // Generate a unique ID from the link or guid
                const id = item.guid || item.link;
                // rss2json returns pubDate as "YYYY-MM-DD HH:MM:SS"
                const pubDate = item.pubDate ? new Date(item.pubDate.replace(' ', 'T') + 'Z') : new Date();
                
                newItems.push({
                  id: id,
                  title: item.title,
                  time: pubDate,
                  source: feed.name
                });
              }
            }
          } catch (e) {
            console.error(`RSS fetch failed for ${feed.name}`, e);
          }
        }

        // Sort chronologically (oldest first, so we process them in order and prepend)
        newItems.sort((a, b) => a.time.getTime() - b.time.getTime());

        for (const item of newItems) {
          if (seenIds.has(item.id)) continue;
          seenIds.add(item.id);

          const sentiment = await analyzeSentiment(item.title);
          
          const newEvent: MarketEvent = {
            id: item.id,
            timestamp: item.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            headline: item.title,
            sentiment_score: sentiment,
            source: item.source
          };

          if (isMounted) {
            setEvents(prev => {
              // Keep the latest 40 events since we have a massive amount of sources now
              const updated = [newEvent, ...prev];
              return updated.slice(0, 40);
            });
          }
        }
      } catch (err) {
        console.error("Failed to fetch live news stream:", err);
      }
    };

    // Initial fetch
    fetchNews();

    // Poll every 90 seconds (increased to respect rss2json rate limits given 9 sources)
    const interval = setInterval(fetchNews, 90000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return events;
}
