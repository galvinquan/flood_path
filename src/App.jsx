

import { useState, useEffect, Fragment } from 'react'

import {

  MapContainer,

  TileLayer,

  Marker,

  Polyline,

  Circle,

  CircleMarker,

  useMapEvents,

} from 'react-leaflet'

import L from 'leaflet'

import 'leaflet/dist/leaflet.css'

import './App.css'







// Tọa độ trung tâm Hà Nội

const HANOI = [21.0285, 105.8542]



// Sửa lỗi icon mặc định của Leaflet khi dùng với Vite

const markerIcon = new L.Icon({

  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',

  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',

  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',

  iconSize: [25, 41],

  iconAnchor: [12, 41],

})



function MapClickHandler({ onPick }) {

  useMapEvents({

    click(event) {

      onPick([event.latlng.lat, event.latlng.lng])

    },

  })

  return null

}





function getRoutePositions(pathCoords) {

  if (!Array.isArray(pathCoords)) return []



  return pathCoords

    .map((point) => {

      if (Array.isArray(point) && point.length >= 2) {

        return [Number(point[0]), Number(point[1])]

      }



      if (point && typeof point === 'object') {

        const lat = Number(point.lat ?? point.latitude)

        const lon = Number(

          point.lon ?? point.lng ?? point.longitude

        )



        if (Number.isFinite(lat) && Number.isFinite(lon)) {

          return [lat, lon]

        }

      }



      return null

    })

    .filter(

      (point) =>

        point !== null &&

        Number.isFinite(point[0]) &&

        Number.isFinite(point[1]) &&

        Math.abs(point[0]) <= 90 &&

        Math.abs(point[1]) <= 180

    )

}
const suggestionBoxStyle = {
  position: 'absolute',
  top: '100%',
  left: 0,
  right: 0,
  zIndex: 2000,
  background: '#FFFFFF',
  border: '1px solid #D6DEEA',
  borderRadius: 10,
  boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
  maxHeight: 220,
  overflowY: 'auto',
}

const suggestionItemStyle = {
  display: 'block',
  width: '100%',
  padding: '10px 12px',
  border: 'none',
  borderBottom: '1px solid #E8EDF4',
  background: '#FFFFFF',
  textAlign: 'left',
  cursor: 'pointer',
  color: '#172033',
}

function getWaterDepthAtTime(point, time) {
  const initialDepth = Number(point.depth) || 0
  const waterRate = Number(point.drainRate) || 0
  return Math.max(0, initialDepth + waterRate * time)
}



