import { useState, useEffect, useRef } from 'react'

// ─── WMO Weather Codes ────────────────────────────────────────────────────────
const WMO = {
  0:  { icon: '☀️',  desc: 'Clear Sky',             theme: 'clear'    },
  1:  { icon: '🌤️', desc: 'Mainly Clear',           theme: 'clear'    },
  2:  { icon: '⛅',  desc: 'Partly Cloudy',          theme: 'cloudy'   },
  3:  { icon: '☁️',  desc: 'Overcast',               theme: 'overcast' },
  45: { icon: '🌫️', desc: 'Foggy',                  theme: 'fog'      },
  48: { icon: '🌫️', desc: 'Rime Fog',               theme: 'fog'      },
  51: { icon: '🌦️', desc: 'Light Drizzle',          theme: 'drizzle'  },
  53: { icon: '🌦️', desc: 'Moderate Drizzle',       theme: 'drizzle'  },
  55: { icon: '🌦️', desc: 'Dense Drizzle',          theme: 'drizzle'  },
  61: { icon: '🌧️', desc: 'Slight Rain',            theme: 'rain'     },
  63: { icon: '🌧️', desc: 'Moderate Rain',          theme: 'rain'     },
  65: { icon: '🌧️', desc: 'Heavy Rain',             theme: 'rain'     },
  71: { icon: '🌨️', desc: 'Slight Snow',            theme: 'snow'     },
  73: { icon: '🌨️', desc: 'Moderate Snow',          theme: 'snow'     },
  75: { icon: '❄️',  desc: 'Heavy Snow',             theme: 'snow'     },
  77: { icon: '🌨️', desc: 'Snow Grains',            theme: 'snow'     },
  80: { icon: '🌦️', desc: 'Light Showers',          theme: 'drizzle'  },
  81: { icon: '🌧️', desc: 'Moderate Showers',       theme: 'rain'     },
  82: { icon: '⛈️',  desc: 'Violent Showers',        theme: 'thunder'  },
  85: { icon: '🌨️', desc: 'Light Snow Showers',     theme: 'snow'     },
  86: { icon: '🌨️', desc: 'Heavy Snow Showers',     theme: 'snow'     },
  95: { icon: '⛈️',  desc: 'Thunderstorm',           theme: 'thunder'  },
  96: { icon: '⛈️',  desc: 'Thunderstorm + Hail',    theme: 'thunder'  },
  99: { icon: '⛈️',  desc: 'Heavy Thunderstorm',     theme: 'thunder'  },
}

// ─── Weather Themes ───────────────────────────────────────────────────────────
const THEMES = {
  clear:    { grad: 'linear-gradient(160deg,#f59e0b 0%,#d946ef 40%,#0f0a2e 100%)', glow: '#f0abfc' },
  cloudy:   { grad: 'linear-gradient(160deg,#818cf8 0%,#6d28d9 45%,#0d0a2e 100%)', glow: '#c4b5fd' },
  overcast: { grad: 'linear-gradient(160deg,#6366f1 0%,#4338ca 50%,#0a0718 100%)', glow: '#a5b4fc' },
  fog:      { grad: 'linear-gradient(160deg,#2dd4bf 0%,#7c3aed 50%,#0a0a1e 100%)', glow: '#99f6e4' },
  drizzle:  { grad: 'linear-gradient(160deg,#38bdf8 0%,#818cf8 45%,#0a0a1e 100%)', glow: '#7dd3fc' },
  rain:     { grad: 'linear-gradient(160deg,#4f46e5 0%,#0e7490 50%,#060612 100%)', glow: '#67e8f9' },
  snow:     { grad: 'linear-gradient(160deg,#e0f2fe 0%,#a5b4fc 45%,#1e1b4b 100%)', glow: '#f0f9ff' },
  thunder:  { grad: 'linear-gradient(160deg,#ec4899 0%,#7c3aed 45%,#0a0412 100%)', glow: '#f9a8d4' },
  default:  { grad: 'linear-gradient(160deg,#a855f7 0%,#6366f1 40%,#0c4a6e 100%)', glow: '#d8b4fe' },
}

// ─── Unit helpers ─────────────────────────────────────────────────────────────
const toF   = c   => Math.round(c * 9 / 5 + 32)
const toMph = kmh => Math.round(kmh * 0.621371)

