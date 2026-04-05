import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import type { Highlight } from '../services/types'

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)['_getIconUrl']
L.Icon.Default.mergeOptions({
  iconUrl: markerIcon,
  iconRetinaUrl: markerIcon2x,
  shadowUrl: markerShadow,
})

interface Props {
  highlights: Highlight[]
  height?: number
}

export default function MapView({ highlights, height = 280 }: Props) {
  if (highlights.length === 0) return null

  const avgLat = highlights.reduce((s, h) => s + h.lat, 0) / highlights.length
  const avgLng = highlights.reduce((s, h) => s + h.lng, 0) / highlights.length

  return (
    <div style={{ height }}>
      <MapContainer
        center={[avgLat, avgLng]}
        zoom={6}
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {highlights.map((h) => (
          <Marker key={h.name} position={[h.lat, h.lng]}>
            <Popup maxWidth={200}>
              <strong className="block mb-1 text-sm">{h.name}</strong>
              <span className="text-xs text-gray-600 leading-relaxed">{h.description}</span>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
