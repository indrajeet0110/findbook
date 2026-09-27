import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, ZoomIn, ZoomOut, RotateCcw, AlertCircle, Compass } from 'lucide-react';

const TOMTOM_API_KEY =
  import.meta.env.VITE_TOMTOM_API_KEY ||
  '';

/**
 * Reusable TomTom Map Display Component
 * Renders an interactive TomTom map with fallback to TomTom Static Image API.
 *
 * @param {Object} props
 * @param {number[]} [props.center=[72.5714, 23.0225]] - [longitude, latitude] (Default: Ahmedabad center)
 * @param {number} [props.zoom=13] - Initial zoom level
 * @param {Array<{ lng: number, lat: number, label?: string, color?: string, popup?: string }>} [props.markers=[]]
 * @param {string} [props.height='340px'] - Container height
 * @param {string} [props.className='']
 * @param {boolean} [props.showControls=true]
 * @param {string} [props.title='Live Delivery Map']
 */
export default function TomTomMap({
  center = [72.5714, 23.0225], // Default: Middle point of Ahmedabad [lng, lat]
  zoom = 13,
  markers = [],
  height = '340px',
  className = '',
  showControls = true,
  title = 'Live Logistics Route'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [currentZoom, setCurrentZoom] = useState(zoom);

  // Fallback static map image URL using TomTom Map Display Static Image API
  const staticMapUrl = `https://api.tomtom.com/map/1/staticimage?key=${TOMTOM_API_KEY}&zoom=${zoom}&center=${center[0]},${center[1]}&width=900&height=480&layer=basic&style=main&format=png`;

  useEffect(() => {
    let isMounted = true;

    // Load TomTom Web SDK CSS
    const cssId = 'tomtom-sdk-css';
    if (!document.getElementById(cssId)) {
      const link = document.createElement('link');
      link.id = cssId;
      link.rel = 'stylesheet';
      link.type = 'text/css';
      link.href = 'https://api.tomtom.com/maps-sdk-for-web/cdn/6.x/6.25.0/maps/maps.css';
      document.head.appendChild(link);
    }

    // Function to initialize the map once the SDK is available
    const initMap = () => {
      if (!isMounted || !mapContainerRef.current) return;
      if (!window.tt || !window.tt.map) {
        setLoadError('TomTom SDK library not available.');
        return;
      }

      try {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.remove();
          mapInstanceRef.current = null;
        }

        const map = window.tt.map({
          key: TOMTOM_API_KEY,
          container: mapContainerRef.current,
          center: center,
          zoom: zoom,
          dragPan: true
        });

        // Add standard navigation controls if requested
        if (typeof window.tt.NavigationControl === 'function') {
          try {
            map.addControl(new window.tt.NavigationControl(), 'bottom-right');
          } catch (ctrlErr) {
            console.warn('TomTom NavigationControl skipped:', ctrlErr);
          }
        }

        // Add markers
        markers.forEach((m, idx) => {
          if (m.lng && m.lat) {
            const isHub = (m.label || '').includes('Hub') || (m.popup || '').includes('Central Hub');
            const isPickup = (m.label || '').includes('Pickup') || (m.label || '').includes('Pick') || (m.popup || '').includes('PICKUP');
            const pinColor = m.color || (isHub ? '#0B444C' : isPickup ? '#F39800' : '#2563EB');
            const pinIcon = isHub ? '🏢' : isPickup ? '📦' : '📍';

            const markerEl = document.createElement('div');
            markerEl.className = 'tt-custom-marker flex flex-col items-center justify-center cursor-pointer transform -translate-y-1/2 hover:scale-110 transition-transform';
            markerEl.style.cursor = 'pointer';
            markerEl.innerHTML = `
              <div style="background:${pinColor};color:#fff;font-weight:900;font-size:13px;width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:0 6px 14px rgba(0,0,0,0.35);">
                ${pinIcon}
              </div>
              <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid ${pinColor};margin-top:-1px;"></div>
            `;

            const marker = new window.tt.Marker({ element: markerEl, anchor: 'bottom' })
              .setLngLat([m.lng, m.lat]);

            if (m.popup || m.label) {
              const popupContent = m.popup || `<div style="font-weight:bold;color:#0B393E;">${m.label}</div>`;
              const popup = new window.tt.Popup({ offset: 35, closeButton: false })
                .setHTML(`
                  <div style="padding:8px 12px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#1e293b;line-height:1.4;max-width:240px;border-radius:10px;">
                    ${popupContent}
                  </div>
                `);
              marker.setPopup(popup);
            }

            marker.addTo(map);
          }
        });

        map.on('load', () => {
          if (isMounted) setIsLoaded(true);
        });

        map.on('zoomend', () => {
          if (isMounted) setCurrentZoom(Math.round(map.getZoom()));
        });

        mapInstanceRef.current = map;
      } catch (err) {
        console.warn('TomTom interactive map initialization notice:', err);
        if (isMounted) setLoadError(err.message || 'Error initializing interactive map.');
      }
    };

    // Load TomTom Web SDK JS if not already loaded
    if (window.tt && window.tt.map) {
      initMap();
    } else {
      const scriptId = 'tomtom-sdk-js';
      let script = document.getElementById(scriptId);

      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.src = 'https://api.tomtom.com/maps-sdk-for-web/cdn/6.x/6.25.0/maps/maps-web.min.js';
        script.async = true;
        script.onload = () => {
          initMap();
        };
        script.onerror = () => {
          if (isMounted) setLoadError('Could not load TomTom Web SDK from CDN.');
        };
        document.body.appendChild(script);
      } else {
        const checkInterval = setInterval(() => {
          if (window.tt && window.tt.map) {
            clearInterval(checkInterval);
            initMap();
          }
        }, 100);
        setTimeout(() => clearInterval(checkInterval), 5000);
      }
    }

    return () => {
      isMounted = false;
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {}
        mapInstanceRef.current = null;
      }
    };
  }, [center[0], center[1], zoom]);

  const handleZoomIn = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.zoomOut();
    }
  };

  const handleResetCenter = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.flyTo({ center: center, zoom: zoom });
    }
  };

  return (
    <div className={`bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${className}`}>
      {/* Header Bar */}
      <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></div>
          <span className="font-extrabold tracking-wide uppercase text-[11px] flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#F39800]" />
            {title}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-[10px] text-slate-400 font-mono hidden sm:inline">
            TomTom Display API &bull; {center[1].toFixed(3)}&deg;N, {center[0].toFixed(3)}&deg;E
          </span>
          <span className="bg-[#F39800] text-slate-950 font-black text-[9px] px-2 py-0.5 rounded uppercase tracking-wider">
            TomTom
          </span>
        </div>
      </div>

      {/* Map Display Viewport */}
      <div className="relative w-full overflow-hidden bg-slate-100" style={{ height }}>
        {/* Interactive Map Container */}
        <div ref={mapContainerRef} className="w-full h-full" style={{ minHeight: height }} />

        {/* Fallback Static Map in case of script blocking */}
        {loadError && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50">
            <img
              src={staticMapUrl}
              alt="TomTom Map Display"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.target.style.display = 'none';
              }}
            />
            <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 backdrop-blur-xs text-white p-2.5 rounded-xl text-[11px] flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#F39800]" />
                Displaying TomTom Map Preview
              </span>
              <span className="text-[10px] text-slate-300">Lat: {center[1]}, Lng: {center[0]}</span>
            </div>
          </div>
        )}

        {/* Floating Controls */}
        {showControls && (
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5 bg-white/95 backdrop-blur-xs p-1 rounded-xl shadow-md border border-slate-200">
            <button
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-700 transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetCenter}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-[#0B444C] transition cursor-pointer"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Map Legend / Status Tag */}
        <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl shadow-md border border-slate-200 flex items-center gap-2 text-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span className="font-bold text-slate-800 text-[11px]">Map Display Active</span>
          <span className="text-[10px] text-slate-400 font-mono">Zoom {currentZoom}x</span>
        </div>
      </div>
    </div>
  );
}
