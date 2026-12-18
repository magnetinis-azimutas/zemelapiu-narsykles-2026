// MapLibre GL JS biblioteka
import * as maplibregl from 'https://unpkg.com/maplibre-gl@^6.19.0/dist/maplibre-gl.mjs';

// PMTiles protokolo sukūrimas ir užregistravimas
const protocol = new pmtiles.Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

// Žemėlapis
const map = new maplibregl.Map({
  container: 'map',
  style: '../1_Praktinis_darbas/Topo_basemap.json',
  // Vilnius
  center: [25.2797, 54.6872],
  zoom: 10
        
});

// Žemėlapio valdymo mygtukai iš Maplibre   
map.addControl(
  new maplibregl.NavigationControl({
    showCompass: true,
    showZoom: true,
    visualizePitch: true
  }),
  "top-right"
);

// Mastelis iš Maplibre
map.addControl(
  new maplibregl.ScaleControl({
    maxWidth: 200,
    unit: "metric"
  }),
  "bottom-left"
);

// Meniu valdymas

// Suranda visus objektus (mygtukus) su data-meniu atributu
const buttons = document.querySelectorAll("[data-meniu]");
// Suranda visus meniu objektus (paneles)
const panels = document.querySelectorAll(".meniu");

buttons.forEach(function(button) {
  // Laukia paspaudimo
  button.addEventListener("click", function() {

    //Paslėpia visus meniu objektus (išima .active)
    panels.forEach(function(panel) {
      panel.classList.remove("active");
    });

    //Išsirenka teisingą mygtuką pagal id
    const panelId = button.dataset.meniu;
    const panel = document.getElementById(panelId);

    //Prideda .active prie reikalingo
    if (panel) {
      panel.classList.add("active");
    }
  });
});

//Bazinių žemėlapių keitimas

// Stilių objektai
const mapStyles = {
  style1: '../1_Praktinis_darbas/Topo_basemap.json',
  style2: '../1_Praktinis_darbas/Outdoor_basemap.json',
  style3: '../1_Praktinis_darbas/Thematic_basemap.json'
};

// Suranda visus radio mygtukus su mapStyle atributu, laukia paspaudimo ir 
// pakeičia stilių pagal mygtuko value atributą
document.querySelectorAll('input[name="mapStyle"]').forEach(radio => {
  radio.addEventListener('change', function () {
    map.setStyle(mapStyles[this.value]);
  });
});

//WMS sluoksnių valdymas

//WMS sluoksnių deklaravimas
const wmsLayers = [
  {
    checkboxId: "wms-layer-1",
    name: "Nuosliauzos",
    title: "Nuošliaužos Lietuvoje",
    url: "http://localhost/qgisserver/Nuosliauzos_Lietuvoje"
  },
  {
    checkboxId: "wms-layer-2",
    name: "Duj_naft",
    title: "Strateginė energetinė infrastruktūra",
    url: "http://localhost/qgisserver/Dujotiekiai_ir_naftotiekiai"
  },
  {
    checkboxId: "wms-layer-3",
    name: "Uzstat_teritorijos",
    title: "Lietuvos urbanizuotos teritorijos",
    url: "http://localhost/qgisserver/Urbanizuotos_teritorijos"
  }
];

// Funkcija, suformuojanti WMS užklausą į QGIS Server
function createWmsUrl(layer) {
  const params = new URLSearchParams({
    SERVICE: "WMS",
    VERSION: "1.3.0",
    REQUEST: "GetMap",
    LAYERS: layer.name,
    STYLES: "",
    FORMAT: "image/png",
    TRANSPARENT: "TRUE",
    CRS: "EPSG:3857",
    WIDTH: "256",
    HEIGHT: "256",
    //Kad tinkamai vaizduotų taškinių objektų simbolius
    TILED: "TRUE"
  });
  return `${layer.url}?${params.toString()}&BBOX={bbox-epsg-3857}`;
}

