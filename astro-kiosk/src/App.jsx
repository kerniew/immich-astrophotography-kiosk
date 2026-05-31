import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Info,
  Grid2X2,
  Image as ImageIcon,
  Lock,
  X,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  Home,
  Star,
  MapPin,
  MousePointerClick,
} from "lucide-react";
function Button({
  children,
  className = "",
  variant = "default",
  size = "default",
  ...props
}) {
  return (
    <button
      className={`px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 transition ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl ${className}`}>
      {children}
    </div>
  );
}

function CardContent({ children, className = "" }) {
  return (
    <div className={className}>
      {children}
    </div>
  );
}

const DEFAULT_IMMICH_BASE_URL = "/immich";
const IMMICH_SEARCH_PAGE_SIZE = 100;
const LOCAL_STORAGE_BASE_URL_KEY = "astroKiosk.immichBaseUrl";
const LOCAL_STORAGE_API_KEY_KEY = "astroKiosk.immichApiKey";

function readRuntimeEnv() {
  if (typeof window !== "undefined" && window.__KIOSK_CONFIG__) {
    return window.__KIOSK_CONFIG__;
  }
  return {};
}

function safeReadLocalStorage(key) {
  if (typeof window === "undefined" || !window.localStorage) return "";
  try {
    return window.localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function safeWriteLocalStorage(key, value) {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(key, value || "");
  } catch {
    // Some kiosk browsers disable storage. Runtime state still works.
  }
}

function normalizeBaseUrl(value, fallback = DEFAULT_IMMICH_BASE_URL) {
  const raw = String(value || fallback || "").trim();
  const fallbackText = String(fallback || DEFAULT_IMMICH_BASE_URL).replace(/\/+$/, "");

  if (!raw) return fallbackText;

  // Relative proxy path. Do this before adding http://.
  // Example: /immich -> /immich
  if (raw.startsWith("/")) {
    return raw.replace(/\/+$/, "");
  }

  // Absolute URL.
  if (/^https?:\/\//i.test(raw)) {
    return raw.replace(/\/+$/, "");
  }

  // Bare host:port.
  return `http://${raw}`.replace(/\/+$/, "");
}

function getImmichConfig(env = readRuntimeEnv()) {
  const storedBaseUrl = safeReadLocalStorage(LOCAL_STORAGE_BASE_URL_KEY);
  const storedApiKey = safeReadLocalStorage(LOCAL_STORAGE_API_KEY_KEY);

  return {
    baseUrl: normalizeBaseUrl(storedBaseUrl || env.VITE_IMMICH_BASE_URL || env.IMMICH_BASE_URL || DEFAULT_IMMICH_BASE_URL),
    apiKey: String(storedApiKey || env.VITE_IMMICH_API_KEY || env.IMMICH_API_KEY || ""),
  };
}

function saveImmichConfig(config) {
  safeWriteLocalStorage(LOCAL_STORAGE_BASE_URL_KEY, normalizeBaseUrl(config.baseUrl));
  safeWriteLocalStorage(LOCAL_STORAGE_API_KEY_KEY, config.apiKey || "");
}

function assetImageUrl(assetId, variant = "preview", config = getImmichConfig()) {
  const endpoint = variant === "thumbnail" ? "thumbnail" : "original";
  return `${config.baseUrl}/api/assets/${assetId}/${endpoint}`;
}

function immichApiUrl(config, path) {
  const cleanPath = String(path || "").replace(/^\/+/, "");
  return `${config.baseUrl}/api/${cleanPath}`;
}

function runHelperTests() {
  const tests = [
    {
      name: "uses default Immich URL when env is missing",
      actual: normalizeBaseUrl(""),
      expected: DEFAULT_IMMICH_BASE_URL,
    },
    {
      name: "allows relative proxy base URL",
      actual: normalizeBaseUrl("/immich/"),
      expected: "/immich",
    },
    {
      name: "adds http scheme when server is provided without one",
      actual: normalizeBaseUrl("192.168.2.144:2283"),
      expected: "http://192.168.2.144:2283",
    },
    {
      name: "preserves https scheme when server is provided with https",
      actual: normalizeBaseUrl("https://immich.local/"),
      expected: "https://immich.local",
    },
    {
      name: "removes trailing slash from base URL",
      actual: normalizeBaseUrl("http://example.local:2283/"),
      expected: "http://example.local:2283",
    },
    {
      name: "builds Immich thumbnail URL",
      actual: assetImageUrl("asset-1", "thumbnail", { baseUrl: "http://host:2283", apiKey: "test" }),
      expected: "http://host:2283/api/assets/asset-1/thumbnail",
    },
    {
      name: "builds Immich original URL for preview",
      actual: assetImageUrl("asset-1", "preview", { baseUrl: "http://host:2283", apiKey: "test" }),
      expected: "http://host:2283/api/assets/asset-1/original",
    },
    {
      name: "builds current Immich ping URL",
      actual: immichApiUrl({ baseUrl: "https://immich.local", apiKey: "test" }, "server/ping"),
      expected: "https://immich.local/api/server/ping",
    },
  ];

  const failures = tests.filter((test) => test.actual !== test.expected);
  if (failures.length > 0) {
    // Do not throw in kiosk preview. Surface diagnostics without preventing render.
    console.warn("Kiosk helper tests failed", failures);
  }
}

if (typeof window !== "undefined" && !window.__ASTRO_KIOSK_TESTS_RAN__) {
  window.__ASTRO_KIOSK_TESTS_RAN__ = true;
  runHelperTests();
}

const fallbackPhotos = [
  {
    id: "m42",
    title: "The Orion Nebula",
    catalog: "M42",
    category: "Emission Nebula",
    constellation: "Orion",
    season: "Winter",
    distance: "About 1,344 light-years",
    imageUrl: "https://images.unsplash.com/photo-1543722530-d2c3201371e7?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1543722530-d2c3201371e7?q=80&w=800&auto=format&fit=crop",
    caption:
      "A vast stellar nursery where new stars are forming inside glowing clouds of hydrogen gas. The bright core is lit by young, massive stars in the Trapezium cluster.",
    details:
      "The Orion Nebula is one of the nearest large star-forming regions to Earth. Long-exposure astrophotography reveals delicate dust lanes, glowing hydrogen-alpha regions, and faint surrounding nebulosity that are not visible to the unaided eye.",
  },
  {
    id: "m31",
    title: "The Andromeda Galaxy",
    catalog: "M31",
    category: "Spiral Galaxy",
    constellation: "Andromeda",
    season: "Autumn",
    distance: "About 2.5 million light-years",
    imageUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?q=80&w=800&auto=format&fit=crop",
    caption: "The nearest large spiral galaxy to the Milky Way, containing hundreds of billions of stars.",
    details:
      "Andromeda is moving toward the Milky Way and will eventually merge with it far in the future. In wide-field images, its bright core, dust lanes, and satellite galaxies can be seen.",
  },
  {
    id: "veil",
    title: "The Veil Nebula",
    catalog: "NGC 6960 / NGC 6992",
    category: "Supernova Remnant",
    constellation: "Cygnus",
    season: "Summer",
    distance: "About 2,400 light-years",
    imageUrl: "https://images.unsplash.com/photo-1537420327992-d6e192287183?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1537420327992-d6e192287183?q=80&w=800&auto=format&fit=crop",
    caption: "Filaments of gas from a massive star that exploded thousands of years ago.",
    details:
      "The Veil Nebula is the expanding debris field of a supernova. Narrowband imaging highlights ionized oxygen and hydrogen structures, showing the shockwave moving through interstellar gas.",
  },
  {
    id: "m101",
    title: "The Pinwheel Galaxy",
    catalog: "M101",
    category: "Spiral Galaxy",
    constellation: "Ursa Major",
    season: "Spring",
    distance: "About 21 million light-years",
    imageUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?q=80&w=800&auto=format&fit=crop",
    caption: "A face-on spiral galaxy with sweeping arms rich in star-forming regions.",
    details:
      "M101 is a large spiral galaxy whose open structure makes it a favorite astrophotography target. Pink hydrogen regions trace active star formation along the arms.",
  },
  {
    id: "m57",
    title: "The Ring Nebula",
    catalog: "M57",
    category: "Planetary Nebula",
    constellation: "Lyra",
    season: "Summer",
    distance: "About 2,000 light-years",
    imageUrl: "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1502134249126-9f3755a50d78?q=80&w=800&auto=format&fit=crop",
    caption: "A glowing shell of gas shed by a dying Sun-like star.",
    details:
      "Planetary nebulae are not related to planets. The name comes from their small, round telescopic appearance. M57 shows what may happen when stars like the Sun reach the end of their lives.",
  },
  {
    id: "ngc7000",
    title: "The North America Nebula",
    catalog: "NGC 7000",
    category: "Emission Nebula",
    constellation: "Cygnus",
    season: "Summer",
    distance: "About 2,600 light-years",
    imageUrl: "https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?q=80&w=2400&auto=format&fit=crop",
    thumbUrl: "https://images.unsplash.com/photo-1475274047050-1d0c0975c63e?q=80&w=800&auto=format&fit=crop",
    caption: "A large hydrogen cloud whose outline resembles the continent of North America.",
    details:
      "This region is best seen in wide-field astrophotography. Dark dust clouds create the apparent coastline and Gulf of Mexico shape in the nebula.",
  },
];

function mapImmichAssetToPhoto(asset, config = getImmichConfig()) {
  const exif = asset.exifInfo || {};
  const titleFromFilename = asset.originalFileName
    ? asset.originalFileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ")
    : "Untitled photograph";

  return {
    id: asset.id,
    title: asset.description || titleFromFilename,
    catalog: asset.originalFileName || "Immich asset",
    category: asset.type === "VIDEO" ? "Video" : "Astrophotography",
    constellation: asset.city || asset.state || "Uncataloged",
    season: asset.fileCreatedAt ? new Date(asset.fileCreatedAt).toLocaleString(undefined, { month: "long" }) : "Unspecified",
    distance: exif.lensModel || exif.make || "Metadata unavailable",
    imageUrl: assetImageUrl(asset.id, "preview", config),
    thumbUrl: assetImageUrl(asset.id, "thumbnail", config),
    caption: asset.description || "Astrophotography image imported from Immich.",
    details:
      [
        asset.originalFileName ? `Filename: ${asset.originalFileName}` : null,
        asset.fileCreatedAt ? `Captured: ${new Date(asset.fileCreatedAt).toLocaleString()}` : null,
        exif.make || exif.model ? `Camera: ${[exif.make, exif.model].filter(Boolean).join(" ")}` : null,
        exif.lensModel ? `Lens/telescope: ${exif.lensModel}` : null,
      ]
        .filter(Boolean)
        .join(" • ") || "Additional Immich metadata can be mapped here as the collection metadata is refined.",
    source: "immich",
  };
}

function explainFetchFailure(error, config) {
  const message = error instanceof Error ? error.message : String(error || "Unknown fetch error");

  if (message.toLowerCase().includes("failed to fetch")) {
    return `Browser fetch to ${config.baseUrl} was blocked or failed before a response was readable. Since the browser can open Immich directly, this is most likely CORS, private-network access, or certificate trust from the app preview origin. Add CORS headers in Caddy or run the kiosk from the same HTTPS origin as Immich.`;
  }

  return message;
}

async function verifyImmichConnection(config, signal) {
  try {
    const response = await fetch(immichApiUrl(config, "server/ping"), { method: "GET", signal, mode: "cors" });
    if (!response.ok) {
      return { ok: false, message: `Immich server reachable, but /api/server/ping failed (${response.status}). Trying authenticated asset search next.` };
    }
    return { ok: true, message: "Immich server reachable." };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error
          ? explainFetchFailure(error, config)
          : `Cannot reach Immich server at ${config.baseUrl}.`,
    };
  }
}

