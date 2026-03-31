const stationData = [
  {
    id: "panjagutta",
    name: "Panjagutta Traffic PS",
    coords: [17.4323, 78.4481],
    baseLoad: 62,
    units: 18,
    corridor: "Panjagutta - Somajiguda",
    focus: "Signal balancing and merge control",
  },
  {
    id: "jubileehills",
    name: "Jubilee Hills Traffic PS",
    coords: [17.4239, 78.4077],
    baseLoad: 54,
    units: 14,
    corridor: "Road No. 36 - Check Post",
    focus: "Event-linked diversion readiness",
  },
  {
    id: "banjarahills",
    name: "Banjara Hills Traffic PS",
    coords: [17.4126, 78.4347],
    baseLoad: 58,
    units: 16,
    corridor: "Care Hospital - Masab Tank",
    focus: "Commercial peak dispersal",
  },
  {
    id: "abids",
    name: "Abids Traffic PS",
    coords: [17.3948, 78.4763],
    baseLoad: 49,
    units: 12,
    corridor: "Abids - Nampally",
    focus: "Dense intersection handling",
  },
  {
    id: "begumpet",
    name: "Begumpet Traffic PS",
    coords: [17.4447, 78.4666],
    baseLoad: 57,
    units: 13,
    corridor: "Greenlands - Begumpet flyover",
    focus: "Office corridor throughput",
  },
  {
    id: "khairatabad",
    name: "Khairatabad Traffic PS",
    coords: [17.4107, 78.4605],
    baseLoad: 60,
    units: 15,
    corridor: "Khairatabad - Secretariat",
    focus: "Government access regulation",
  },
];

const corridorPaths = [
  {
    name: "VIP Mobility Corridor",
    points: [
      [17.4454, 78.4404],
      [17.4323, 78.4481],
      [17.4219, 78.4552],
      [17.4107, 78.4605],
    ],
  },
  {
    name: "Commercial Pressure Belt",
    points: [
      [17.4447, 78.4666],
      [17.4323, 78.4481],
      [17.4126, 78.4347],
      [17.3948, 78.4763],
    ],
  },
];

const severityOrder = ["low", "moderate", "high", "critical"];
const severityColors = {
  low: "#86c06c",
  moderate: "#f3c14b",
  high: "#f08a24",
  critical: "#cf3b2f",
};

const vipToggle = document.getElementById("vipToggle");
const eventToggle = document.getElementById("eventToggle");
const personnelInput = document.getElementById("personnelInput");
const stationList = document.getElementById("stationList");
const deployedUnitsValue = document.getElementById("deployedUnitsValue");
const availablePersonnelValue = document.getElementById("availablePersonnelValue");
const criticalNodesValue = document.getElementById("criticalNodesValue");
const predictedPeakValue = document.getElementById("predictedPeakValue");
const responseFocusValue = document.getElementById("responseFocusValue");
const zonePressureLabel = document.getElementById("zonePressureLabel");
const briefingText = document.getElementById("briefingText");
const lastUpdatedLabel = document.getElementById("lastUpdatedLabel");
const refreshedAtValue = document.getElementById("refreshedAtValue");
const mapContainer = document.getElementById("map");

let map;
let trafficLayer;
let stationCircles = [];
let stationMarkers = [];
let corridorLines = [];
let mapsScriptRequested = false;

function getSeverity(loadValue) {
  if (loadValue >= 82) {
    return "critical";
  }
  if (loadValue >= 68) {
    return "high";
  }
  if (loadValue >= 52) {
    return "moderate";
  }
  return "low";
}