function App() {

  const [scenario, setScenario] = useState('wall')

  const [vehicle, setVehicle] = useState('motorbike')

  const [time, setTime] = useState(0)

  const [weight, setWeight] = useState(1)

  const [floodPoints, setFloodPoints] = useState([])

  const [start, setStart] = useState([21.0285, 105.8542])

  const [goal, setGoal] = useState([21.035, 105.845])

  const [pickMode, setPickMode] = useState('flood')

  const [result, setResult] = useState(null)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')
  const [placeQueries, setPlaceQueries] = useState({
    start: '',
    goal: '',
  })

  const [activePlaceField, setActivePlaceField] = useState(null)
  const [placeSuggestions, setPlaceSuggestions] = useState([])
  const [placeLoading, setPlaceLoading] = useState(false)

  // Kết quả so sánh A* và Weighted A*
  const [comparison, setComparison] = useState(null)
  const [selectedRoute, setSelectedRoute] = useState('weighted')
  useEffect(() => {
  if (!activePlaceField) return

  const query = placeQueries[activePlaceField]?.trim() || ''

  if (query.length < 3) {
    setPlaceSuggestions([])
    setPlaceLoading(false)
    return
  }

  let cancelled = false

  const timer = setTimeout(async () => {
    setPlaceLoading(true)

    try {
      
const url =
  `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
  '&lat=21.0285&lon=105.8542&limit=10&location_bias_scale=0.2'


      const response = await fetch(url)

      if (!response.ok) {
        throw new Error('Không thể tìm địa điểm')
      }

      const data = await response.json()

      
      if (!cancelled) {
        const hanoiResults = (data.features || []).filter((feature) => {
          const p = feature.properties || {}
          const address = [
            p.city,
            p.county,
            p.state,
            p.district,
            p.name,
            p.street,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()

          return (
            address.includes('hanoi') ||
            address.includes('ha noi') ||
            address.includes('hà nội')
          )
        })

        setPlaceSuggestions(hanoiResults)
      }

    } catch {
      if (!cancelled) {
        setPlaceSuggestions([])
      }
    } finally {
      if (!cancelled) {
        setPlaceLoading(false)
      }
    }
  }, 400)

  return () => {
    cancelled = true
    clearTimeout(timer)
  }
}, [placeQueries, activePlaceField])
  function choosePlace(feature) {
  const [lon, lat] = feature.geometry.coordinates
  const field = activePlaceField

  if (!field || !Number.isFinite(lat) || !Number.isFinite(lon)) {
    return
  }

  const p = feature.properties || {}

  const label = [
    p.name,
    p.street,
    p.city,
    p.state,
  ]
    .filter(Boolean)
    .filter((value, index, arr) => arr.indexOf(value) === index)
    .join(', ')

  const coords = [lat, lon]

  if (field === 'start') {
    setStart(coords)
  } else {
    setGoal(coords)
  }

  setPlaceQueries((previous) => ({
    ...previous,
    [field]: label || `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
  }))

  setActivePlaceField(null)
  setPlaceSuggestions([])
  setComparison(null)
  setResult(null)
  setError('')
}


  function choosePoint(point) {

  setResult(null)

  setError('')



  if (pickMode === 'start') {

    setStart(point)

  } else if (pickMode === 'goal') {

    setGoal(point)

  } else if (pickMode === 'flood') {

    setFloodPoints((previous) => [

      ...previous,

      
      {
        id: `${Date.now()}-${previous.length}`,
        coords: point,
        depth: 10,
        drainRate: 0,
      }


    ])

  }

}





async function runSearch() {

  setLoading(true)

  setError('')

  setResult(null)



  try {

    const response = await fetch('http://127.0.0.1:8000/api/solve', {

      method: 'POST',

      headers: {

        'Content-Type': 'application/json',

      },

      body: JSON.stringify({
  start_coords: start,
  goal_coords: goal,
  vehicle,
  w: weight,
  start_time: time,
  mode: 'tradeoff',
  compare: true,
  flood_points: floodPoints.map((point) => ({
  coords: point.coords,
  depth_mm: point.depth * 10,
  rate_cm_min: point.drainRate ?? 0,
  radius_m: 250,
})),
}),

    })



    if (!response.ok) {

      throw new Error(`API trả về lỗi HTTP ${response.status}`)

    }



    const data = await response.json()



    console.log('=== FLOODPATH DEBUG ===')

    console.log('Toàn bộ kết quả:', data)

    console.log('Tìm thấy đường:', data.found)

    console.log('Tọa độ đường đi:', data.path_coords)

    console.log('Số điểm trên đường:', data.path_coords?.length)



    
setComparison(data)
setSelectedRoute('weighted')
setResult(null)

const hasRoute =
  data.astar?.found || data.weighted?.found

if (!hasRoute) {
  setError('Không tìm được tuyến đường phù hợp giữa hai điểm.')
}


  } catch (err) {

    setError(

      err.message === 'Failed to fetch'

        ? 'Không kết nối được backend. Kiểm tra server tại cổng 8000.'

        : err.message

    )

  } finally {

    setLoading(false)

  }

}





  return (

    <main className="app-shell">

      <header className="topbar">

        <div className="brand">

          <div className="brand-icon">F</div>

          <div>

            <h1>FloodPath</h1>

            <p>Flood-aware route intelligence</p>

          </div>

        </div>

        <div className="status">

          <span className="status-dot" />

          MAP VIEW

        </div>

      </header>



      <section className="intro">

        <div>

          <p className="eyebrow">HANOI · SMART MOBILITY</p>

          <h2>Find a safer way through the flood.</h2>

          <p className="intro-text">

            Explore routes with flood-aware costs and AI search algorithms.

          </p>

        </div>

        <div className="algorithm-badge">

          <span>SEARCH ENGINE</span>

          <strong>{weight === 1 ? 'A*' : `Weighted A* · w=${weight}`}</strong>

        </div>

      </section>



      <section className="workspace">

        <aside className="sidebar">

          <div className="panel">

            <div className="panel-heading">

              <span className="step-number">01</span>

              <div>

                <h3>Demo scenario</h3>

                <p>Choose a predefined test</p>

              </div>

            </div>



            <div className="scenario-list">

              <button

                className={scenario === 'wall' ? 'scenario active' : 'scenario'}

                onClick={() => setScenario('wall')}

              >

                <span className="scenario-symbol">↗</span>

                <span>

                  <strong>Flood barrier</strong>

                  <small>Compare motorbike vs car</small>

                </span>

                <span className="radio-dot" />

              </button>



              <button

                className={scenario === 'timeline' ? 'scenario active' : 'scenario'}

                onClick={() => setScenario('timeline')}

              >

                <span className="scenario-symbol">◷</span>

                <span>

                  <strong>Water timeline</strong>

                  <small>Rising and receding water</small>

                </span>

                <span className="radio-dot" />

              </button>

            </div>

          </div>



          <div className="panel">

            <div className="panel-heading">

              <span className="step-number">02</span>

              <div>

                <h3>Route configuration</h3>

                <p>Set your travel conditions</p>

              </div>

            </div>



            <label className="field-label">VEHICLE TYPE</label>

            <div className="segmented">

              <button

                className={vehicle === 'motorbike' ? 'selected' : ''}

                onClick={() => setVehicle('motorbike')}

              >

                Motorbike

              </button>

              <button

                className={vehicle === 'car' ? 'selected' : ''}

                onClick={() => setVehicle('car')}

              >

                Car

              </button>

            </div>
            <label className="field-label">STARTING POINT</label>

<div style={{ position: 'relative', marginBottom: 12 }}>
  <input
    type="text"
    value={placeQueries.start}
    placeholder="Nhập địa chỉ hoặc địa điểm..."
    autoComplete="off"
    onFocus={() => setActivePlaceField('start')}
    onChange={(e) => {
      setPlaceQueries((previous) => ({
        ...previous,
        start: e.target.value,
      }))
      setActivePlaceField('start')
    }}
    style={{
      width: '100%',
      boxSizing: 'border-box',
      padding: '11px 12px',
      border: '1px solid #D6DEEA',
      borderRadius: 10,
    }}
  />

  {activePlaceField === 'start' && (
    <div style={suggestionBoxStyle}>
      {placeLoading && <div style={suggestionItemStyle}>Đang tìm...</div>}

      {placeSuggestions.map((feature, index) => (
        <button
          key={`${feature.properties?.osm_id || 'place'}-${index}`}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => choosePlace(feature)}
          style={suggestionItemStyle}
        >
          <strong>{feature.properties?.name || 'Địa điểm'}</strong>
          <div style={{ fontSize: 12, color: '#64748B' }}>
            {[
              feature.properties?.street,
              feature.properties?.city,
              feature.properties?.state,
            ].filter(Boolean).join(', ')}
          </div>
        </button>
      ))}
    </div>
  )}
</div>

<label className="field-label">DESTINATION</label>

<div style={{ position: 'relative', marginBottom: 12 }}>
  <input
    type="text"
    value={placeQueries.goal}
    placeholder="Nhập điểm đến..."
    autoComplete="off"
    onFocus={() => setActivePlaceField('goal')}
    onChange={(e) => {
      setPlaceQueries((previous) => ({
        ...previous,
        goal: e.target.value,
      }))
      setActivePlaceField('goal')
    }}
    style={{
      width: '100%',
      boxSizing: 'border-box',
      padding: '11px 12px',
      border: '1px solid #D6DEEA',
      borderRadius: 10,
    }}
  />

  {activePlaceField === 'goal' && (
    <div style={suggestionBoxStyle}>
      {placeLoading && <div style={suggestionItemStyle}>Đang tìm...</div>}

      {placeSuggestions.map((feature, index) => (
        <button
          key={`${feature.properties?.osm_id || 'place'}-${index}`}
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => choosePlace(feature)}
          style={suggestionItemStyle}
        >
          <strong>{feature.properties?.name || 'Địa điểm'}</strong>
          <div style={{ fontSize: 12, color: '#64748B' }}>
            {[
              feature.properties?.street,
              feature.properties?.city,
              feature.properties?.state,
            ].filter(Boolean).join(', ')}
          </div>
        </button>
      ))}
    </div>
  )}
</div>



            <label className="field-label">MAP SELECTION MODE</label>

            <select value={pickMode} onChange={e => setPickMode(e.target.value)}>

              <option value="start">Set starting point</option>

              <option value="goal">Set destination</option>

              <option value="flood">Set flood location</option>

            </select>



            <div className="coordinate-list">

              <div>

                <span className="point-key start-key" />

                <span>Start</span>

                <code>{start[0].toFixed(4)}, {start[1].toFixed(4)}</code>

              </div>

              <div>

                <span className="point-key goal-key" />

                <span>Destination</span>

                <code>{goal[0].toFixed(4)}, {goal[1].toFixed(4)}</code>

              </div>

              <div>

                <span className="point-key flood-key" />

                <span>Flood points</span>

                <code>{floodPoints.length} selected</code>

              </div>

            </div>

            {floodPoints.length === 0 && (
              <p className="hint">Chọn “Set flood location”, rồi click bản đồ để thêm điểm ngập. Mỗi điểm có độ sâu riêng.</p>
            )}
            {floodPoints.length > 0 && (
            <div className="flood-point-list">

              {floodPoints.map((point, index) => (

                <div

                  key={point.id}

                  style={{

                    display: 'flex',

                    alignItems: 'center',

                    justifyContent: 'space-between',

                    gap: 8,

                    marginTop: 8,

                  }}

                >

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>
                      Flood {index + 1} · {point.depth} cm
                    </div>
                    <div style={{ fontSize: 12, color: '#73819a', marginBottom: 6 }}>
                      {point.coords[0].toFixed(4)}, {point.coords[1].toFixed(4)}
                    </div>
                    <input
                      aria-label={`Flood point ${index + 1} water depth in centimeters`}
                      type="range"
                      min="0"
                      max="100"
                      value={point.depth}
                      onChange={(e) => {
                        const depth = Number(e.target.value)
                        setFloodPoints((previous) =>
                          previous.map((item) =>
                            item.id === point.id ? { ...item, depth } : item
                          )
                        )
                        setResult(null)
                        setError('')
                      }}
                      style={{ width: '100%', maxWidth: 260 }}
                    />

                    
<div style={{ marginTop: 8 }}>
  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      fontSize: 12,
      marginBottom: 4,
    }}
  >
    <label htmlFor={`drain-${point.id}`}>
      Tốc độ biến thiên mực nước
    </label>

    <strong>
      {point.drainRate > 0 ? '+' : ''}
      {point.drainRate.toFixed(2)} cm/phút
    </strong>
  </div>

  <input
    id={`drain-${point.id}`}
    aria-label={`Flood point ${index + 1} water level change rate`}
    type="range"
    min="-1"
    max="1"
    step="0.05"
    value={point.drainRate}
    onChange={(e) => {
      const drainRate = Number(e.target.value)

      setFloodPoints((previous) =>
        previous.map((item) =>
          item.id === point.id
            ? { ...item, drainRate }
            : item
        )
      )

      setResult(null)
      setError('')
    }}
    style={{ width: '100%', maxWidth: 260 }}
  />

  <div
    style={{
      display: 'flex',
      justifyContent: 'space-between',
      maxWidth: 260,
      fontSize: 11,
      color: '#73819a',
    }}
  >
    <span>−1 · Rút nước</span>
    <span>0 · Ổn định</span>
    <span>+1 · Nước dâng</span>
  </div>
</div>

<div style={{ fontSize: 12, color: '#73819a' }}>
  Độ sâu lúc này:{' '}
  {getWaterDepthAtTime(point, time).toFixed(1)} cm
  {' · '}
  {getWaterDepthAtTime(point, time) === 0
    ? 'Đã rút hết'
    : point.drainRate > 0
      ? 'Đang dâng'
      : point.drainRate < 0
        ? 'Đang rút'
        : 'Ổn định'}
</div>

                  </div>

                  <button

                    type="button"

                    onClick={() => {

                      setFloodPoints((previous) =>

                        previous.filter((item) => item.id !== point.id)

                      )

                      setResult(null)

                      setError('')

                    }}

                  >

                    Remove

                  </button>

                </div>

              ))}



              <button

                type="button"

                onClick={() => {

                  setFloodPoints([])

                  setResult(null)

                  setError('')

                }}

                style={{ marginTop: 10 }}

              >

                Clear all flood points

              </button>

            </div>

          )}

          </div>



          <div className="panel">

            <div className="panel-heading">

              <span className="step-number">03</span>

              <div>

                <h3>Flood simulation</h3>

                <p>Adjust water and departure time</p>

              </div>

            </div>

              <div className="slider-heading time-heading">

              <label>Departure time</label>

              <strong>{time} min</strong>

            </div>

            <input

              type="range"

              min="0"

              max="70"

              step="5"

              value={time}

              onChange={(e) => {
              setTime(Number(e.target.value))
              setResult(null)
              setError('')
            }}

            />

            <div className="range-labels">

              <span>0 min</span>

              <span>70 min</span>

            </div>

            <div
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                background: '#EFF6FF',
                color: '#1E3A8A',
              }}
            >
              <strong>WATER RECESSION · {time} MIN</strong>

              <p style={{ margin: '6px 0', fontSize: 13 }}>
                {floodPoints.length === 0
                  ? 'Thêm điểm ngập để bắt đầu mô phỏng nước rút.'
                  : `Đang mô phỏng ${floodPoints.length} điểm ngập độc lập.`}
              </p>

              {floodPoints.map((point, index) => {
                const depth = getWaterDepthAtTime(point, time)

                return (
                  <div
                    key={point.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      fontSize: 13,
                      padding: '4px 0',
                    }}
                  >
                    <span>Flood {index + 1}</span>

                    <strong>
                      {depth.toFixed(1)} cm
                      {depth === 0
                        ? ' · DRY'
                        : point.drainRate > 0
                          ? ' · RISING'
                          : point.drainRate < 0
                            ? ' · RECEDING'
                            : ' · STABLE'}
                    </strong>
                  </div>
                )
              })}
            </div>




            <label className="field-label">WEIGHTED A* FACTOR</label>

            <div className="slider-heading">

              <label>WEIGHTED A* FACTOR (w)</label>

              <strong>{weight.toFixed(1)}</strong>

            </div>



            <input

              type="range"

              min="1"

              max="5"

              step="0.1"

              value={weight}

              onChange={e => {

                setWeight(Number(e.target.value))

                setResult(null)

                setError('')

              }}

            />



            <div className="range-labels">

              <span>1.0 · A*</span>

              <span>5.0 · Weighted A*</span>

            </div>

            <p className="hint">

              w = 1 uses standard A*. Higher weights prioritize the heuristic.

            </p>



            <button

              className="run-button"

              onClick={runSearch}

              disabled={loading}

            >

              <span>{loading ? '⏳' : '▶'}</span>

              {loading ? 'Searching...' : 'Run route search'}

            </button>

          </div>

        </aside>



        <section className="map-panel">

          <div className="map-toolbar">

            <div>

              <span className="map-live-dot" />

              <strong>Hanoi road network</strong>

              <span className="map-subtitle">OpenStreetMap</span>

            </div>

            <span className="map-tag">INTERACTIVE MAP</span>

          </div>

          