function fmtTemp(val, unit) {
  return unit === 'F' ? `${toF(val)}°F` : `${Math.round(val)}°C`
}
function fmtWind(val, unit) {
  return unit === 'F' ? `${toMph(val)} mph` : `${Math.round(val)} km/h`
}
function fmtSun(isoStr) {
  if (!isoStr) return '—'
  return new Date(isoStr).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
}

// ─── Utilities ────────────────────────────────────────────────────────────────
function windDir(deg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
  return dirs[Math.round(deg / 45) % 8]
}

function fmtDay(dateStr, i) {
  if (i === 0) return 'Today'
  return new Date(dateStr).toLocaleDateString('en-US', { weekday: 'short' })
}

// ─── Recent searches (localStorage) ──────────────────────────────────────────
const RECENTS_KEY = 'skypulse_recents'

function loadRecents() {
  try { return JSON.parse(localStorage.getItem(RECENTS_KEY)) ?? [] } catch { return [] }
}

function saveRecent(loc) {
  const prev = loadRecents().filter(r => r.latitude !== loc.latitude || r.longitude !== loc.longitude)
  localStorage.setItem(RECENTS_KEY, JSON.stringify([loc, ...prev].slice(0, 5)))
}

// ─── API ──────────────────────────────────────────────────────────────────────
async function geocode(city, count = 1) {
  const r = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=${count}&language=en&format=json`
  )
  if (!r.ok) throw new Error('Geocoding service unavailable')
  const d = await r.json()
  if (!d.results?.length) throw new Error(`City "${city}" not found`)
  return count === 1 ? d.results[0] : d.results
}

async function reverseGeocode(lat, lon) {
  try {
    const r = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { 'Accept-Language': 'en' } }
    )
    const d = await r.json()
    return {
      name: d.address?.city || d.address?.town || d.address?.village || d.address?.county || 'My Location',
      admin1: d.address?.state || '',
      country: d.address?.country || '',
      latitude: lat,
      longitude: lon,
    }
  } catch {
    return { name: 'My Location', admin1: '', country: '', latitude: lat, longitude: lon }
  }
}

async function fetchWeather(lat, lon) {
  const p = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'temperature_2m', 'apparent_temperature', 'relative_humidity_2m',
      'wind_speed_10m', 'wind_direction_10m', 'precipitation',
      'visibility', 'uv_index', 'weather_code',
    ].join(','),
    daily: [
      'weather_code', 'temperature_2m_max', 'temperature_2m_min',
      'sunrise', 'sunset', 'precipitation_probability_max',
    ].join(','),
    wind_speed_unit: 'kmh',
    forecast_days: 7,
    timezone: 'auto',
  })
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?${p}`)
  if (!r.ok) throw new Error('Weather service unavailable')
  return r.json()
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function DetailCard({ icon, label, value, glow }) {
  return (
    <div className="detail-card" style={{ '--glow': glow }}>
      <span className="detail-icon">{icon}</span>
      <span className="detail-value">{value}</span>
      <span className="detail-label">{label}</span>
    </div>
  )
}