function getPressureLabel(avgLoad) {
  if (avgLoad >= 78) {
    return "Critical";
  }
  if (avgLoad >= 66) {
    return "High";
  }
  if (avgLoad >= 54) {
    return "Elevated";
  }
  return "Normal";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function getAvailablePersonnel() {
  return clamp(Number.parseInt(personnelInput.value || "0", 10) || 0, 0, 5000);
}

function computeLiveState() {
  const now = new Date();
  const minutes = now.getMinutes() + now.getSeconds() / 60;
  const timeWave = Math.sin(minutes / 60 * Math.PI * 2);
  const vipFactor = vipToggle.checked ? 14 : 0;
  const eventFactor = eventToggle.checked ? 18 : 0;
  const personnelPressureOffset = getAvailablePersonnel() < 70 ? 6 : getAvailablePersonnel() > 110 ? -4 : 0;

  return stationData.map((station, index) => {
    const corridorBias = Math.cos((minutes + index * 7) / 60 * Math.PI * 2) * 6;
    const currentLoad = clamp(
      Math.round(station.baseLoad + timeWave * 7 + corridorBias + vipFactor * (index < 3 ? 0.9 : 0.4) + eventFactor * (index % 2 === 0 ? 0.8 : 0.5) + personnelPressureOffset),
      28,
      98
    );

    const predictedLoad = clamp(
      Math.round(currentLoad + 6 + (vipToggle.checked ? 8 : 0) + (eventToggle.checked ? 10 : 0) - station.units * 0.22 - Math.max(0, getAvailablePersonnel() - 88) * 0.06),
      30,
      99
    );

    return {
      ...station,
      currentLoad,
      predictedLoad,
      severity: getSeverity(currentLoad),
    };
  });
}

function ensureMapReady() {
  if (map || !window.google || !window.google.maps) {
    return Boolean(map);
  }

  map = new google.maps.Map(mapContainer, {
    center: { lat: 17.4239, lng: 78.4515 },
    zoom: 12,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
    styles: [
      { featureType: "poi", stylers: [{ visibility: "off" }] },
      { featureType: "transit", stylers: [{ visibility: "off" }] },
    ],
  });

  trafficLayer = new google.maps.TrafficLayer();
  trafficLayer.setMap(map);
  return true;
}

function requestGoogleMaps() {
  if (mapsScriptRequested || (window.google && window.google.maps)) {
    return;
  }

  mapsScriptRequested = true;
  const script = document.createElement("script");
  script.src = `https://maps.googleapis.com/maps/api/js?key=${window.GOOGLE_MAPS_API_KEY}&callback=initDashboardMap`;
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);
}

function renderMap(stations) {
  if (!ensureMapReady()) {
    mapContainer.innerHTML = `
      <div class="map-fallback">
        <div>
          <strong>Google Maps is waiting for a valid API key.</strong>
          Add your key in <code>index.html</code> and refresh the page to enable the real-time traffic map.
        </div>
      </div>
    `;
    return;
  }

  stationCircles.forEach((circle) => circle.setMap(null));
  stationMarkers.forEach((marker) => marker.setMap(null));
  corridorLines.forEach((line) => line.setMap(null));
  stationCircles = [];
  stationMarkers = [];
  corridorLines = [];

  stations.forEach((station) => {
    const color = severityColors[station.severity];
    const circle = new google.maps.Circle({
      strokeColor: color,
      strokeOpacity: 0.7,
      strokeWeight: 1,
      fillColor: color,
      fillOpacity: 0.22,
      map,
      center: { lat: station.coords[0], lng: station.coords[1] },
      radius: 950 + station.currentLoad * 14,
    });
    stationCircles.push(circle);

    const marker = new google.maps.Marker({
      map,
      position: { lat: station.coords[0], lng: station.coords[1] },
      title: station.name,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 8 + station.currentLoad / 16,
        fillColor: color,
        fillOpacity: 0.95,
        strokeColor: "#fff8ef",
        strokeWeight: 2,
      },
    });

    const infoWindow = new google.maps.InfoWindow({
      content: `
        <div>
          <strong>${station.name}</strong><br>
          Current load: ${station.currentLoad}%<br>
          Next 1 hour: ${station.predictedLoad}%<br>
          Deployment: ${station.units} field units<br>
          Focus: ${station.focus}
        </div>
      `,
    });

    marker.addListener("click", () => infoWindow.open({ anchor: marker, map }));
    stationMarkers.push(marker);
  });

  corridorPaths.forEach((corridor, index) => {
    const activeColor = index === 0 && vipToggle.checked ? "#003f88" : index === 1 && eventToggle.checked ? "#b02e0c" : "#295c4d";
    const line = new google.maps.Polyline({
      path: corridor.points.map(([lat, lng]) => ({ lat, lng })),
      color: activeColor,
      strokeColor: activeColor,
      strokeWeight: index === 0 && vipToggle.checked ? 6 : 4,
      strokeOpacity: 0.82,
      map,
      icons: [
        {
          icon: {
            path: "M 0,-1 0,1",
            strokeOpacity: 1,
            scale: 4,
          },
          offset: "0",
          repeat: index === 0 ? "20px" : "12px",
        },
      ],
    });
    corridorLines.push(line);
  });
}