async function fetchImmichAssets({ page = 1, size = IMMICH_SEARCH_PAGE_SIZE, signal, config = getImmichConfig() } = {}) {
  if (!config.apiKey) {
    throw new Error(`Missing Immich API key. Open Setup and paste a read-only Immich API key for ${config.baseUrl}.`);
  }

  let response;
  try {
    response = await fetch(immichApiUrl(config, "search/metadata"), {
      method: "POST",
    signal,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "x-api-key": config.apiKey,
    },
      body: JSON.stringify({ page, size, type: "IMAGE", isArchived: false, isTrashed: false }),
    });
  } catch (error) {
    throw new Error(explainFetchFailure(error, config));
  }

  if (!response.ok) {
    throw new Error(`Immich request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const items = Array.isArray(data?.assets?.items) ? data.assets.items : Array.isArray(data?.items) ? data.items : [];
  const total = data?.assets?.total ?? data?.total ?? items.length;
  return { items: items.map((item) => mapImmichAssetToPhoto(item, config)), total };
}

const sortOptions = [
  { value: "title", label: "Title" },
  { value: "catalog", label: "Catalog" },
  { value: "constellation", label: "Constellation" },
  { value: "category", label: "Object type" },
  { value: "season", label: "Season" },
];

const fallbackCollections = [
  { label: "All", field: null, value: "All" },
  { label: "Galaxies", field: "category", value: "Spiral Galaxy" },
  { label: "Nebulae", field: "category", value: "Emission Nebula" },
  { label: "Summer sky", field: "season", value: "Summer" },
  { label: "Winter sky", field: "season", value: "Winter" },
];

function normalize(value) {
  return String(value ?? "").toLowerCase();
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function useIdleReset(callback, delayMs = 120000) {
  useEffect(() => {
    let timer;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(callback, delayMs);
    };

    reset();
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    window.addEventListener("touchstart", reset);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
      window.removeEventListener("touchstart", reset);
    };
  }, [callback, delayMs]);
}

export default function AstrophotographyKioskPage() {
  const initialConfig = getImmichConfig();
  const [photos, setPhotos] = useState(fallbackPhotos);
  const [selectedId, setSelectedId] = useState(fallbackPhotos[0].id);
  const [immichBaseUrl, setImmichBaseUrl] = useState(initialConfig.baseUrl);
  const [immichApiKey, setImmichApiKey] = useState(initialConfig.apiKey);
  const [loadState, setLoadState] = useState(initialConfig.apiKey ? "idle" : "fallback");
  const [loadMessage, setLoadMessage] = useState(
    initialConfig.apiKey
      ? "Immich is configured. Use Setup to test or reload."
      : "Preview is using fallback demo images. Open Setup to add an Immich API key."
  );
  const [query, setQuery] = useState("");
  const [collection, setCollection] = useState("All");
  const [sortBy, setSortBy] = useState("title");
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [showDetails, setShowDetails] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [isFullscreenUi, setIsFullscreenUi] = useState(false);
  const imageStageRef = useRef(null);
  const itemsPerPage = 12;

  const selected = photos.find((p) => p.id === selectedId) || photos[0] || fallbackPhotos[0];

  const collections = useMemo(() => {
    const dynamic = Array.from(new Set(photos.map((p) => p.category).filter(Boolean))).map((category) => ({
      label: category,
      field: "category",
      value: category,
    }));
    return photos === fallbackPhotos ? fallbackCollections : [{ label: "All", field: null, value: "All" }, ...dynamic];
  }, [photos]);

  const loadImmichCollection = useCallback(async () => {
    const controller = new AbortController();
    const config = { baseUrl: normalizeBaseUrl(immichBaseUrl), apiKey: immichApiKey.trim() };
    saveImmichConfig(config);
    setLoadState("loading");
    setLoadMessage(`Connecting to Immich at ${config.baseUrl}...`);

    try {
      const pingResult = await verifyImmichConnection(config, controller.signal);
      setLoadMessage(`${pingResult.message} Loading image catalog...`);

      const firstPage = await fetchImmichAssets({ page: 1, signal: controller.signal, config });
      const allItems = [...firstPage.items];
      const totalPages = Math.ceil(firstPage.total / IMMICH_SEARCH_PAGE_SIZE);
      const pagesToLoad = Math.min(totalPages, 10);

      for (let pageNumber = 2; pageNumber <= pagesToLoad; pageNumber += 1) {
        const nextPage = await fetchImmichAssets({ page: pageNumber, signal: controller.signal, config });
        allItems.push(...nextPage.items);
      }

      const uniqueItems = Array.from(new Map(allItems.map((item) => [item.id, item])).values());
      if (uniqueItems.length === 0) {
        throw new Error("Immich responded, but no image assets were returned.");
      }

      setPhotos(uniqueItems);
      setSelectedId(uniqueItems[0].id);
      setLoadState("ready");
      setLoadMessage(`Loaded ${uniqueItems.length}${firstPage.total > uniqueItems.length ? ` of ${firstPage.total}` : ""} Immich images.`);
      setSetupOpen(false);
    } catch (error) {
      setLoadState("fallback");
      setLoadMessage(error instanceof Error ? error.message : "Unable to reach Immich. Showing fallback images.");
      setPhotos(fallbackPhotos);
      setSelectedId(fallbackPhotos[0].id);
    }

    return () => controller.abort();
  }, [immichApiKey, immichBaseUrl]);

  const filteredPhotos = useMemo(() => {
    const q = normalize(query.trim());
    const activeCollection = collections.find((c) => c.label === collection) || collections[0];

    return photos
      .filter((p) => {
        const matchesCollection = !activeCollection.field || p[activeCollection.field] === activeCollection.value;
        const searchableText = [p.title, p.catalog, p.category, p.constellation, p.season, p.distance, p.caption]
          .map(normalize)
          .join(" ");
        return matchesCollection && (!q || searchableText.includes(q));
      })
      .sort((a, b) => normalize(a[sortBy]).localeCompare(normalize(b[sortBy])));
  }, [photos, query, collection, sortBy, collections]);

  const totalPages = Math.max(1, Math.ceil(filteredPhotos.length / itemsPerPage));
  const safePage = clamp(page, 1, totalPages);
  const pageStart = (safePage - 1) * itemsPerPage;
  const pagedPhotos = filteredPhotos.slice(pageStart, pageStart + itemsPerPage);

  const relatedPhotos = useMemo(() => {
    return photos
      .filter((p) => p.id !== selected.id && (p.category === selected.category || p.season === selected.season))
      .slice(0, 3);
  }, [photos, selected]);

  useEffect(() => {
    setPage(1);
  }, [query, collection, sortBy]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setGalleryOpen(false);
        setSetupOpen(false);
      }
      if (event.key === "+" || event.key === "=") setZoom((z) => clamp(Number((z + 0.25).toFixed(2)), 1, 5));
      if (event.key === "-" || event.key === "_") setZoom((z) => clamp(Number((z - 0.25).toFixed(2)), 1, 5));
      if (event.key === "0") resetView();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useIdleReset(() => {
    setSelectedId((photos[0] || fallbackPhotos[0]).id);
    setQuery("");
    setCollection("All");
    setSortBy("title");
    setGalleryOpen(false);
    setSetupOpen(false);
    setShowDetails(true);
    resetView();
  });

  function resetView() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  function selectPhoto(id) {
    setSelectedId(id);
    resetView();
    setGalleryOpen(false);
  }

  function zoomBy(delta) {
    setZoom((z) => clamp(Number((z + delta).toFixed(2)), 1, 5));
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreenUi(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreenUi(false);
      }
    } catch {
      setIsFullscreenUi((v) => !v);
    }
  }

  function onImagePointerDown(e) {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const start = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
    const move = (ev) => setPan({ x: start.panX + ev.clientX - start.x, y: start.panY + ev.clientY - start.y });
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  const statusClass = loadState === "ready" ? "text-emerald-300" : loadState === "loading" ? "text-sky-300" : "text-amber-300";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 overflow-hidden select-none">
      <header className="h-20 px-8 flex items-center justify-between border-b border-white/10 bg-slate-950/95">
        <button onClick={() => setGalleryOpen(false)} className="text-left">
          <h1 className="text-3xl font-semibold tracking-tight">Deep Sky Gallery</h1>
          <p className="text-sm text-slate-400">Interactive astrophotography exhibit</p>
        </button>
        <div className="flex items-center gap-3">
          <Button size="lg" variant="secondary" onClick={() => setGalleryOpen(true)} className="rounded-2xl">
            <Grid2X2 className="w-5 h-5 mr-2" /> Browse Gallery
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setSetupOpen(true)} className="rounded-2xl">
            <SlidersHorizontal className="w-5 h-5 mr-2" /> Setup
          </Button>
          <Button size="lg" variant="secondary" onClick={toggleFullscreen} className="rounded-2xl">
            {isFullscreenUi ? <Minimize2 className="w-5 h-5 mr-2" /> : <Maximize2 className="w-5 h-5 mr-2" />}
            Full Screen
          </Button>
          <div className="hidden xl:flex items-center gap-3 text-slate-400 text-sm rounded-2xl bg-white/5 px-4 py-3">
            <Lock className="w-4 h-4" />
            <span>{loadState === "ready" ? "Immich connected" : "Read-only kiosk mode"}</span>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-[1fr_420px] h-[calc(100vh-5rem)]">
        <section ref={imageStageRef} className="relative bg-black overflow-hidden flex items-center justify-center">
          <div key={selected.id} className="absolute inset-0 flex items-center justify-center touch-none" onPointerDown={onImagePointerDown}>
            <img
              src={selected.imageUrl}
              alt={selected.title}
              className="max-w-none max-h-none rounded-xl shadow-2xl cursor-grab active:cursor-grabbing"
              style={{ width: "82%", transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transition: "transform 80ms linear" }}
              draggable={false}
            />
          </div>

          <div className="absolute left-6 top-6 bg-slate-950/80 backdrop-blur rounded-2xl px-5 py-4 border border-white/10 shadow-2xl max-w-xl">
            <div className="text-sm uppercase tracking-widest text-slate-500">Now viewing</div>
            <div className="text-2xl font-semibold">{selected.title}</div>
            <div className="text-slate-400">{selected.catalog} • {selected.category} • {selected.constellation}</div>
          </div>

          <div className="absolute left-6 bottom-6 flex flex-wrap gap-3 bg-slate-950/80 backdrop-blur rounded-2xl p-3 border border-white/10 shadow-2xl">
            <Button size="lg" variant="secondary" onClick={() => setGalleryOpen(true)} className="rounded-2xl">
              <Grid2X2 className="w-5 h-5 mr-2" /> Gallery
            </Button>
            <Button size="lg" variant="secondary" onClick={() => zoomBy(0.25)} className="rounded-2xl">
              <ZoomIn className="w-5 h-5 mr-2" /> Zoom In
            </Button>
            <Button size="lg" variant="secondary" onClick={() => zoomBy(-0.25)} className="rounded-2xl">
              <ZoomOut className="w-5 h-5 mr-2" /> Zoom Out
            </Button>
            <Button size="lg" variant="secondary" onClick={resetView} className="rounded-2xl">
              <RotateCcw className="w-5 h-5 mr-2" /> Reset
            </Button>
          </div>

          <div className="absolute right-6 bottom-6 bg-slate-950/80 backdrop-blur rounded-2xl px-4 py-3 border border-white/10 text-sm text-slate-300 max-w-md">
            <div>Zoom: {Math.round(zoom * 100)}%</div>
            <div className={statusClass}>{loadMessage}</div>
          </div>
        </section>

        <aside className="border-l border-white/10 bg-slate-900/80 p-6 overflow-y-auto">
          <Card className="bg-slate-950/70 border-white/10 text-slate-100 rounded-2xl shadow-xl">
            <CardContent className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm uppercase tracking-widest text-slate-500">{selected.catalog}</div>
                  <h2 className="text-3xl font-semibold leading-tight mt-1">{selected.title}</h2>
                </div>
                <Button variant="secondary" size="icon" onClick={() => setShowDetails((v) => !v)} className="rounded-2xl">
                  <Info className="w-5 h-5" />
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Fact label="Object type" value={selected.category} icon={<Star className="w-4 h-4" />} />
                <Fact label="Constellation" value={selected.constellation} icon={<MapPin className="w-4 h-4" />} />
                <Fact label="Best season" value={selected.season} />
                <Fact label="Distance" value={selected.distance} />
              </div>

              <div className="rounded-2xl bg-white/5 p-4 border border-white/10">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <ImageIcon className="w-4 h-4" />
                  <span className="text-sm">About this photograph</span>
                </div>
                <p className="text-lg leading-relaxed">{selected.caption}</p>
              </div>

              {showDetails && <div className="text-slate-300 leading-relaxed text-base">{selected.details}</div>}
            </CardContent>
          </Card>

          <div className="mt-5 rounded-2xl bg-slate-950/60 border border-white/10 p-4 text-sm text-slate-400">
            <div className="flex items-center gap-2 text-slate-300 mb-2">
              <MousePointerClick className="w-4 h-4" />
              Visitor controls
            </div>
            Visitors can browse, search, and pan/zoom images. Upload, delete, admin, file-system, and system access are intentionally absent from this interface. Immich is used as a read-only image source.
          </div>

          {relatedPhotos.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm uppercase tracking-widest text-slate-500 mb-3">Related views</h3>
              <div className="space-y-3">
                {relatedPhotos.map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => selectPhoto(photo.id)}
                    className="w-full flex gap-3 rounded-2xl bg-slate-950/60 border border-white/10 p-3 text-left hover:bg-white/10 transition"
                  >
                    <img src={photo.thumbUrl} alt="" className="w-20 h-16 object-cover rounded-xl bg-slate-800" draggable={false} />
                    <div>
                      <div className="font-semibold">{photo.title}</div>
                      <div className="text-sm text-slate-400">{photo.catalog} • {photo.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </main>

      {setupOpen && (
        <div className="fixed inset-0 z-[60] bg-slate-950/90 backdrop-blur-xl p-8 flex items-center justify-center">
          <Card className="w-full max-w-3xl bg-slate-900 border-white/10 text-slate-100 rounded-3xl shadow-2xl">
            <CardContent className="p-8 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-3xl font-semibold">Immich Setup</h2>
                  <p className="text-slate-400 mt-2">
                    Preview renders with demo images. To load your live Immich images, enter the server URL and a read-only API key, then test the connection.
                  </p>
                </div>
                <Button variant="secondary" size="icon" onClick={() => setSetupOpen(false)} className="rounded-2xl">
                  <X className="w-5 h-5" />
                </Button>
              </div>

              <div className="space-y-4">
                <label className="block">
                  <div className="text-sm uppercase tracking-widest text-slate-500 mb-2">Immich server URL</div>
                  <input
                    value={immichBaseUrl}
                    onChange={(e) => setImmichBaseUrl(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-white/10 px-4 py-4 outline-none focus:ring-2 focus:ring-white/30 text-lg"
                    placeholder="/immich"
                  />
                </label>

                <label className="block">
                  <div className="text-sm uppercase tracking-widest text-slate-500 mb-2">Immich API key</div>
                  <input
                    value={immichApiKey}
                    onChange={(e) => setImmichApiKey(e.target.value)}
                    className="w-full rounded-2xl bg-slate-950 border border-white/10 px-4 py-4 outline-none focus:ring-2 focus:ring-white/30 text-lg"
                    placeholder="Paste a read-only Immich API key here"
                    type="password"
                  />
                </label>
              </div>

              <div className="rounded-2xl bg-slate-950 border border-white/10 p-4 space-y-2 text-sm">
                <div><span className="text-slate-500">Effective URL:</span> {normalizeBaseUrl(immichBaseUrl)}</div>
                <div><span className="text-slate-500">API key:</span> {immichApiKey ? "Configured" : "Not configured"}</div>
                <div className={statusClass}>{loadMessage}</div>
              </div>

              <div className="flex justify-end gap-3">
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    setImmichBaseUrl(DEFAULT_IMMICH_BASE_URL);
                    setImmichApiKey("");
                    saveImmichConfig({ baseUrl: DEFAULT_IMMICH_BASE_URL, apiKey: "" });
                    setPhotos(fallbackPhotos);
                    setSelectedId(fallbackPhotos[0].id);
                    setLoadState("fallback");
                    setLoadMessage("Immich setup cleared. Showing fallback demo images.");
                  }}
                  className="rounded-2xl"
                >
                  Clear
                </Button>
                <Button size="lg" onClick={loadImmichCollection} className="rounded-2xl">
                  Test and Load Immich
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-xl p-8">
          <div className="h-full flex flex-col gap-5">
            <div className="flex items-center justify-between gap-5">
              <div>
                <h2 className="text-4xl font-semibold">Browse the Collection</h2>
                <p className="text-slate-400 mt-1">Search, filter, sort, and select a photograph to explore.</p>
              </div>
              <div className="flex gap-3">
                <Button
                  size="lg"
                  variant="secondary"
                  onClick={() => {
                    setQuery("");
                    setCollection("All");
                    setSortBy("title");
                  }}
                  className="rounded-2xl"
                >
                  <Home className="w-5 h-5 mr-2" /> Reset Browse
                </Button>
                <Button size="lg" variant="secondary" onClick={() => setGalleryOpen(false)} className="rounded-2xl">
                  <X className="w-5 h-5 mr-2" /> Close
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-[1fr_auto_auto] gap-4 items-center">
              <div className="relative">
                <Search className="absolute left-4 top-4 w-6 h-6 text-slate-500" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by object, catalog number, constellation, season, or type..."
                  className="w-full rounded-2xl bg-slate-900 border border-white/10 py-4 pl-14 pr-4 outline-none focus:ring-2 focus:ring-white/30 text-xl"
                  autoFocus
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-2xl bg-slate-900 border border-white/10 px-4 py-4 outline-none text-lg"
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>Sort: {option.label}</option>
                ))}
              </select>

              <div className="flex items-center gap-2 rounded-2xl bg-slate-900 border border-white/10 px-4 py-4">
                <SlidersHorizontal className="w-5 h-5 text-slate-500" />
                <span className="text-slate-400 whitespace-nowrap">{filteredPhotos.length} results • page {safePage} of {totalPages}</span>
              </div>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1">
              {collections.map((item) => (
                <Button
                  key={item.label}
                  size="lg"
                  variant={collection === item.label ? "default" : "secondary"}
                  onClick={() => setCollection(item.label)}
                  className="rounded-2xl whitespace-nowrap"
                >
                  {item.label}
                </Button>
              ))}
            </div>

            {filteredPhotos.length === 0 ? (
              <div className="flex-1 rounded-3xl border border-white/10 bg-slate-900/70 flex items-center justify-center text-center">
                <div>
                  <div className="text-3xl font-semibold">No matching photographs</div>
                  <div className="text-slate-400 mt-2">Try a different search term or collection.</div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-5 overflow-y-auto pr-2 pb-8 min-h-0">
                {pagedPhotos.map((photo) => (
                  <button
                    key={photo.id}
                    onClick={() => selectPhoto(photo.id)}
                    className={`text-left rounded-3xl overflow-hidden border transition shadow-xl bg-slate-900 hover:scale-[1.015] focus:outline-none focus:ring-2 focus:ring-white/40 ${selected.id === photo.id ? "border-white/60" : "border-white/10"}`}
                  >
                    <div className="h-48 bg-slate-800 overflow-hidden">
                      <img src={photo.thumbUrl || photo.imageUrl} alt="" className="w-full h-full object-cover" draggable={false} loading="lazy" />
                    </div>
                    <div className="p-4">
                      <div className="font-semibold text-xl leading-tight">{photo.title}</div>
                      <div className="text-sm text-slate-400 mt-1">{photo.catalog} • {photo.constellation}</div>
                      <div className="flex gap-2 mt-3 flex-wrap">
                        <Badge>{photo.category}</Badge>
                        <Badge>{photo.season}</Badge>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-white/10 pt-4">
              <Button size="lg" variant="secondary" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage <= 1} className="rounded-2xl">
                <ChevronLeft className="w-5 h-5 mr-2" /> Previous
              </Button>

              <div className="text-center">
                <div className="text-xl font-semibold">Page {safePage} of {totalPages}</div>
                <div className="text-sm text-slate-400">
                  Showing {filteredPhotos.length === 0 ? 0 : pageStart + 1}–{Math.min(pageStart + itemsPerPage, filteredPhotos.length)} of {filteredPhotos.length}
                </div>
              </div>

              <Button size="lg" variant="secondary" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage >= totalPages} className="rounded-2xl">
                Next <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Fact({ label, value, icon }) {
  return (
    <div className="rounded-2xl bg-white/5 p-3">
      <div className="text-slate-500 flex items-center gap-2">
        {icon}
        {label}
      </div>
      <div className="font-medium mt-1">{value}</div>
    </div>
  );
}

function Badge({ children }) {
  return <span className="text-xs text-slate-300 bg-white/10 rounded-full px-3 py-1">{children}</span>;
}