function ForecastCard({ day, icon, high, low, rainChance, glow, isToday, unit }) {
  return (
    <div className={`forecast-card${isToday ? ' forecast-today' : ''}`} style={{ '--glow': glow }}>
      <span className="fc-day">{day}</span>
      <span className="fc-icon">{icon}</span>
      <span className="fc-high">{unit === 'F' ? toF(high) : high}°</span>
      <span className="fc-low">{unit === 'F' ? toF(low) : low}°</span>
      {rainChance != null && (
        <span className="fc-rain">💧{rainChance}%</span>
      )}
    </div>
  )
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [query, setQuery]             = useState('')
  const [data, setData]               = useState(null)
  const [loading, setLoading]         = useState(false)
  const [geoLoading, setGeoLoading]   = useState(false)
  const [error, setError]             = useState(null)
  const [theme, setTheme]             = useState(THEMES.default)
  const [suggestions, setSuggestions] = useState([])
  const [showDrop, setShowDrop]       = useState(false)
  const [unit, setUnit]               = useState('C')
  const [recents, setRecents]         = useState(loadRecents)
  const debounceRef = useRef(null)
  const wrapRef     = useRef(null)

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setShowDrop(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Debounced suggestions fetch
  function handleQueryChange(val) {
    setQuery(val)
    setShowDrop(false)
    clearTimeout(debounceRef.current)
    if (val.trim().length < 2) { setSuggestions([]); return }
    debounceRef.current = setTimeout(async () => {
      try {
        const results = await geocode(val.trim(), 5)
        setSuggestions(Array.isArray(results) ? results : [results])
        setShowDrop(true)
      } catch { setSuggestions([]) }
    }, 300)
  }

  async function doSearchByLoc(loc) {
    setShowDrop(false)
    setSuggestions([])
    setLoading(true)
    setError(null)
    setData(null)
    setQuery([loc.name, loc.admin1, loc.country].filter(Boolean).join(', '))
    try {
      const wx  = await fetchWeather(loc.latitude, loc.longitude)
      const wmo = WMO[wx.current.weather_code] ?? { icon: '🌡️', desc: 'Unknown', theme: 'default' }
      setTheme(THEMES[wmo.theme] ?? THEMES.default)
      setData({ loc, wx, wmo })
      saveRecent(loc)
      setRecents(loadRecents())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function doSearchByQuery() {
    const q = query.trim()
    if (!q) return
    setShowDrop(false)
    setLoading(true)
    setError(null)
    setData(null)
    try {
      const loc = await geocode(q)
      await doSearchByLoc(loc)
    } catch (e) {
      setError(e.message)
      setLoading(false)
    }
  }

  async function useMyLocation() {
    if (!navigator.geolocation) { setError('Geolocation not supported by your browser'); return }
    setGeoLoading(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        const loc = await reverseGeocode(coords.latitude, coords.longitude)
        setGeoLoading(false)
        doSearchByLoc(loc)
      },
      () => {
        setGeoLoading(false)
        setError('Location access denied. Please allow location permission.')
      }
    )
  }

  function handleKeyDown(e) {
    if (e.key === 'Enter') doSearchByQuery()
    if (e.key === 'Escape') setShowDrop(false)
  }

  // Initial load — most recent city or London
  useEffect(() => {
    const saved = loadRecents()
    if (saved.length > 0) {
      doSearchByLoc(saved[0])
    } else {
      doSearchByLoc({ name: 'London', admin1: 'England', country: 'United Kingdom', latitude: 51.5085, longitude: -0.1257 })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const t   = theme
  const c   = data?.wx?.current
  const vis = c
    ? c.visibility >= 1000
      ? `${(c.visibility / 1000).toFixed(1)} km`
      : `${c.visibility} m`
    : ''
  const sunrise = data?.wx?.daily?.sunrise?.[0]
  const sunset  = data?.wx?.daily?.sunset?.[0]

  return (
    <div className="app" style={{ '--grad': t.grad, '--glow': t.glow }}>
      <div className="orb orb-a" />
      <div className="orb orb-b" />

      <div className="container">
        {/* ── Header ── */}
        <header className="header">
          <div className="logo">
            <span className="logo-icon">🌐</span>
            <span className="logo-text">SkyPulse</span>
          </div>
          <div className="unit-toggle">
            <button
              className={`unit-btn${unit === 'C' ? ' active' : ''}`}
              onClick={() => setUnit('C')}
            >°C</button>
            <button
              className={`unit-btn${unit === 'F' ? ' active' : ''}`}
              onClick={() => setUnit('F')}
            >°F</button>
          </div>
        </header>

        {/* ── Search ── */}
        <div className="search-wrap" ref={wrapRef}>
          <div className="search-bar">
            <span className="search-mag">⌕</span>
            <input
              className="search-input"
              type="text"
              placeholder="Search any city…"
              value={query}
              onChange={e => handleQueryChange(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => suggestions.length > 0 && setShowDrop(true)}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              className="geo-btn"
              onClick={useMyLocation}
              disabled={geoLoading}
              title="Use my location"
            >
              {geoLoading ? <span className="btn-spinner dark" /> : '📍'}
            </button>
            <button
              className="search-btn"
              onClick={doSearchByQuery}
              disabled={loading}
            >
              {loading ? <span className="btn-spinner" /> : 'Search'}
            </button>
          </div>

          {showDrop && suggestions.length > 0 && (
            <div className="suggestions-drop">
              {suggestions.map(s => (
                <button
                  key={`${s.latitude}-${s.longitude}`}
                  className="suggestion-item"
                  onMouseDown={() => doSearchByLoc(s)}
                >
                  <span className="sug-icon">📍</span>
                  <span className="sug-name">{s.name}</span>
                  <span className="sug-region">{[s.admin1, s.country].filter(Boolean).join(', ')}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Recent searches ── */}
        {recents.length > 0 && !showDrop && (
          <div className="recent-chips">
            {recents.map(r => (
              <button
                key={`${r.latitude}-${r.longitude}`}
                className="recent-chip"
                onClick={() => doSearchByLoc(r)}
              >
                🕐 {r.name}
              </button>
            ))}
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div className="error-box" role="alert">
            <span className="error-icon">⚠</span>
            <span>{error}</span>
          </div>
        )}

        {/* ── Loading ── */}
        {loading && (
          <div className="loading-wrap">
            <div className="big-spinner" />
            <p>Fetching weather…</p>
          </div>
        )}

        {/* ── Weather ── */}
        {data && !loading && (
          <div className="weather-wrap fade-in">

            {/* Hero card */}
            <div className="hero-card">
              <div className="hero-top">
                <div>
                  <h1 className="city-name">{data.loc.name}</h1>
                  <p className="region">
                    {[data.loc.admin1, data.loc.country].filter(Boolean).join(', ')}
                  </p>
                </div>
                <p className="datetime">
                  {new Date().toLocaleDateString('en-US', {
                    weekday: 'long', month: 'long', day: 'numeric',
                  })}
                  {' · '}
                  {new Date().toLocaleTimeString('en-US', {
                    hour: '2-digit', minute: '2-digit',
                  })}
                </p>
              </div>

              <div className="hero-main">
                <span className="hero-icon float-anim">{data.wmo.icon}</span>
                <div className="hero-right">
                  <div className="temp-row">
                    <span className="temperature">
                      {unit === 'F' ? toF(c.temperature_2m) : Math.round(c.temperature_2m)}
                    </span>
                    <span className="temp-unit">{unit === 'F' ? '°F' : '°C'}</span>
                  </div>
                  <p className="condition">{data.wmo.desc}</p>
                  <p className="feels-like">
                    Feels like {fmtTemp(c.apparent_temperature, unit)}
                  </p>
                </div>
              </div>
            </div>

            {/* Detail grid */}
            <div className="details-grid">
              <DetailCard icon="💧" label="Humidity"      value={`${c.relative_humidity_2m}%`}    glow={t.glow} />
              <DetailCard icon="💨" label="Wind"          value={fmtWind(c.wind_speed_10m, unit)}  glow={t.glow} />
              <DetailCard icon="🧭" label="Direction"     value={windDir(c.wind_direction_10m)}    glow={t.glow} />
              <DetailCard icon="🌂" label="Precipitation" value={`${c.precipitation} mm`}          glow={t.glow} />
              <DetailCard icon="👁" label="Visibility"    value={vis}                              glow={t.glow} />
              <DetailCard icon="🔆" label="UV Index"      value={c.uv_index}                       glow={t.glow} />
              <DetailCard icon="🌅" label="Sunrise"       value={fmtSun(sunrise)}                  glow={t.glow} />
              <DetailCard icon="🌇" label="Sunset"        value={fmtSun(sunset)}                   glow={t.glow} />
              <DetailCard icon="🌧️" label="Rain Chance"  value={`${data.wx.daily.precipitation_probability_max?.[0] ?? 0}%`} glow={t.glow} />
            </div>

            {/* 7-day forecast */}
            <div className="forecast-section">
              <h2 className="section-title">7-Day Forecast</h2>
              <div className="forecast-row">
                {data.wx.daily.time.map((dateStr, i) => {
                  const info = WMO[data.wx.daily.weather_code[i]] ?? { icon: '🌡️' }
                  return (
                    <ForecastCard
                      key={dateStr}
                      day={fmtDay(dateStr, i)}
                      icon={info.icon}
                      high={Math.round(data.wx.daily.temperature_2m_max[i])}
                      low={Math.round(data.wx.daily.temperature_2m_min[i])}
                      rainChance={data.wx.daily.precipitation_probability_max?.[i]}
                      glow={t.glow}
                      isToday={i === 0}
                      unit={unit}
                    />
                  )
                })}
              </div>
            </div>

            <p className="updated-at">Last updated {new Date().toLocaleTimeString()}</p>
          </div>
        )}
      </div>
    </div>
  )
}