<div
  style={{
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
    gap: 12,
    padding: 16,
    background: '#F8FAFC',
    borderBottom: '1px solid #E2E8F0',
  }}
>
  {[
    {
      key: 'astar',
      name: 'A*',
      subtitle: 'Standard A*',
      color: '#2563EB',
      data: comparison?.astar,
    },
    {
      key: 'weighted',
      name: 'Weighted A*',
      subtitle: `Weighted search · w=${weight.toFixed(1)}`,
      color: '#9333EA',
      data: comparison?.weighted,
    },
  ].map((route) => {
    const data = route.data
    const active = selectedRoute === route.key

    return (
      <button
        key={route.key}
        type="button"
        onClick={() => setSelectedRoute(route.key)}
        disabled={!data?.found}
        style={{
          textAlign: 'left',
          padding: 14,
          borderRadius: 12,
          border: `2px solid ${active ? route.color : '#E2E8F0'}`,
          background: active ? '#FFFFFF' : '#F8FAFC',
          cursor: data?.found ? 'pointer' : 'not-allowed',
          opacity: data?.found ? 1 : 0.55,
          color: '#172033',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: route.color,
              flexShrink: 0,
            }}
          />
          <strong>{route.name}</strong>
          {active && <span style={{ marginLeft: 'auto', fontSize: 11 }}>SELECTED</span>}
        </div>

        <div style={{ marginTop: 5, fontSize: 12, color: '#64748B' }}>
          {route.subtitle}
        </div>

        {!comparison ? (
          <p style={{ marginBottom: 0, fontSize: 13 }}>
            Chạy tìm đường để so sánh
          </p>
        ) : !data?.found ? (
          <p style={{ marginBottom: 0, fontSize: 13 }}>
            Không tìm được tuyến
          </p>
        ) : (
          <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.8 }}>
            <div>
              <span style={{ color: '#64748B' }}>Cost: </span>
              <strong>{Number.isFinite(Number(data.cost))
                ? Number(data.cost).toLocaleString('vi-VN')
                : 'N/A'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748B' }}>Nodes expanded: </span>
              <strong>{data.nodes_expanded ?? 'N/A'}</strong>
            </div>
            <div>
              <span style={{ color: '#64748B' }}>Số điểm tuyến: </span>
              <strong>{getRoutePositions(data.path_coords).length}</strong>
            </div>
          </div>
        )}
      </button>
    )
  })}
