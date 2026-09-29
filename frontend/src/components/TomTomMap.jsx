import React, { useEffect, useRef, useState } from 'react';
import { 
  MapPin, Navigation, ZoomIn, ZoomOut, RotateCcw, AlertCircle, 
  Compass, Route, Sparkles, ArrowUp, Volume2, VolumeX, AlertTriangle, 
  X as CloseIcon, Maximize2, Minimize2, Search, LocateFixed, CornerUpRight
} from 'lucide-react';
import { TOMTOM_API_KEY, calculateWaypointRoute } from '../utils/tomtom';

/**
 * Reusable TomTom Map Display Component with 3-in-1 capabilities:
 * - Interactive Vector Maps SDK Display
 * - Turn-by-Turn Waypoint Road Route Polyline Drawing
 * - High-Contrast Visual Needles & Markers
 * - Google Maps Style 3D Turn-by-Turn GPS Navigation Mode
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
  const [isNavModeActive, setIsNavModeActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showOverviewModal, setShowOverviewModal] = useState(false);

  // Fallback static map image URL using TomTom Map Display Static Image API
  const staticMapUrl = `https://api.tomtom.com/map/1/staticimage?key=${TOMTOM_API_KEY}&zoom=${zoom}&center=${center[0]},${center[1]}&width=900&height=480&layer=basic&style=main&format=png`;

  const markersInstanceMapRef = useRef(new Map());
  const initialFitDoneRef = useRef(false);

  // Helper function to build marker DOM elements with subpixel precision
  const createMarkerElement = (m, isDriver, isHub, isReturn, isPickup) => {
    if (isDriver) {
      const vehicleMarkerEl = document.createElement('div');
      vehicleMarkerEl.className = 'tt-custom-vehicle-marker';
      vehicleMarkerEl.style.cssText = 'position:relative;width:44px;height:44px;margin:0;padding:0;box-sizing:border-box;display:block;cursor:pointer;user-select:none;pointer-events:auto;z-index:99;';

      const tagPill = document.createElement('div');
      tagPill.style.cssText = 'position:absolute;bottom:48px;left:50%;transform:translateX(-50%);background:#047857;color:#ffffff;font-size:9px;font-weight:900;letter-spacing:0.5px;padding:2px 6px;border-radius:6px;border:1px solid #10B981;box-shadow:0 2px 6px rgba(0,0,0,0.25);white-space:nowrap;text-transform:uppercase;display:flex;align-items:center;gap:3px;pointer-events:none;z-index:2;';
      tagPill.innerHTML = `
        <span style="display:inline-block;width:5px;height:5px;border-radius:50%;background:#34D399;box-shadow:0 0 6px #34D399;"></span>
        LIVE RIDER
      `;

      const iconCircle = document.createElement('div');
      iconCircle.style.cssText = 'width:44px;height:44px;background:linear-gradient(135deg, #10B981 0%, #065F46 100%);border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px rgba(16, 185, 129, 0.35), 0 6px 16px rgba(4, 120, 87, 0.45);border:2.5px solid #ffffff;';
      iconCircle.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="18.5" cy="17.5" r="3.5"/>
          <circle cx="5.5" cy="17.5" r="3.5"/>
          <circle cx="15" cy="5" r="1"/>
          <path d="M12 17.5V14l-3-3 4-3 2 3h2"/>
        </svg>
      `;

      vehicleMarkerEl.appendChild(tagPill);
      vehicleMarkerEl.appendChild(iconCircle);
      return { el: vehicleMarkerEl, anchor: 'center', popupOffset: 25 };
    }

    let pinColor = '#2563EB';
    let pinBorder = '#1E40AF';
    let tagText = 'DROP';
    let tagBg = '#DBEAFE';
    let tagColor = '#1E40AF';
    let shadowColor = 'rgba(37, 99, 235, 0.45)';
    let iconSvg = `<path d="M12 19V14h3v5m-8 0h10a1 1 0 001-1v-6.5a1 1 0 00-.38-.78l-5-4a1 1 0 00-1.24 0l-5 4A1 1 0 007 11.5V18a1 1 0 001 1z" transform="translate(3.5, 0.5)" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;

    if (isHub) {
      pinColor = '#0B444C';
      pinBorder = '#04171A';
      tagText = 'HUB';
      tagBg = '#CCFBF1';
      tagColor = '#0F766E';
      shadowColor = 'rgba(11, 68, 76, 0.5)';
      iconSvg = `<path d="M10 23V15h4v8m-7 0h10a1 1 0 001-1V11.5a1 1 0 00-.4-.8l-5-3.8a1 1 0 00-1.2 0l-5 3.8a1 1 0 00-.4.8V22a1 1 0 001 1z" stroke="#0B444C" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    } else if (isReturn) {
      pinColor = '#7C3AED';
      pinBorder = '#5B21B6';
      tagText = 'RETURN';
      tagBg = '#EDE9FE';
      tagColor = '#6D28D9';
      shadowColor = 'rgba(139, 92, 246, 0.45)';
      iconSvg = `<path d="M10 14l-3-3m0 0l3-3m-3 3h8a4 4 0 014 4v2" transform="translate(3, 4)" stroke="#7C3AED" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
    } else if (isPickup) {
      pinColor = '#D97706';
      pinBorder = '#B45309';
      tagText = 'PICKUP';
      tagBg = '#FEF3C7';
      tagColor = '#92400E';
      shadowColor = 'rgba(245, 158, 11, 0.45)';
      iconSvg = `<path d="M12 3L3 8l9 5 9-5-9-5zm0 9l-9-5v7l9 5 9-5v-7l-9 5z" transform="translate(5, 5) scale(0.65)" fill="#D97706"/>`;
    }

    const markerEl = document.createElement('div');
    markerEl.className = 'tt-custom-pin-marker';
    markerEl.style.cssText = 'position:relative;width:34px;height:46px;margin:0;padding:0;box-sizing:border-box;display:block;cursor:pointer;user-select:none;pointer-events:auto;';

    const tagPill = document.createElement('div');
    tagPill.style.cssText = `position:absolute;bottom:48px;left:50%;transform:translateX(-50%);background:${tagBg};color:${tagColor};font-size:9px;font-weight:900;letter-spacing:0.5px;padding:2px 6px;border-radius:6px;border:1px solid ${pinBorder}33;box-shadow:0 2px 5px rgba(0,0,0,0.12);white-space:nowrap;text-transform:uppercase;pointer-events:none;z-index:2;`;
    tagPill.innerText = tagText;

    const svgEl = document.createElement('div');
    svgEl.style.cssText = 'width:34px;height:46px;margin:0;padding:0;display:block;';
    svgEl.innerHTML = `
      <svg width="34" height="46" viewBox="0 0 34 46" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;width:34px;height:46px;margin:0;padding:0;filter:drop-shadow(0 4px 8px ${shadowColor});">
        <path d="M17 46C17 46 34 26 34 17C34 7.61116 26.3888 0 17 0C7.61116 0 0 7.61116 0 17C0 26 17 46 17 46Z" fill="${pinColor}" stroke="#ffffff" stroke-width="2.5"/>
        <circle cx="17" cy="17" r="11" fill="#ffffff"/>
        ${iconSvg}
      </svg>
    `;

    markerEl.appendChild(tagPill);
    markerEl.appendChild(svgEl);

    return { el: markerEl, anchor: 'bottom', popupOffset: 35 };
  };

  // 1. Initialize Map Instance (Only Once)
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

        if (typeof window.tt.NavigationControl === 'function') {
          try {
            map.addControl(new window.tt.NavigationControl(), 'bottom-right');
          } catch (ctrlErr) {
            console.warn('TomTom NavigationControl skipped:', ctrlErr);
          }
        }

        map.on('load', () => {
          if (!isMounted) return;
          setIsLoaded(true);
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
        script.onload = () => initMap();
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
      markersInstanceMapRef.current.forEach(item => {
        try { item.marker.remove(); } catch (e) {}
      });
      markersInstanceMapRef.current.clear();
      if (mapInstanceRef.current) {
        try { mapInstanceRef.current.remove(); } catch (e) {}
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // 2. Dynamically Reconcile Markers and Draw Route (Without Map Re-creation)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !isLoaded || !window.tt) return;

    const validMarkers = markers.filter(m => m && Number.isFinite(Number(m.lng)) && Number.isFinite(Number(m.lat)));
    const activeKeys = new Set();

    validMarkers.forEach((m, idx) => {
      const lng = Number(m.lng);
      const lat = Number(m.lat);
      const labelLower = (m.label || '').toLowerCase();
      const popupLower = (m.popup || '').toLowerCase();

      const isHub = labelLower.includes('hub') || popupLower.includes('central hub') || m.type === 'HUB';
      const isReturn = labelLower.includes('return') || popupLower.includes('return') || m.type === 'RETURN';
      const isPickup = (labelLower.includes('pickup') || labelLower.includes('pick') || popupLower.includes('pickup') || m.type === 'PICKUP') && !isReturn;
      const isDriver = labelLower.includes('driver') || labelLower.includes('rider') || popupLower.includes('courier') || m.type === 'DRIVER' || m.type === 'VEHICLE';

      // Stable marker key for reconciliation
      const markerKey = isDriver ? 'driver_marker' : (m.id ? `marker_${m.id}` : `marker_${m.type || 'pin'}_${lng.toFixed(5)}_${lat.toFixed(5)}_${idx}`);
      activeKeys.add(markerKey);

      const existing = markersInstanceMapRef.current.get(markerKey);

      if (existing) {
        // Update marker position only if coordinates changed (e.g. driver moving with GPS)
        const currentLngLat = existing.marker.getLngLat();
        if (Math.abs(currentLngLat.lng - lng) > 0.00001 || Math.abs(currentLngLat.lat - lat) > 0.00001) {
          existing.marker.setLngLat([lng, lat]);
        }
      } else {
        // Create new marker with exact anchoring
        const { el, anchor, popupOffset } = createMarkerElement(m, isDriver, isHub, isReturn, isPickup);
        const marker = new window.tt.Marker({ element: el, anchor })
          .setLngLat([lng, lat]);

        if (m.popup || m.label) {
          const popupContent = m.popup || `<div style="font-weight:bold;color:#0B393E;font-size:13px;">${m.label}</div>`;
          const popup = new window.tt.Popup({ offset: popupOffset, closeButton: false })
            .setHTML(`
              <div style="padding:10px 14px;font-family:system-ui,-apple-system,sans-serif;font-size:12px;color:#1e293b;line-height:1.45;max-width:260px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.15);">
                ${popupContent}
              </div>
            `);
          marker.setPopup(popup);
        }

        marker.addTo(map);
        markersInstanceMapRef.current.set(markerKey, { marker, type: m.type, isDriver });
      }
    });

    // Remove obsolete markers that are no longer in props
    markersInstanceMapRef.current.forEach((val, key) => {
      if (!activeKeys.has(key)) {
        try { val.marker.remove(); } catch (e) {}
        markersInstanceMapRef.current.delete(key);
      }
    });

    // Compute & draw route polyline
    if (drawRoute && validMarkers.length >= 2) {
      const driverMarker = validMarkers.find(m => m.type === 'DRIVER' || m.type === 'VEHICLE');
      const hubMarker = validMarkers.find(m => m.type === 'HUB');
      const destinationMarkers = validMarkers.filter(m => m.type !== 'DRIVER' && m.type !== 'VEHICLE' && m.type !== 'HUB');

      const origin = driverMarker || hubMarker || validMarkers[0];
      const routePoints = destinationMarkers.length > 0
        ? [
            [Number(origin.lng), Number(origin.lat)],
            ...destinationMarkers.map(m => [Number(m.lng), Number(m.lat)])
          ]
        : validMarkers.map(m => [Number(m.lng), Number(m.lat)]);

      if (routePoints.length >= 2) {
        calculateWaypointRoute(routePoints, {
          computeBestOrder: destinationMarkers.length > 1,
          travelMode: 'motorcycle',
          traffic: true
        }).then((routeResult) => {
          if (!routeResult.success || !routeResult.coordinates || routeResult.coordinates.length === 0) return;

          setRouteStats({
            distanceKm: routeResult.distanceKm,
            durationMin: routeResult.durationMin
          });

          const sourceId = 'tomtom-route-source';
          const layerId = 'tomtom-route-layer';
          const casingId = 'tomtom-route-casing';

          let lineCoords = [...routeResult.coordinates];
          if (routePoints.length >= 2 && lineCoords.length >= 2) {
            lineCoords[0] = [Number(routePoints[0][0]), Number(routePoints[0][1])];
            lineCoords[lineCoords.length - 1] = [Number(routePoints[routePoints.length - 1][0]), Number(routePoints[routePoints.length - 1][1])];
          }

          const geoJsonData = {
            type: 'Feature',
            properties: {},
            geometry: {
              type: 'LineString',
              coordinates: lineCoords
            }
          };

          if (map.getSource(sourceId)) {
            map.getSource(sourceId).setData(geoJsonData);
          } else {
            map.addSource(sourceId, {
              type: 'geojson',
              data: geoJsonData
            });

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
          }

          // Fit bounds once initially
          if (!initialFitDoneRef.current && routeResult.coordinates.length > 0) {
            initialFitDoneRef.current = true;
            const lons = routeResult.coordinates.map(c => c[0]);
            const lats = routeResult.coordinates.map(c => c[1]);
            const minLon = Math.min(...lons);
            const maxLon = Math.max(...lons);
            const minLat = Math.min(...lats);
            const maxLat = Math.max(...lats);

            map.fitBounds(
              [[minLon, minLat], [maxLon, maxLat]],
              { padding: 50, maxZoom: 15, duration: 800 }
            );
          }
        }).catch(rErr => {
          console.warn('Could not draw route polyline on map:', rErr);
        });
      }
    }
  }, [isLoaded, JSON.stringify(markers), drawRoute]);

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
      const driverMarker = markers.find(m => m.type === 'DRIVER' || m.type === 'VEHICLE');
      const targetCenter = driverMarker ? [Number(driverMarker.lng), Number(driverMarker.lat)] : center;
      mapInstanceRef.current.flyTo({ 
        center: targetCenter, 
        zoom: isNavModeActive ? 17.5 : zoom,
        pitch: isNavModeActive ? 58 : 0,
        bearing: isNavModeActive ? 28 : 0
      });
    }
  };

  const handleToggleNavMode = (enable) => {
    setIsNavModeActive(enable);
    if (mapInstanceRef.current) {
      const driverMarker = markers.find(m => m.type === 'DRIVER' || m.type === 'VEHICLE');
      const target = driverMarker ? [Number(driverMarker.lng), Number(driverMarker.lat)] : center;
      
      setTimeout(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.resize();
          mapInstanceRef.current.easeTo({
            center: target,
            zoom: enable ? 17.5 : 13,
            pitch: enable ? 58 : 0,
            bearing: enable ? 28 : 0,
            duration: 1000
          });
        }
      }, 150);
    }
  };

  // Find next upcoming stop for Turn Guidance display
  const validStops = markers.filter(m => m.type !== 'DRIVER' && m.type !== 'VEHICLE' && m.type !== 'HUB');
  const nextStop = validStops[0] || { label: 'Doorstep Destination', popup: 'Ahmedabad' };
  const nextStopTitle = nextStop.label?.replace(/^[^\w]+/, '') || 'Delivery Destination Point';
  
  // Estimate ETA Time String
  const etaMins = routeStats?.durationMin || 12;
  const etaDate = new Date(Date.now() + etaMins * 60000);
  const etaTimeString = etaDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  return (
    <>
      <div className={`bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden flex flex-col ${className} ${isNavModeActive ? 'fixed inset-0 z-[999] rounded-none border-none h-screen w-screen' : ''}`}>
        
        {/* ================= TOP HEADER (STANDARD VIEW ONLY) ================= */}
        {!isNavModeActive && (
          <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between text-xs flex-wrap gap-2">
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

              {/* Start 3D Navigation Mode Button */}
              <button
                type="button"
                onClick={() => handleToggleNavMode(true)}
                className="px-3 py-1 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-[11px] rounded-lg shadow-sm transition flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Navigation className="w-3.5 h-3.5 fill-slate-950 text-slate-950" />
                <span>Start Navigation Mode</span>
              </button>

              <span className="text-[10px] text-slate-400 font-bold bg-slate-800 px-2 py-0.5 rounded-md hidden sm:inline-block">
                Zoom {currentZoom}x
              </span>
            </div>
          </div>
        )}

        {/* ================= MAP CONTAINER VIEWPORT ================= */}
        <div className="relative w-full flex-1" style={{ height: isNavModeActive ? '100vh' : height }}>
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

              {/* ----------------- FULLSCREEN 3D NAVIGATION HUD OVERLAYS ----------------- */}
              {isNavModeActive ? (
                <>
                  {/* 1. TOP GREEN TURN-BY-TURN GUIDANCE BANNER (Google Maps Style) */}
                  <div className="absolute top-4 left-3 right-3 sm:left-6 sm:right-6 z-50 flex items-center justify-between bg-[#00594C]/95 text-white p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl shadow-2xl border border-emerald-400/30 backdrop-blur-md">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-700/80 border border-emerald-400/50 flex items-center justify-center shrink-0 shadow-inner">
                        <ArrowUp className="w-7 h-7 text-white stroke-[3]" />
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] sm:text-[11px] text-emerald-200 uppercase tracking-widest font-extrabold block">
                          towards
                        </span>
                        <h3 className="text-base sm:text-xl font-black text-white truncate tracking-tight">
                          {nextStopTitle}
                        </h3>
                        <p className="text-[10px] text-emerald-300 font-semibold truncate">
                          Next Stop: {nextStop.type || 'DROP'} • Follow green delivery corridor
                        </p>
                      </div>
                    </div>

                    <button 
                      type="button"
                      className="w-10 h-10 rounded-full bg-white/95 text-emerald-800 flex items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition shrink-0 ml-2"
                      title="AI Route Assistant"
                    >
                      <Sparkles className="w-5 h-5 text-emerald-700 fill-emerald-100" />
                    </button>
                  </div>

                  {/* 2. FLOATING CURRENT ROAD NAME PILL */}
                  <div className="absolute top-28 left-1/2 transform -translate-x-1/2 z-40 bg-blue-700/90 text-white text-xs font-black px-4 py-1.5 rounded-full border-2 border-white shadow-xl backdrop-blur-sm flex items-center gap-1.5 pointer-events-none">
                    <div className="w-2 h-2 rounded-full bg-cyan-300 animate-ping"></div>
                    <span>{nextStop.area || 'Lal Bahadur Shastri Rd Corridor'}</span>
                  </div>

                  {/* 3. RIGHT FLOATING ACTION BUTTONS */}
                  <div className="absolute top-44 right-3 sm:right-6 flex flex-col gap-2.5 z-40">
                    <button
                      type="button"
                      onClick={() => {
                        if (mapInstanceRef.current) {
                          mapInstanceRef.current.easeTo({ bearing: 0, duration: 600 });
                        }
                      }}
                      className="w-12 h-12 bg-slate-950/85 hover:bg-slate-900 text-white rounded-full border border-slate-700 shadow-xl flex items-center justify-center transition cursor-pointer active:scale-95"
                      title="North Up Compass"
                    >
                      <Compass className="w-6 h-6 text-rose-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsMuted(!isMuted)}
                      className="w-12 h-12 bg-slate-950/85 hover:bg-slate-900 text-white rounded-full border border-slate-700 shadow-xl flex items-center justify-center transition cursor-pointer active:scale-95"
                      title={isMuted ? 'Unmute Audio Voice' : 'Mute Audio Voice'}
                    >
                      {isMuted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => alert('Traffic route clear on Ahmedabad SG Highway / Riverfront corridor.')}
                      className="w-12 h-12 bg-slate-950/85 hover:bg-slate-900 text-amber-400 rounded-full border border-slate-700 shadow-xl flex items-center justify-center transition cursor-pointer active:scale-95"
                      title="Traffic & Hazard Alert"
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-400" />
                    </button>

                    <button
                      type="button"
                      onClick={handleZoomIn}
                      className="w-12 h-12 bg-slate-950/85 hover:bg-slate-900 text-white rounded-full border border-slate-700 shadow-xl flex items-center justify-center transition cursor-pointer active:scale-95"
                      title="Zoom In"
                    >
                      <ZoomIn className="w-5 h-5" />
                    </button>
                  </div>

                  {/* 4. LEFT FLOATING RE-CENTRE BUTTON */}
                  <div className="absolute bottom-28 left-4 z-40">
                    <button
                      type="button"
                      onClick={handleResetCenter}
                      className="px-4 py-2.5 bg-slate-950/90 text-white font-extrabold text-xs rounded-full border border-slate-700 shadow-2xl flex items-center gap-2 transition cursor-pointer active:scale-95 hover:bg-slate-900"
                    >
                      <LocateFixed className="w-4 h-4 text-emerald-400" />
                      <span>Re-centre</span>
                    </button>
                  </div>

                  {/* 5. BOTTOM FLOATING NAVIGATION HUD (Google Maps Style) */}
                  <div className="absolute bottom-3 left-3 right-3 sm:left-6 sm:right-6 z-50 bg-[#090D16]/95 backdrop-blur-md text-white p-4 rounded-3xl border border-slate-800 shadow-2xl">
                    <div className="w-10 h-1 bg-slate-600 rounded-full mx-auto mb-3"></div>

                    <div className="flex items-center justify-between">
                      {/* Exit Navigation Button */}
                      <button
                        type="button"
                        onClick={() => handleToggleNavMode(false)}
                        className="w-11 h-11 rounded-full bg-slate-800 hover:bg-rose-600/80 text-white flex items-center justify-center shadow-lg transition cursor-pointer active:scale-95 shrink-0"
                        title="Exit Navigation"
                      >
                        <CloseIcon className="w-6 h-6 stroke-[2.5]" />
                      </button>

                      {/* Main ETA Metrics */}
                      <div className="flex flex-col items-center">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl sm:text-3xl font-black text-rose-500 tracking-tight">
                            {routeStats?.durationMin || 12} min
                          </span>
                          <span className="text-emerald-400 font-bold text-sm">🍃</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400">
                          <span>{routeStats?.distanceKm || 4.4} km</span>
                          <span>•</span>
                          <span className="text-white">{etaTimeString}</span>
                        </div>
                      </div>

                      {/* Overview Waypoints Button */}
                      <button
                        type="button"
                        onClick={() => setShowOverviewModal(true)}
                        className="w-11 h-11 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center shadow-lg transition cursor-pointer active:scale-95 shrink-0"
                        title="View All Waypoint Stops"
                      >
                        <Route className="w-5 h-5 text-teal-400" />
                      </button>
                    </div>
                  </div>

                  {/* Waypoint Route List Overlay Modal (if requested) */}
                  {showOverviewModal && (
                    <div className="absolute inset-0 z-50 bg-slate-950/80 backdrop-blur-md p-6 flex flex-col justify-end">
                      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 max-h-[70vh] overflow-y-auto space-y-4 shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <h4 className="font-extrabold text-sm text-white flex items-center gap-2">
                            <Route className="w-4 h-4 text-teal-400" />
                            <span>Assigned Corridor Waypoint Stops ({validStops.length})</span>
                          </h4>
                          <button
                            type="button"
                            onClick={() => setShowOverviewModal(false)}
                            className="p-1 rounded-lg text-slate-400 hover:text-white"
                          >
                            <CloseIcon className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="space-y-3">
                          {validStops.map((s, idx) => (
                            <div key={idx} className="p-3 bg-slate-800/80 rounded-2xl border border-slate-700/60 flex items-start gap-3 text-xs">
                              <div className="w-6 h-6 rounded-full bg-teal-500 text-slate-950 font-black text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                                {idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="font-bold text-white truncate">{s.label || `Stop #${idx + 1}`}</div>
                                <div className="text-[11px] text-slate-400 truncate">{s.popup?.replace(/<[^>]+>/g, ' ') || 'Ahmedabad Destination'}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* Floating Quick Route Badge (Standard embedded mode) */}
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

                  {/* Standard Embedded Control Buttons */}
                  {showControls && isLoaded && (
                    <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
                      <button
                        type="button"
                        onClick={() => handleToggleNavMode(true)}
                        className="w-8 h-8 bg-emerald-500 text-slate-950 hover:bg-emerald-400 rounded-xl shadow-md flex items-center justify-center transition cursor-pointer"
                        title="Enter Full GPS Navigation Mode"
                      >
                        <Maximize2 className="w-4 h-4 stroke-[2.5]" />
                      </button>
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
            </>
          )}
        </div>

        {/* ================= LEGEND FOOTER (STANDARD VIEW ONLY) ================= */}
        {!isNavModeActive && (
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
        )}
      </div>
    </>
  );
}
