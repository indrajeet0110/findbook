import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Navigation, ZoomIn, ZoomOut, RotateCcw, AlertCircle, Compass, Route, Sparkles } from 'lucide-react';
import { TOMTOM_API_KEY, calculateWaypointRoute } from '../utils/tomtom';

/**
 * Reusable TomTom Map Display Component with 3-in-1 capabilities:
 * - Interactive Vector Maps SDK Display
 * - Turn-by-Turn Waypoint Road Route Polyline Drawing
 * - High-Contrast Visual Needles & Markers
 *
 * @param {Object} props
 * @param {number[]} [props.center=[72.5714, 23.0225]] - [longitude, latitude]
 * @param {number} [props.zoom=13] - Initial zoom level
 * @param {Array<{ lng: number, lat: number, label?: string, color?: string, popup?: string, type?: string }>} [props.markers=[]]
 * @param {boolean} [props.drawRoute=true] - Whether to compute & draw optimized road line between markers
 * @param {string} [props.height='340px'] - Container height
 * @param {string} [props.className='']
 * @param {boolean} [props.showControls=true]
 * @param {string} [props.title='Live Delivery Map']
 */
export default function TomTomMap({
  center = [72.5714, 23.0225],
  zoom = 13,
  markers = [],
  drawRoute = true,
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
  const [routeStats, setRouteStats] = useState(null);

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
    const initMap = async () => {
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

        const validMarkers = markers.filter(m => m && m.lng && m.lat);

        // Add stylish and distinct location markers
        validMarkers.forEach((m) => {
          const labelLower = (m.label || '').toLowerCase();
          const popupLower = (m.popup || '').toLowerCase();

          const isHub = labelLower.includes('hub') || popupLower.includes('central hub') || m.type === 'HUB';
          const isReturn = labelLower.includes('return') || popupLower.includes('return') || m.type === 'RETURN';
          const isPickup = (labelLower.includes('pickup') || labelLower.includes('pick') || popupLower.includes('pickup') || m.type === 'PICKUP') && !isReturn;
          const isDriver = labelLower.includes('driver') || popupLower.includes('courier') || m.type === 'DRIVER';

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

          let pinColor = '#2563EB';
          if (isHub) pinColor = '#0B444C';
          else if (isReturn) pinColor = '#7C3AED';
          else if (isPickup) pinColor = '#D97706';
          else if (isDriver) pinColor = '#059669';

          const markerEl = document.createElement('div');
          markerEl.className = 'tt-custom-pin-marker';
          markerEl.style.cssText = 'position:relative;display:inline-flex;flex-direction:column;align-items:center;cursor:pointer;user-select:none;transform-origin:bottom center;pointer-events:auto;';

          const pinInner = document.createElement('div');
          pinInner.style.cssText = 'display:flex;flex-direction:column;align-items:center;transform-origin:bottom center;transition:transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);';

          pinInner.innerHTML = `
            <div style="background:${tagBg};color:${tagColor};font-size:9px;font-weight:900;letter-spacing:0.5px;padding:2px 6px;border-radius:6px;border:1px solid ${pinBorder}33;box-shadow:0 2px 5px rgba(0,0,0,0.12);margin-bottom:3px;white-space:nowrap;text-transform:uppercase;">
              ${tagText}
            </div>
            <svg width="34" height="46" viewBox="0 0 34 46" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 4px 10px ${shadowColor});">
              <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="${pinColor}" stroke="#ffffff" stroke-width="2.5"/>
              <circle cx="17" cy="17" r="11" fill="#ffffff"/>
              <text x="17" y="21.5" font-size="14" text-anchor="middle" dominant-baseline="central">${pinGlyph}</text>
            </svg>
          `;

          // Scale smoothly from bottom center vertex so needle point never drifts on hover or zoom
          markerEl.onmouseenter = () => {
            pinInner.style.transform = 'scale(1.12)';
          };
          markerEl.onmouseleave = () => {
            pinInner.style.transform = 'scale(1)';
          };

          markerEl.appendChild(pinInner);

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
        });

        // Compute & Draw Road Route Polyline using TomTom Waypoint Routing API
        map.on('load', async () => {
          if (!isMounted) return;
          setIsLoaded(true);

          if (drawRoute && validMarkers.length >= 2) {
            try {
              const routePoints = validMarkers.map(m => [m.lng, m.lat]);
              const routeResult = await calculateWaypointRoute(routePoints, {
                computeBestOrder: validMarkers.length > 2,
                travelMode: 'car',
                traffic: true
              });

              if (routeResult.success && routeResult.coordinates.length > 0) {
                setRouteStats({
                  distanceKm: routeResult.distanceKm,
                  durationMin: routeResult.durationMin
                });

                const sourceId = 'tomtom-route-source';
                const layerId = 'tomtom-route-layer';
                const casingId = 'tomtom-route-casing';

                if (map.getSource(sourceId)) {
                  map.removeLayer(layerId);
                  map.removeLayer(casingId);
                  map.removeSource(sourceId);
                }

                let lineCoords = [...routeResult.coordinates];
                if (validMarkers.length >= 2 && lineCoords.length >= 2) {
                  lineCoords[0] = [validMarkers[0].lng, validMarkers[0].lat];
                  lineCoords[lineCoords.length - 1] = [validMarkers[validMarkers.length - 1].lng, validMarkers[validMarkers.length - 1].lat];
                }

                map.addSource(sourceId, {
                  type: 'geojson',
                  data: {
                    type: 'Feature',
                    properties: {},
                    geometry: {
                      type: 'LineString',
                      coordinates: lineCoords
                    }
                  }
                });

                // Casing glow line
                map.addLayer({
                  id: casingId,
                  type: 'line',
                  source: sourceId,
                  layout: {
                    'line-join': 'round',
                    'line-cap': 'round'
                  },
                  paint: {
                    'line-color': '#042F2E',
                    'line-width': 7,
                    'line-opacity': 0.6
                  }
                });

                // Glowing route path line
                map.addLayer({
                  id: layerId,
                  type: 'line',
                  source: sourceId,
                  layout: {
                    'line-join': 'round',
                    'line-cap': 'round'
                  },
                  paint: {
                    'line-color': '#0D9488',
                    'line-width': 4,
                    'line-opacity': 0.95
                  }
                });

                // Fit map bounds to show entire route comfortably
                const lons = routeResult.coordinates.map(c => c[0]);
                const lats = routeResult.coordinates.map(c => c[1]);
                const minLon = Math.min(...lons);
                const maxLon = Math.max(...lons);
                const minLat = Math.min(...lats);
                const maxLat = Math.max(...lats);

                map.fitBounds(
                  [[minLon, minLat], [maxLon, maxLat]],
                  { padding: 50, maxZoom: 15, duration: 1000 }
                );
              }
            } catch (rErr) {
              console.warn('Could not draw route polyline on map:', rErr);
            }
          }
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
  }, [center[0], center[1], zoom, JSON.stringify(markers), drawRoute]);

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

        <div className="flex items-center gap-2">
          {routeStats && (
            <span className="bg-teal-500/20 text-teal-300 font-bold px-2 py-0.5 rounded-md text-[10px] flex items-center gap-1">
              <Route className="w-3 h-3 text-teal-400" />
              {routeStats.distanceKm} km · ~{routeStats.durationMin} mins
            </span>
          )}
          <span className="text-[10px] text-slate-400 font-bold bg-slate-800 px-2 py-0.5 rounded-md">
            Zoom {currentZoom}x
          </span>
        </div>
      </div>

      {/* Map Container Area */}
      <div className="relative w-full" style={{ height }}>
        {loadError ? (
          <div className="w-full h-full relative overflow-hidden bg-slate-900">
            <img
              src={staticMapUrl}
              alt="TomTom Static Delivery Map"
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-900/40 to-transparent flex flex-col justify-end p-4">
              <div className="flex items-center gap-2 text-amber-400 text-xs font-bold mb-1">
                <AlertCircle className="w-4 h-4" />
                <span>TomTom Static Map Display Active</span>
              </div>
              <p className="text-[11px] text-slate-300 max-w-sm">
                Fallback preview rendered via TomTom Static Image API with active coordinates.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div ref={mapContainerRef} className="w-full h-full" />

            {/* Floating Quick Route Badge (if computed) */}
            {routeStats && (
              <div className="absolute top-3 left-3 z-10 bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl border border-teal-500/30 shadow-lg text-[11px] font-bold flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse"></span>
                <span className="text-teal-300 font-extrabold">{routeStats.distanceKm} km</span>
                <span className="text-slate-400">·</span>
                <span className="text-amber-300 font-extrabold">~{routeStats.durationMin} mins</span>
                <span className="bg-teal-900/60 text-teal-200 text-[9px] px-1.5 py-0.5 rounded font-black tracking-wider uppercase ml-1">
                  Optimized
                </span>
              </div>
            )}

            {/* Custom Control Buttons */}
            {showControls && isLoaded && (
              <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
                <button
                  type="button"
                  onClick={handleZoomIn}
                  className="w-8 h-8 bg-white/95 backdrop-blur-sm text-slate-800 hover:text-[#0B444C] hover:bg-white rounded-xl shadow-md border border-slate-200 flex items-center justify-center transition cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleZoomOut}
                  className="w-8 h-8 bg-white/95 backdrop-blur-sm text-slate-800 hover:text-[#0B444C] hover:bg-white rounded-xl shadow-md border border-slate-200 flex items-center justify-center transition cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetCenter}
                  className="w-8 h-8 bg-white/95 backdrop-blur-sm text-slate-800 hover:text-[#0B444C] hover:bg-white rounded-xl shadow-md border border-slate-200 flex items-center justify-center transition cursor-pointer"
                  title="Recenter Map"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Interactive Legend Footer */}
      <div className="bg-slate-50 border-t border-slate-200 px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-[11px] font-semibold text-slate-600">
        <div className="flex items-center gap-4 flex-wrap">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Map Legend:</span>
          
          {/* Central Hub */}
          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-center shrink-0">
              <span className="text-[7.5px] font-black uppercase px-1 py-0.2 rounded border bg-[#CCFBF1] text-[#0F766E] border-[#04171A]/30 leading-none">
                HUB
              </span>
              <svg width="15" height="20" viewBox="0 0 34 46" fill="none" className="shrink-0 -mt-0.5">
                <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="#0B444C" stroke="#ffffff" strokeWidth="2.5"/>
                <circle cx="17" cy="17" r="11" fill="#ffffff"/>
                <text x="17" y="21.5" fontSize="14" textAnchor="middle" dominantBaseline="central">🏢</text>
              </svg>
            </div>
            <span className="font-bold text-slate-800 text-xs">Central Hub</span>
          </div>

          {/* Resell Pickup */}
          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-center shrink-0">
              <span className="text-[7.5px] font-black uppercase px-1 py-0.2 rounded border bg-[#FEF3C7] text-[#92400E] border-[#B45309]/30 leading-none">
                PICKUP
              </span>
              <svg width="15" height="20" viewBox="0 0 34 46" fill="none" className="shrink-0 -mt-0.5">
                <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="#D97706" stroke="#ffffff" strokeWidth="2.5"/>
                <circle cx="17" cy="17" r="11" fill="#ffffff"/>
                <text x="17" y="21.5" fontSize="14" textAnchor="middle" dominantBaseline="central">📚</text>
              </svg>
            </div>
            <span className="font-bold text-slate-800 text-xs">Resell Pickup</span>
          </div>

          {/* Return Pickup */}
          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-center shrink-0">
              <span className="text-[7.5px] font-black uppercase px-1 py-0.2 rounded border bg-[#EDE9FE] text-[#6D28D9] border-[#5B21B6]/30 leading-none">
                RETURN
              </span>
              <svg width="15" height="20" viewBox="0 0 34 46" fill="none" className="shrink-0 -mt-0.5">
                <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="#7C3AED" stroke="#ffffff" strokeWidth="2.5"/>
                <circle cx="17" cy="17" r="11" fill="#ffffff"/>
                <text x="17" y="21.5" fontSize="14" textAnchor="middle" dominantBaseline="central">🔄</text>
              </svg>
            </div>
            <span className="font-bold text-slate-800 text-xs">Return Pickup</span>
          </div>

          {/* Customer Delivery */}
          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-center shrink-0">
              <span className="text-[7.5px] font-black uppercase px-1 py-0.2 rounded border bg-[#DBEAFE] text-[#1E40AF] border-[#1E40AF]/30 leading-none">
                DROP
              </span>
              <svg width="15" height="20" viewBox="0 0 34 46" fill="none" className="shrink-0 -mt-0.5">
                <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="#2563EB" stroke="#ffffff" strokeWidth="2.5"/>
                <circle cx="17" cy="17" r="11" fill="#ffffff"/>
                <text x="17" y="21.5" fontSize="14" textAnchor="middle" dominantBaseline="central">🏠</text>
              </svg>
            </div>
            <span className="font-bold text-slate-800 text-xs">Customer Delivery</span>
          </div>

          {/* Live Driver */}
          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-center shrink-0">
              <span className="text-[7.5px] font-black uppercase px-1 py-0.2 rounded border bg-[#D1FAE5] text-[#065F46] border-[#047857]/30 leading-none">
                LIVE
              </span>
              <svg width="15" height="20" viewBox="0 0 34 46" fill="none" className="shrink-0 -mt-0.5">
                <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="#059669" stroke="#ffffff" strokeWidth="2.5"/>
                <circle cx="17" cy="17" r="11" fill="#ffffff"/>
                <text x="17" y="21.5" fontSize="14" textAnchor="middle" dominantBaseline="central">🛵</text>
              </svg>
            </div>
            <span className="font-bold text-slate-800 text-xs">Live Driver</span>
          </div>
        </div>

        <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3 h-3 text-[#F39800]" />
          <span>TomTom Routing &amp; Geocoding Powered</span>
        </div>
      </div>
    </div>
  );
}