//Funkcija, pridedanti WMS sluoksnius į žemėlapį
function addWmsLayers() {
  //Tikrina visų WMS sluoksnių šaltinius ir prideda juos į žemėlapį, jei jų dar nėra
  wmsLayers.forEach(layer => {
    if (!map.getSource(layer.checkboxId)) {
      map.addSource(layer.checkboxId, {
        type: "raster",
        tiles: [createWmsUrl(layer)],
        tileSize: 256
      });
    }

    //Nustato konkretaus sluoksnio checkbox
    const checkbox = document.getElementById(layer.checkboxId);
    //Numato naudoti checkbox būsena nustatyti matomumui
    const isVisible = checkbox ? checkbox.checked : false;
    //Tikrina, ar sluoksnis jau pridėtas į žemėlapį, jei ne - prideda
    if (!map.getLayer(layer.checkboxId)) {
      map.addLayer({
        id: layer.checkboxId,
        type: "raster",
        source: layer.checkboxId,
        layout: {
          visibility: isVisible ? "visible" : "none"
        },
        paint: {
          "raster-opacity": 1
        }
      });
    }
  });

}

//Funkcija sluoksnių įjungimui ir išjungimui pagal checkbox būseną
function connectWmsCheckboxes() {
  wmsLayers.forEach(layer => {
    //Suranda konkretaus sluoksnio checkbox pagal id
    const checkbox = document.getElementById(layer.checkboxId);
    //Patikrina ar checkbox egzistuoja
    if (!checkbox) {
      console.error(`Checkbox not found: ${layer.checkboxId}`);
      return;
    }
    //Laukia ir pakeičia sluoksnio matomumą pagal checkbox būseną
    checkbox.addEventListener("change", function () {
      map.setLayoutProperty(
        layer.checkboxId,
        "visibility",
        // Jei pažymėta - parodo, jei ne - paslėpia
        this.checked ? "visible" : "none"
      );
    });
  });
}

//Kai žemėlapis užkraunamas, aktyvuoja praeitą funkciją
map.on("load", () => {
  connectWmsCheckboxes();
  //Jei pakeičiamas bazinis žemėlapis, prideda WMS sluoksnius iš naujo
  map.on("style.load", () => {
    addWmsLayers();
  });
  if (map.isStyleLoaded()) {
    addWmsLayers();
  }
});

//PMTiles sluoksnio valdymas

//Funkcija PMTiles sluoksnio įjungmui ir išjungimui
function togglePmtilesLayer(event) {

  //Jei sluoksnis jau egzistuoja, jis ir jo šaltinis pašalinami
  if (map.getSource("SGRT")) {
    map.removeLayer("SGRT");
    map.removeSource("SGRT");
  }

  //Tikrina ar checkbox pažymėtas
  if (!event.target.checked) {
    return;
  }

  //Jei checkbox nepažymėtas, sluoksnis pašalinamas
  if (!event.target.checked) {
    map.removeLayer("SGRT");
    map.removeSource("SGRT");
    return;
  }

  //Kelias į PMTiles failą
  const fileUrl = new URL("data/SGRT.pmtiles", location.href);

  //PMTiles šaltinio pridėjimas prie žemėlapio
  map.addSource("SGRT", {
    type: "vector",
    url: `pmtiles://${fileUrl}`,
  });

  //Sluoksnio pridėjimas į žemėlapį ir jo stilizavimas
  map.addLayer({
    id: "SGRT",
    type: "fill",
    source: "SGRT",
    "source-layer": "SGRT",
    paint: {
      "fill-color": [
        "step",
        ["get", "VERT_BALAS"],
        "#ffffb2",
        1,
        "#ffffb2",
        2,
        "#fecc5c",
        3,
        "#fd8d3c",
        4,
        "#f03b20",
        5,
        "#bd0026",
      ],
      "fill-opacity": 0.5,
    },
  });
}

//Suranda reikalingą checkbox, klauso ir įjungia arba išjungia PMTiles sluoksnį
const pmtilesSGRT = document.getElementById("pmtilesSGRT");
pmtilesSGRT.onchange = togglePmtilesLayer;

//Jei pakeičiamas bazinis žemėlapis ir checkbox pažymėtas, įjungia sluoksnį iš naujo
map.on("style.load", () => {
  if (pmtilesSGRT.checked) {
    togglePmtilesLayer({
      target: pmtilesSGRT
    });
  }
});

