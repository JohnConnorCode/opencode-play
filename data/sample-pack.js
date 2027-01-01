/* Sample augment pack for earth.html — copy this file to make your own.
   Loaded AFTER the main script, so window.registerEarthLayer exists.
   No build step: works on file://, http, and Vercel static.
   LOD ladder (camDist = camera distance to globe center, globe radius = 1):
     continents: always | wonders: <3.4 | countries: <2.8
     cities t1: <2.1 | t2: <1.55 | local/tier3: <1.3  (needs close zoom) */
(function(){
  if(!window.registerEarthLayer) return;

  /* Tier-3 neighbourhood detail — only appears at street-level zoom */
  window.registerEarthLayer({
    id:'sample-neighbourhoods',
    maxDist: 1.3,
    fadeMin: 0.30,
    cls: 'citylabel',
    dot: true,
    anchorR: 1.009,
    enabled: function(){ return true; }, /* respects Labels toggle via updateLabels */
    items: [
      { lat: 40.78, lon: -73.97, label: 'Central Park' },
      { lat: 48.86, lon: 2.35,  label: 'Le Marais' },
      { lat: 35.66, lon: 139.70, label: 'Shibuya' }
    ]
  });

  /* Local landmarks — wonder-style, appear on the way down */
  window.registerEarthLayer({
    id:'sample-landmarks',
    maxDist: 1.6,
    fadeMin: 0.22,
    cls: 'wlabel',
    anchorR: 1.008,
    enabled: function(){ return true; },
    items: [
      { lat: 40.69, lon: -74.04, html: '🗽 Liberty' },
      { lat: 35.36, lon: 138.73, html: '🗻 Fuji' }
    ],
    onTap: function(item){
      /* default zoom is fine; custom toast via public hook */
      if(window.EARTH&&window.EARTH.flyTo) window.EARTH.flyTo(item.lat,item.lon,1.35);
      if(window.EARTH&&window.EARTH.toast) window.EARTH.toast(item.label||'landmark');
    }
  });
})();