function renderStationList(stations) {
  stationList.innerHTML = stations
    .sort((a, b) => b.predictedLoad - a.predictedLoad)
    .map((station) => {
      const fillColor = severityColors[station.severity];
      return `
        <article class="station-card">
          <div class="station-topline">
            <div class="station-name">${station.name}</div>
            <span class="station-tag ${station.severity}">${station.severity}</span>
          </div>
          <div class="station-meta">
            <span>${station.corridor}</span>
            <span>${station.units} units</span>
          </div>
          <div class="station-load-row">
            <span>Current ${station.currentLoad}%</span>
            <span>Next hour ${station.predictedLoad}%</span>
          </div>
          <div class="load-bar">
            <div class="load-fill" style="width:${station.predictedLoad}%; background:${fillColor};"></div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderSummary(stations) {
  const totalUnits = stations.reduce((sum, station) => sum + station.units, 0);
  const criticalNodes = stations.filter((station) => station.predictedLoad >= 80).length;
  const peakStation = stations.reduce((max, station) => (station.predictedLoad > max.predictedLoad ? station : max), stations[0]);
  const averagePredicted = Math.round(stations.reduce((sum, station) => sum + station.predictedLoad, 0) / stations.length);
  const availablePersonnel = getAvailablePersonnel();

  deployedUnitsValue.textContent = totalUnits;
  availablePersonnelValue.textContent = availablePersonnel;
  criticalNodesValue.textContent = criticalNodes;
  predictedPeakValue.textContent = `${peakStation.predictedLoad}%`;
  responseFocusValue.textContent = peakStation.name.split(" ")[0];
  zonePressureLabel.textContent = getPressureLabel(averagePredicted);

  const conditionParts = [];
  if (vipToggle.checked) {
    conditionParts.push("VIP corridor protection");
  }
  if (eventToggle.checked) {
    conditionParts.push("event dispersal");
  }
  if (conditionParts.length === 0) {
    conditionParts.push("standard weekday traffic");
  }

  briefingText.textContent = `Monitoring ${conditionParts.join(" and ")} with ${availablePersonnel} personnel available and highest projected strain near ${peakStation.name}. Suggested focus: ${peakStation.focus}.`;
}

function updateTimestamp() {
  const now = new Date();
  const timestamp = now.toLocaleString([], {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  lastUpdatedLabel.textContent = `Refreshed ${timestamp}`;
  refreshedAtValue.textContent = timestamp;
}

function renderDashboard() {
  const stations = computeLiveState();
  renderMap(stations);
  renderStationList(stations);
  renderSummary(stations);
  updateTimestamp();
}

vipToggle.addEventListener("change", renderDashboard);
eventToggle.addEventListener("change", renderDashboard);
personnelInput.addEventListener("input", renderDashboard);

renderDashboard();
window.setInterval(renderDashboard, 12000);

window.initDashboardMap = function initDashboardMap() {
  renderDashboard();
};

requestGoogleMaps();
