# App Overview & Objectives
World Monitor: Trading Edition is a real-time geopolitical and financial dashboard. It bridges the gap between global "macro" events (wars, elections, regulations) and "micro" market moves.
The Mission: Provide traders with a "Predictive Edge" by correlating news sentiment with technical indicators to generate "Buy/Avoid" signals and position-sizing advice.

# Target Audience
Active Retail Traders: Specifically focusing on US Stocks and Major Crypto (BTC/ETH).
Zero-Budget Developers: Utilizing free-tier APIs and local browser processing.

# Core Features
Live Event Stream: A vertical pulse of global news.
Predictive Sentiment Engine: AI classification of news into Sentiment Scores (+1.0 to -1.0).
Interactive Geopolitical Map: A neon dark-mode map highlighting "Hot Zones" (regions with active market-moving news).
Hybrid Signal Logic:
* BUY: Positive News + Bullish Technicals (e.g., RSI < 30 or Price > MA).
* AVOID: Negative News or Bearish Technicals.
Trade Guard (Risk Management):
Position Sizer: Calculates units to buy based on a user-defined risk % (e.g., 1% of balance).
Volatility-Based Exit: Suggested Stop-Loss and Take-Profit based on ATR (Average True Range).

# High-Level Technical Stack
Framework: Vite + React + TypeScript (Optimized for Vercel deployment).
Builder: Antigravity (utilizing Agent Manager for parallel task execution).
Styling: Tailwind CSS + Shadcn/UI (Glassmorphism design).
Charts: TradingView Lightweight Charts (High performance, zero-cost).
Data Integration:
Price Feeds: Binance Public API (Crypto) & Alpha Vantage (Stocks - Free Tier).
News: Antigravity Browser Agents (to scrape/monitor news without high API costs).
Deployment: GitHub Repo -> Vercel (Continuous Deployment).
AI/Sentiment: Hugging Face Inference API (Free tier) using FinBERT.

# Unified Data Model
| Entity | Fields | Purpose |
| :--- | :--- | :--- |
| MarketEvent | id, timestamp, region, headline, sentiment_score | Monitors the "Why" (News). |
| MarketAsset | symbol, price, rsi, moving_avg, atr_volatility | Monitors the "How" (Technical data). |
| TradeSignal | id, asset_id, event_id, type (Buy/Avoid) | The final decision output. |
| RiskProfile | account_balance, risk_pct, max_pos_size | User-defined safety constraints. |

# Development Milestones
Phase 1: UI Foundation: Setup Vite/Tailwind. Create the "Mission Control" layout (Sidebar for News, Center for Map).
Phase 2: Live Data Scaffolding: Connect Binance/Stock APIs and render a basic sparkline chart.
Phase 3: The Brain (Sentiment): Setup the Antigravity agent to pull news and pass it through the Sentiment AI.
Phase 4: Risk Implementation: Create the "Trade Guard" calculator logic.
Phase 5: Deployment: Sync to GitHub via Antigravity MCP and deploy to Vercel.

# Potential Challenges & Solutions
Challenge: API Rate Limits.
Solution: Perform all technical calculations (RSI, ATR) locally in the browser using the trading-signals library.
Challenge: News Noise.
Solution: Use Antigravity's reasoning agents to filter for "Market Moving" keywords before processing sentiment.
