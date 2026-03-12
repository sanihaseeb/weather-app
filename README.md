# SkyPulse 🌐

A live weather app built with React + Vite. Search any city in the world and get real-time weather data with a beautiful aurora-themed UI that changes dynamically based on current conditions.

## Features

- **Live weather data** — current conditions, 7-day forecast, and hourly details via [Open-Meteo](https://open-meteo.com/) (free, no API key required)
- **Dynamic aurora themes** — background gradient shifts based on weather (clear, rain, snow, thunderstorm, fog, etc.)
- **City search with autocomplete** — debounced dropdown showing up to 5 matching cities as you type
- **Geolocation** — detect and load weather for your current location
- **°C / °F toggle** — switch between metric and imperial units (temperature + wind speed)
- **Recent searches** — last 5 cities saved in localStorage for quick access
- **Sunrise & Sunset times** — pulled from the forecast API
- **Rain probability** — shown per day in the 7-day forecast
- **Glassmorphism UI** — frosted glass cards with animated background orbs

## Tech Stack

- [React 18](https://react.dev/)
- [Vite 5](https://vitejs.dev/)
- [Open-Meteo API](https://open-meteo.com/) — weather & geocoding
- [Nominatim](https://nominatim.openstreetmap.org/) — reverse geocoding for geolocation
- Plain CSS with CSS custom properties for theming

## Getting Started

```bash
# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

```bash
# Build for production
npm run build

# Preview the production build
npm run preview
```

## Project Structure

```
weather-app/
├── index.html          # App entry point
├── vite.config.js      # Vite + React plugin config
├── src/
│   ├── main.jsx        # React root mount
│   ├── App.jsx         # Main component + all logic
│   └── index.css       # Global styles & theming
└── package.json
```

## Weather Themes

| Condition | Theme |
|---|---|
| Clear | Amber → magenta → deep violet |
| Cloudy | Lavender → purple |
| Fog / Drizzle | Teal → violet |
| Rain | Indigo → cyan |
| Snow | Icy white → pale violet |
| Thunderstorm | Electric pink → purple |
| Default | Purple → indigo → blue |