//Funkcija objektų identifikavimui WMS sluoksniuose
function getFeatureInfoUrl(layer, point) {
  //Nustatomas 20x20 pikselių paieškos laukas
  const southWest = map.unproject([point.x - 20, point.y + 20]);
  const northEast = map.unproject([point.x + 20, point.y - 20]);

  //Identifikavimo užklausos sukūrimas ir jos parametrų nustatymas
  const url = new URL(layer.url);

  url.searchParams.set("SERVICE", "WMS");
  url.searchParams.set("VERSION", "1.3.0");
  url.searchParams.set("REQUEST", "GetFeatureInfo");
  url.searchParams.set("LAYERS", layer.name);
  url.searchParams.set("QUERY_LAYERS", layer.name);
  url.searchParams.set("INFO_FORMAT", "application/json");
  url.searchParams.set("FEATURE_COUNT", "10");
  url.searchParams.set("CRS", "EPSG:4326");

  //Ankščiau nustatytas paieškos laukas
  url.searchParams.set(
    "BBOX",
    `${southWest.lat},${southWest.lng},${northEast.lat},${northEast.lng}`
  );

  url.searchParams.set("WIDTH", "20");
  url.searchParams.set("HEIGHT", "20");
  url.searchParams.set("I", "10");
  url.searchParams.set("J", "10");

  //Gražinamas užklausos URL
  return url;
}

//Asnyc funckija WMS sluoksnių objektų identifikavimui
async function identifyWms(point) {

  //būsimų rezultatų masyvas
  const results = [];

  //Tikrinami visi WMS sluoksniai
  for (const layer of wmsLayers) {

    //Patikrinama, ar sluoksnis įjungtas ir matomas
    const visibility = map.getLayoutProperty(
      layer.checkboxId,
      "visibility"
    );

    if (visibility === "none") {
      continue;
    }

    try {
      //Sukuriamas užklausos URL konkrečiam sluoksniui
      const requestUrl = getFeatureInfoUrl(layer, point);

      console.log("GetFeatureInfo URL:", requestUrl.toString());

      //Laukia atsakymo iš serverio
      const response = await fetch(requestUrl);

      //Perskaito atsakymą
      const responseText = await response.text();

      console.log("Server response:", responseText);

      //Konvertuoja JSON į JS objektą
      const data = JSON.parse(responseText);
      console.log("Response for:", layer.name, data);
      console.log("Features:", data.features);

      //Prideda identifikuotus objektus į rezultatų kintamąjį
      for (const feature of data.features) {
        results.push({
          layerName: layer.title,
          properties: feature.properties
        });
      }

      //Jei įvyksta klaida, išveda į konsolę
    } catch (error) {
      console.error(
        `Identification failed for ${layer.name}:`,
        error
      );
    }
  }

  return results;
}


//Laukia paspaudimo, paleidžia identifikavimo funkcijas ir išveda rezultatus (e - paspaudimo koordinatės)
map.on("click", async (e) => {

  const wmsResults = await identifyWms(e.point);

  const pmtilesResults = identifyPmtiles(e.point);

  //Sujungia WMS ir PMTiles rezultatus į vieną masyvą
  const allResults = [...wmsResults, ...pmtilesResults];

  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setHTML(createPopupHtml(allResults))
    .addTo(map);

});

//PMTiles sluoksnio objektų identifikavimas

//Objektų identifikavimas
function identifyPmtiles(point) {

  //Gražina tuščią masyvą, jei sluoksnis neįjungtas
  if (!map.getLayer("SGRT")) {
    return [];
  }

  //Ieško matomų objektų pagal paspaudimo koordinates
  const features = map.queryRenderedFeatures(point, {
    layers: ["SGRT"],
  });

  //Kiekvienas rastas objektas gražinamas su pavadinimu ir atributais
  return features.map(feature => ({
    layerName: pmtilesSGRT.labels[0].textContent,
    properties: feature.properties,
  }));
}

//Funkcija suformatuojanti identifikavimo rezultatus kaip HTML, kuris bus išvedamas lange
function createPopupHtml(results) {
  if (results.length === 0) {
    return `<p class="mb-0">Nieko nerasta.</p>`;
  }
  let html = `<div class="popup-content overflow-y-auto">`;
  for (const result of results) {
    html += `<h3 class="text-sm fw-semibold mt-2 mb-1">${result.layerName}</h3>`;
    html += `<table class="table table-sm table-striped text-xs">`;
    for (const name in result.properties) {
      const value = result.properties[name];
      if (value === null) {
        continue;
      }
      html += `<tr><th>${name}</th><td>${value}</td></tr>`;
    }
    html += `</table>`;
  }
  html += `</div>`;
  return html;
}