</div>




          <div className="map-container">

            <MapContainer

              center={HANOI}

              zoom={13}

              scrollWheelZoom

              className="leaflet-map"

            >

              <TileLayer

                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

              />

              <MapClickHandler onPick={choosePoint} />



                <Marker position={start} icon={markerIcon} />

                <Marker position={goal} icon={markerIcon} />



                {floodPoints.map((point) => {

                const currentDepthCm = getWaterDepthAtTime(point, time)
                const depthMm = currentDepthCm * 10

                const radiusM = 250



                // Biên ngoài của vùng có độ sâu trên 10 mm.

                const lightRadius =

                  depthMm > 10

                    ? radiusM * (1 - 10 / depthMm)

                    : 0



                // Biên của vùng có độ sâu trên 30 mm.

                const darkRadius =

                  depthMm > 30

                    ? radiusM * (1 - 30 / depthMm)

                    : 0



                return (

                  <Fragment key={point.id}>

                    {lightRadius > 0 && (

                      <Circle

                        center={point.coords}

                        radius={lightRadius}

                        pathOptions={{

                          color: '#91C9F7',

                          weight: 1,

                          fillColor: '#91C9F7',

                          fillOpacity: 0.55,

                        }}

                      />

                    )}



                    {darkRadius > 0 && (

                      <Circle

                        center={point.coords}

                        radius={darkRadius}

                        pathOptions={{

                          color: '#174A9C',

                          weight: 1,

                          fillColor: '#174A9C',

                          fillOpacity: 0.65,

                        }}

                      />

                    )}



                    <CircleMarker

                      center={point.coords}

                      radius={6}

                      pathOptions={{

                        color: '#FFFFFF',

                        weight: 2,

                        fillColor: currentDepthCm > 0 ? '#DC2626' : '#16A34A',

                        fillOpacity: 1,

                      }}

                    />

                  </Fragment>

                )

              })}





                {comparison?.astar?.found &&
  getRoutePositions(comparison.astar.path_coords).length > 1 && (
    <Polyline
      positions={getRoutePositions(comparison.astar.path_coords)}
      pathOptions={{
        color: '#2563EB',
        weight: selectedRoute === 'astar' ? 7 : 4,
        opacity: selectedRoute === 'astar' ? 1 : 0.65,
      }}
      eventHandlers={{
        click: () => setSelectedRoute('astar'),
      }}
    />
  )}

