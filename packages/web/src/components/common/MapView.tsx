// src/components/common/MapView.tsx
import { useEffect, useRef } from 'react'
import type { Map, Marker } from 'leaflet'

interface MapPin {
  id:    string
  lat:   number
  lng:   number
  label: string
  isOpen?: boolean
}

interface Props {
  pins:      MapPin[]
  height?:   string
  center?:   [number, number]
  zoom?:     number
  onPinClick?: (id: string) => void
  clickable?: boolean          // لاختيار الموقع (نموذج الإضافة)
  onMapClick?: (lat: number, lng: number) => void
  selectedPin?: string
}

export default function MapView({
  pins,
  height = '400px',
  center = [15.5519, 32.5324],
  zoom = 12,
  onPinClick,
  clickable,
  onMapClick,
  selectedPin,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef       = useRef<Map | null>(null)
  const markersRef   = useRef<Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    // تحميل Leaflet ديناميكياً
    import('leaflet').then((L) => {
      const map = L.map(containerRef.current!, { center, zoom, zoomControl: false })

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap',
        maxZoom: 19,
      }).addTo(map)

      // زر التكبير على اليمين (RTL)
      L.control.zoom({ position: 'topright' }).addTo(map)

      // النقر على الخريطة
      if (clickable && onMapClick) {
        map.on('click', (e) => onMapClick(e.latlng.lat, e.latlng.lng))
        map.getContainer().style.cursor = 'crosshair'
      }

      mapRef.current = map

      // إضافة الدبابيس
      addMarkers(L, map, pins, onPinClick)
    })

    return () => {
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  // تحديث الدبابيس عند تغير الـ pins
  useEffect(() => {
    if (!mapRef.current) return
    import('leaflet').then((L) => {
      // مسح القديمة
      mapRef.current!.eachLayer((layer) => {
        if ((layer as Marker).getLatLng) mapRef.current!.removeLayer(layer)
      })
      addMarkers(L, mapRef.current!, pins, onPinClick)
    })
  }, [pins, selectedPin])

  return (
    <div ref={containerRef} style={{ height }} className="rounded-2xl z-0 border border-teal-100" />
  )
}

function addMarkers(L: typeof import('leaflet'), map: Map, pins: MapPin[], onPinClick?: (id: string) => void) {
  pins.forEach((pin) => {
    if (!pin.lat || !pin.lng) return

    const icon = L.divIcon({
      html: `<div style="
        background:${pin.isOpen ? '#0B7B6B' : '#9CA3AF'};
        color:white;font-size:18px;
        width:36px;height:36px;border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        display:flex;align-items:center;justify-content:center;
        border:2px solid white;
        box-shadow:0 2px 8px rgba(0,0,0,0.2)
      "><span style="transform:rotate(45deg)">🏥</span></div>`,
      className: '',
      iconSize:  [36, 36],
      iconAnchor:[18, 36],
    })

    const marker = L.marker([pin.lat, pin.lng], { icon })
      .bindPopup(`<div style="font-family:'Cairo',sans-serif;direction:rtl;text-align:right">
        <strong>${pin.label}</strong>
        <br/><small style="color:${pin.isOpen ? '#0B7B6B' : '#9CA3AF'}">
          ${pin.isOpen ? '🟢 مفتوح الآن' : '🔴 مغلق'}
        </small>
      </div>`)
      .addTo(map)

    if (onPinClick) marker.on('click', () => onPinClick(pin.id))
  })
}
