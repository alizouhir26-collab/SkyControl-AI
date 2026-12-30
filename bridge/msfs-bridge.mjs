/**
 * Pont SimConnect pour Microsoft Flight Simulator 2024.
 * À lancer sur le PC Windows où tourne MSFS, pendant que SkyControl Cabin est ouvert en local.
 *
 *   cd bridge
 *   npm install
 *   node msfs-bridge.mjs
 */

const TARGET = process.env.SKYCONTROL_URL || "http://127.0.0.1:43123/api/telemetry";
const TOKEN = process.env.SKYCONTROL_BRIDGE_TOKEN || "skycontrol-local";

async function loadSimconnect() {
  try {
    const mod = await import("node-simconnect");
    return mod.default ?? mod;
  } catch {
    console.error("Installez d'abord la dépendance : cd bridge && npm install");
    process.exit(1);
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function post(telemetry) {
  return fetch(TARGET, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${TOKEN}`,
    },
    body: JSON.stringify(telemetry),
  }).catch((error) => {
    console.error("SkyControl injoignable :", error.message);
  });
}

async function connect(simconnect, protocol) {
  const { open, Protocol } = simconnect;
  return open("SkyControl Cabin", protocol ?? Protocol.SunRise);
}

async function runSession(simconnect) {
  const {
    Protocol,
    SimConnectPeriod,
    SimConnectDataType,
    SimConnectConstants,
  } = simconnect;

  let session;
  try {
    session = await connect(simconnect, Protocol.SunRise);
  } catch {
    console.log("Protocole MSFS 2024 indisponible, essai MSFS / KittyHawk…");
    session = await connect(simconnect, Protocol.KittyHawk);
  }

  const { recvOpen, handle } = session;
  console.log(`Connecté à ${recvOpen.applicationName}. Envoi vers ${TARGET}`);

  const def = 0;
  const req = 0;
  const vars = [
    ["PLANE LATITUDE", "degrees"],
    ["PLANE LONGITUDE", "degrees"],
    ["PLANE ALTITUDE", "feet"],
    ["PLANE ALT ABOVE GROUND", "feet"],
    ["GROUND VELOCITY", "knots"],
    ["VERTICAL SPEED", "feet per minute"],
    ["PLANE HEADING DEGREES TRUE", "degrees"],
    ["SIM ON GROUND", "bool"],
    ["BRAKE PARKING INDICATOR", "bool"],
    ["GENERAL ENG COMBUSTION:1", "bool"],
  ];
  for (const [name, unit] of vars) {
    handle.addToDataDefinition(def, name, unit, SimConnectDataType.FLOAT64);
  }

  handle.requestDataOnSimObject(
    req,
    def,
    SimConnectConstants.OBJECT_ID_USER,
    SimConnectPeriod.SECOND,
  );

  handle.on("simObjectData", (data) => {
    const lat = data.data.readFloat64();
    const lon = data.data.readFloat64();
    const altitudeFt = data.data.readFloat64();
    const altitudeAglFt = data.data.readFloat64();
    const groundSpeedKt = data.data.readFloat64();
    const verticalSpeedFpm = data.data.readFloat64();
    const heading = data.data.readFloat64();
    const onGround = data.data.readFloat64() > 0.5;
    const parkingBrake = data.data.readFloat64() > 0.5;
    const enginesRunning = data.data.readFloat64() > 0.5;
    void post({
      lat,
      lon,
      altitudeFt,
      altitudeAglFt,
      groundSpeedKt,
      verticalSpeedFpm,
      heading,
      onGround,
      parkingBrake,
      enginesRunning,
      simTimeIso: new Date().toISOString(),
      source: "msfs",
    });
  });

  handle.on("exception", (ex) => {
    console.error("Exception SimConnect", ex);
  });

  await new Promise((resolve) => {
    handle.on("quit", () => {
      console.log("MSFS s'est fermé.");
      resolve();
    });
    handle.on("close", () => {
      console.log("Connexion SimConnect fermée.");
      resolve();
    });
  });
}

async function main() {
  const simconnect = await loadSimconnect();
  while (true) {
    try {
      await runSession(simconnect);
    } catch (error) {
      console.error("MSFS indisponible :", error?.message || error);
    }
    console.log("Nouvelle tentative dans 4 secondes…");
    await sleep(4000);
  }
}

main().catch((error) => {
  console.error("Impossible de joindre MSFS 2024. Lancez le simulateur puis réessayez.");
  console.error(error?.message || error);
  process.exit(1);
});