{comparison?.weighted?.found &&
  getRoutePositions(comparison.weighted.path_coords).length > 1 && (
    <Polyline
      positions={getRoutePositions(comparison.weighted.path_coords)}
      pathOptions={{
        color: '#9333EA',
        weight: selectedRoute === 'weighted' ? 7 : 4,
        opacity: selectedRoute === 'weighted' ? 1 : 0.65,
      }}
      eventHandlers={{
        click: () => setSelectedRoute('weighted'),
      }}
    />
  )}



            </MapContainer>

            <div className="map-instruction">

              Click the map to set the selected point

            </div>

          </div>



          <div className="map-legend">

            <div><span className="legend-dot start-key" /> Start</div>

            <div><span className="legend-dot goal-key" /> Destination</div>

            <div><span className="legend-dot flood-key" /> Flood location</div>

          </div>



          <div className="search-panel">

            <div className="search-title">

              <div>

                <p className="eyebrow">AI SEARCH INSPECTOR</p>

                <h3>Search diagnostics</h3>

              </div>



              <span className="pending-tag">

                {loading

                  ? 'SEARCHING...'

                  : error

                    ? 'ERROR'

                    : result

                      ? 'API CONNECTED'

                      : 'READY'}

              </span>

            </div>



            {error && (

              <div style={{ color: '#dc2626', margin: '12px 0' }}>

                {error}

              </div>

            )}



            <div className="diagnostic-grid">

              <div>

                <span>Route status</span>

                <strong>

                  {result

                    ? result.found

                      ? 'Found'

                      : 'No route'

                    : 'Not run'}

                </strong>

              </div>



              <div>

                <span>Total cost</span>

                <strong>

                  {result?.cost != null

                    ? result.cost.toLocaleString()

                    : '—'}

                </strong>

              </div>



              <div>

                <span>Nodes expanded</span>

                <strong>{result?.nodes_expanded ?? '—'}</strong>

              </div>



              <div>

                <span>Path nodes</span>

                <strong>{result?.path?.length ?? '—'}</strong>

              </div>

            </div>



            {result && (

              <div style={{ marginTop: 20 }}>

                <h4>Route result</h4>



                <p>

                  <strong>Algorithm:</strong>{' '}

                  {result.w === 1 ? 'A*' : `Weighted A* (w=${result.w})`}

                </p>



                <p>

                  <strong>Vehicle:</strong> {result.vehicle}

                </p>



                <p>

                  <strong>Departure time:</strong> {time} min

                </p>



                {result.found && (

                  <div>

                    <p><strong>Path:</strong></p>

                    <div

                      style={{

                        padding: 12,

                        background: '#f3f4f6',

                        borderRadius: 8,

                        overflowWrap: 'anywhere',

                        lineHeight: 1.8,

                      }}

                    >

                      {result.path.join(' → ')}

                    </div>

                  </div>

                )}

              </div>

            )}



            {result?.steps?.length > 0 && (

              <div style={{ marginTop: 24 }}>

                <h4>Search trace</h4>

                <p className="hint">

                  Các nút được thuật toán mở rộng theo thứ tự.

                </p>



                <div style={{ overflowX: 'auto' }}>

                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>

                    <thead>

                      <tr>

                        <th style={{ textAlign: 'left', padding: 8 }}>Step</th>

                        <th style={{ textAlign: 'left', padding: 8 }}>Node</th>

                        <th style={{ textAlign: 'right', padding: 8 }}>g</th>

                        <th style={{ textAlign: 'right', padding: 8 }}>h</th>

                        <th style={{ textAlign: 'right', padding: 8 }}>f</th>

                      </tr>

                    </thead>



                    <tbody>

                      {result.steps.map(step => (

                        <tr key={step.step}>

                          <td style={{ padding: 8 }}>{step.step}</td>

                          <td style={{ padding: 8 }}>{step.node}</td>

                          <td style={{ textAlign: 'right', padding: 8 }}>

                            {step.g}

                          </td>

                          <td style={{ textAlign: 'right', padding: 8 }}>

                            {step.h}

                          </td>

                          <td style={{ textAlign: 'right', padding: 8 }}>

                            {step.f}

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              </div>

            )}



            <p className="hint" style={{ marginTop: 16 }}>

              Flood zones are simulated around selected locations.

              Water depth affects road costs and route selection.

            </p>

          </div>

        </section>

      </section>



      <footer>

        <span>FLOODPATH · ROUTE PLANNING PROTOTYPE</span>

        <span>Hanoi, Vietnam</span>

      </footer>

    </main>

  )

}



export default App
