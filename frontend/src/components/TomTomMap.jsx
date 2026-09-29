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

        // Add stylish and distinct location markers
        markers.forEach((m, idx) => {
          if (m.lng && m.lat) {
            const labelLower = (m.label || '').toLowerCase();
            const popupLower = (m.popup || '').toLowerCase();

            const isHub = labelLower.includes('hub') || popupLower.includes('central hub') || m.type === 'HUB';
            const isReturn = labelLower.includes('return') || popupLower.includes('return') || m.type === 'RETURN';
            const isPickup = (labelLower.includes('pickup') || labelLower.includes('pick') || popupLower.includes('pickup') || m.type === 'PICKUP') && !isReturn;
            const isDriver = labelLower.includes('driver') || popupLower.includes('courier') || m.type === 'DRIVER';
            const isCustomer = !isHub && !isReturn && !isPickup && !isDriver;

            let pinBg = 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)';
            let pinBorder = '#1E40AF';
            let pinGlyph = '🏠';
            let tagText = 'DROP';
            let tagBg = '#DBEAFE';
            let tagColor = '#1E40AF';
            let shadowColor = 'rgba(37, 99, 235, 0.45)';

            if (isHub) {
              pinBg = 'linear-gradient(135deg, #0B444C 0%, #062327 100%)';
              pinBorder = '#04171A';
              pinGlyph = '🏢';
              tagText = 'HUB';
              tagBg = '#CCFBF1';
              tagColor = '#0F766E';
              shadowColor = 'rgba(11, 68, 76, 0.5)';
            } else if (isReturn) {
              pinBg = 'linear-gradient(135deg, #8B5CF6 0%, #6D28D9 100%)';
              pinBorder = '#5B21B6';
              pinGlyph = '🔄';
              tagText = 'RETURN';
              tagBg = '#EDE9FE';
              tagColor = '#6D28D9';
              shadowColor = 'rgba(139, 92, 246, 0.45)';
            } else if (isPickup) {
              pinBg = 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)';
              pinBorder = '#B45309';
              pinGlyph = '📚';
              tagText = 'PICKUP';
              tagBg = '#FEF3C7';
              tagColor = '#92400E';
              shadowColor = 'rgba(245, 158, 11, 0.45)';
            } else if (isDriver) {
              pinBg = 'linear-gradient(135deg, #10B981 0%, #059669 100%)';
              pinBorder = '#047857';
              pinGlyph = '🛵';
              tagText = 'LIVE';
              tagBg = '#D1FAE5';
              tagColor = '#065F46';
              shadowColor = 'rgba(16, 185, 129, 0.5)';
            }

            const markerEl = document.createElement('div');
            markerEl.className = 'tt-custom-pin-marker group cursor-pointer';
            markerEl.style.cssText = 'position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;user-select:none;transform:translateY(-100%);filter:drop-shadow(0 4px 10px ' + shadowColor + ');transition:all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);';

            markerEl.innerHTML = `
              <div style="background:${tagBg};color:${tagColor};font-size:9px;font-weight:900;letter-spacing:0.5px;padding:2px 6px;border-radius:6px;border:1px solid ${pinBorder}33;box-shadow:0 2px 5px rgba(0,0,0,0.12);margin-bottom:2px;white-space:nowrap;text-transform:uppercase;">
                ${tagText}
              </div>
              <div style="position:relative;width:38px;height:38px;border-radius:50%;background:${pinBg};display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:0 4px 12px ${shadowColor};">
                <span style="font-size:16px;line-height:1;transform:scale(1);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.25));">${pinGlyph}</span>
              </div>
              <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #ffffff;margin-top:-2px;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.15));"></div>
            `;

            markerEl.onmouseenter = () => {
              markerEl.style.transform = 'translateY(-110%) scale(1.15)';
            };
            markerEl.onmouseleave = () => {
              markerEl.style.transform = 'translateY(-100%) scale(1)';
            };

            const marker = new window.tt.Marker({ element: markerEl, anchor: 'bottom' })
              .setLngLat([m.lng, m.lat]);

            if (m.popup || m.label) {
              const popupContent = m.popup || `<div style="font-weight:bold;color:#0B393E;font-size:13px;">${m.label}</div>`;
              const popup = new window.tt.Popup({ offset: 35, closeButton: false })
                .setHTML(`
                  <div style="padding:10px 14px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#1e293b;line-height:1.45;max-width:260px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.15);">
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
    <div className={`bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${className}`}>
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
            Live GPS &bull; {center[1].toFixed(3)}&deg;N, {center[0].toFixed(3)}&deg;E
          </span>
          <span className="bg-[#F39800] text-slate-950 font-black text-[9px] px-2 py-0.5 rounded uppercase tracking-wider shadow-xs">
            TomTom Fleet Map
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
          <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5 bg-white/95 backdrop-blur-xs p-1 rounded-2xl shadow-lg border border-slate-200">
            <button
              onClick={handleZoomIn}
              className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-700 transition cursor-pointer"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={handleZoomOut}
              className="p-1.5 hover:bg-slate-100 rounded-xl text-slate-700 transition cursor-pointer"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={handleResetCenter}
              className="p-1.5 hover:bg-slate-100 rounded-xl text-[#0B444C] transition cursor-pointer"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Rich Map Legend & Status Bar */}
        <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-md px-3.5 py-2 rounded-2xl shadow-xl border border-slate-200/90 flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-extrabold text-slate-900 text-[11px]">Live GPS</span>
          </div>

          <div className="flex items-center gap-2.5 text-[11px] font-bold text-slate-700">
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#0B444C] text-white flex items-center justify-center text-[10px] shadow-2xs">🏢</span>
              Hub
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#F59E0B] text-white flex items-center justify-center text-[10px] shadow-2xs">📚</span>
              Pickup
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-[10px] shadow-2xs">🏠</span>
              Delivery
            </span>
            <span className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-[#7C3AED] text-white flex items-center justify-center text-[10px] shadow-2xs">🔄</span>
              Return
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
