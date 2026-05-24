const canvas = document.querySelector("#terrainCanvas");
const ctx = canvas.getContext("2d");
const planCanvas = document.querySelector("#planCanvas");
const planCtx = planCanvas.getContext("2d");
const sectionCanvas = document.querySelector("#sectionCanvas");
const sectionCtx = sectionCanvas.getContext("2d");
const workspaceEl = document.querySelector(".workspace");

const world = {
  minX: 20,
  maxX: 110,
  minY: 0,
  maxY: 95,
};

const controls = {
  source: document.querySelector("#sourceFilter"),
  size: document.querySelector("#sizeFilter"),
  shape: document.querySelector("#shapeFilter"),
  contours: document.querySelector("#toggleContours"),
  slope: document.querySelector("#toggleSlope"),
  valley: document.querySelector("#toggleValley"),
  paths: document.querySelector("#togglePaths"),
  play: document.querySelector("#playButton"),
  speed: document.querySelector("#speedSlider"),
  terrainFile: document.querySelector("#terrainFileInput"),
  renderMode: document.querySelector("#terrainRenderMode"),
  resolutionMode: document.querySelector("#resolutionMode"),
  terrainType: document.querySelector("#terrainType"),
  surfacePreset: document.querySelector("#surfacePreset"),
  surfaceDrawMode: document.querySelector("#surfaceDrawMode"),
  surfaceOverlay: document.querySelector("#toggleSurfaceOverlay"),
  sectionLine: document.querySelector("#toggleSectionLine"),
  planRenderMode: document.querySelector("#planRenderMode"),
  friction: document.querySelector("#frictionInput"),
  rolling: document.querySelector("#rollingInput"),
  restitution: document.querySelector("#restitutionInput"),
  roughness: document.querySelector("#roughnessInput"),
  rockWidth: document.querySelector("#rockWidthInput"),
  rockLength: document.querySelector("#rockLengthInput"),
  rockHeight: document.querySelector("#rockHeightInput"),
  density: document.querySelector("#densityInput"),
  rockWeight: document.querySelector("#rockWeightInput"),
  rockShape: document.querySelector("#rockShapeInput"),
  rockBatch: document.querySelector("#rockBatchMode"),
  toolPoint: document.querySelector("#toolPoint"),
  toolRange: document.querySelector("#toolRange"),
  toolMeasure: document.querySelector("#toolMeasure"),
  finishRange: document.querySelector("#finishRangeButton"),
  deleteSelectedSource: document.querySelector("#deleteSelectedSourceButton"),
  coordX: document.querySelector("#coordXInput"),
  coordY: document.querySelector("#coordYInput"),
  sourceName: document.querySelector("#sourceNameInput"),
  coordAdd: document.querySelector("#coordAddButton"),
  rangeSpacing: document.querySelector("#rangeSpacingInput"),
  rangePointCount: document.querySelector("#rangePointCountInput"),
  clearSources: document.querySelector("#clearSourcesButton"),
  iterationPreset: document.querySelector("#iterationPreset"),
  valleyEffect: document.querySelector("#toggleValleyEffect"),
  runAnalysis: document.querySelector("#runAnalysisButton"),
  exportPng: document.querySelector("#exportPngButton"),
  exportSvg: document.querySelector("#exportSvgButton"),
  exportExcel: document.querySelector("#exportExcelButton"),
  exportPdf: document.querySelector("#exportPdfButton"),
};

const metrics = {
  status: document.querySelector("#statusText"),
  count: document.querySelector("#countMetric"),
  mean: document.querySelector("#meanMetric"),
  max: document.querySelector("#maxMetric"),
  valley: document.querySelector("#valleyMetric"),
  area: document.querySelector("#areaMetric"),
  reasons: document.querySelector("#reasonList"),
  selection: document.querySelector("#selectionText"),
  terrainInfo: document.querySelector("#terrainFileInfo"),
  sourceList: document.querySelector("#sourceList"),
  toolHint: document.querySelector("#toolHint"),
  measureText: document.querySelector("#measureText"),
  resultDetail: document.querySelector("#resultDetailPanel"),
  resultTitle: document.querySelector("#resultDetailTitle"),
  resultTable: document.querySelector("#resultTable"),
  surfaceList: document.querySelector("#surfaceList"),
  menuPanelTitle: document.querySelector("#menuPanelTitle"),
  menuPanelContent: document.querySelector("#menuPanelContent"),
  sectionTabs: document.querySelector("#sectionTabs"),
  mainSplitter: document.querySelector("#mainSplitter"),
  sideSplitter: document.querySelector("#sideSplitter"),
  resultSplitter: document.querySelector("#resultSplitter"),
  progressFill: document.querySelector(".progress i"),
  progressLabel: document.querySelector(".progress b"),
};

const labels = {
  size: {
    small: "소형",
    medium: "중형",
    large: "대형",
    extra_large: "초대형",
  },
  sizeColor: {
    small: "#FFD700",      // 노란색
    medium: "#FF8C00",     // 주황색
    large: "#E60000",      // 진한 빨간색
    extra_large: "#8A2BE2" // 보라색
  },
  sizeColorName: {
    small: "노란색",
    medium: "주황색",
    large: "진한 빨간색",
    extra_large: "보라색"
  },
  shape: {
    slab: "판석형",
    oval: "타원형",
    block: "육면체형",
    irregular: "불규칙형",
  },
  shapeSymbol: {
    slab: "rect",
    oval: "circle",
    block: "diamond",
    irregular: "star"
  },
  reason: {
    low_speed: "속도 저하",
    low_slope: "완경사 정지",
    friction_stop: "마찰 우세",
    trapped_by_roughness: "요철 걸림",
    valley_floor: "곡부 완경사",
    boundary_limit: "분석 경계",
  },
  surface: {
    rock: "암반",
    soil: "토사",
    tree: "나무",
    grass: "초지",
    mixed: "복합 지면",
  },
};

const surfacePresets = {
  rock: { friction: 0.3, rolling: 0.1, restitution: 0.38, roughness: 0.24, color: "rgba(141,143,147,0.34)" },
  soil: { friction: 0.48, rolling: 0.2, restitution: 0.14, roughness: 0.4, color: "rgba(147,98,56,0.34)" },
  tree: { friction: 0.7, rolling: 0.34, restitution: 0.08, roughness: 0.78, color: "rgba(36,92,53,0.38)" },
  grass: { friction: 0.55, rolling: 0.22, restitution: 0.12, roughness: 0.46, color: "rgba(124,198,107,0.34)" },
};

const supportedTerrainExtensions = new Set([
  "tif",
  "tiff",
  "geotiff",
  "dem",
  "dtm",
  "dsm",
  "obj",
  "ply",
  "stl",
  "las",
  "laz",
  "xyz",
  "csv",
  "txt",
  "asc",
  "dxf",
  "shp",
  "gpkg",
  "xlsx",
  "xls",
]);

let sourceLocations = [];
let rangeDraft = [];
let surfaceAreas = [];
let surfaceDraft = [];
let measurePoints = [];
let areaMeasureDraft = [];
let measureLine = null;
let measureArea = null;
let allRows = [];
let filteredRows = [];
let analysisData = emptyAnalysisData();
let currentResultView = "overall";
const analysisTypeDefinitions = {
  distance: { key: "distance", action: "toggleAnalysisDistance", view: "sectionDistance", resultKind: "낙석거리 분석", label: "낙석거리 분석", options: { paths: true, stopPoints: true, stopHull: false, sectionLine: true } },
  area: { key: "area", action: "toggleAnalysisArea", view: "planArea", resultKind: "낙석범위 분석", label: "낙석범위 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  size: { key: "size", action: "toggleAnalysisSize", view: "size", resultKind: "암석크기별 분석", label: "암석크기별 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  shape: { key: "shape", action: "toggleAnalysisShape", view: "shape", resultKind: "암석형태별 분석", label: "암석형태별 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  surface: { key: "surface", action: "toggleAnalysisSurface", view: "surface", resultKind: "지면종류별 분석", label: "지면종류별 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  section: { key: "section", action: "toggleAnalysisSection", view: "sectionDistance", resultKind: "단면 분석", label: "단면 분석", options: { paths: true, stopPoints: true, stopHull: false, sectionLine: true } },
  comprehensive: { key: "comprehensive", action: "toggleAnalysisComprehensive", view: "overall", resultKind: "종합 분석", label: "종합 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
};

const resultViewDefaults = {
  overall: { key: "overall", action: "showOverallResult", view: "overall", resultKind: "전체 분석결과", label: "전체 분석결과", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  point: { key: "point", action: "showPointResults", view: "point", resultKind: "낙석지점별 분석결과", label: "낙석지점별 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  range: { key: "range", action: "showRangeResults", view: "range", resultKind: "낙석범위별 분석결과", label: "낙석범위별 분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  individual: { key: "individual", action: "showIndividualResults", view: "individual", resultKind: "개별 낙석 결과", label: "개별 낙석 결과", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  planArea: { ...analysisTypeDefinitions.area, action: "showPlanAreaResults" },
  sectionDistance: { ...analysisTypeDefinitions.distance, action: "showSectionDistanceResults" },
  size: { ...analysisTypeDefinitions.size, action: "showSizeResults" },
  shape: { ...analysisTypeDefinitions.shape, action: "showShapeResults" },
  surface: { ...analysisTypeDefinitions.surface, action: "showSurfaceResults" },
  sizeShape: { key: "sizeShape", action: "showSizeShapeResults", view: "sizeShape", resultKind: "크기·형태 복합분석", label: "크기·형태 복합분석", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true } },
  trajectory: { key: "trajectory", action: "showTrajectoryResult", view: "current", resultKind: "낙석궤적", label: "낙석궤적", options: { paths: true, stopPoints: true, stopHull: true, sectionLine: true }, detail: "3D 지형과 평면도에 낙석 이동궤적, 최종 정지점, 정지점 분포 외곽선을 표시합니다." },
  elevation: { key: "elevation", action: "showElevationResult", view: "sectionDistance", resultKind: "낙석입면도", label: "낙석입면도", options: { paths: true, stopPoints: true, stopHull: false, sectionLine: true }, detail: "단면도에 지형 단면과 정지점 분포, 최초·평균·최대 정지거리 보조선을 표시합니다." },
};
let pendingResultView = resultViewDefaults.overall;
let selectedSectionSourceId = "all";
let currentMenuContext = "파일";
let currentProjectHandle = null;
let currentProjectName = "새 프로젝트";
let projectDirty = false;
let currentAnalysisTitle = "";
let selectedRockSizes = ["small", "medium", "large", "extra_large"];
let selectedRockShapes = ["slab", "oval", "block", "irregular"];
let selectedAnalysisTypes = ["distance", "area", "size", "shape", "surface", "section", "comprehensive"];
let analysisCombinations = [];
let analysisRunning = false;
let lastAnalysisResults = null;
const sizeOrder = ["small", "medium", "large", "extra_large"];
const shapeOrder = ["slab", "oval", "block", "irregular"];
const rockSizeProperties = {
  small: { representativeDiameter: 0.8, minDiameter: 0.3, maxDiameter: 1.2, weightKg: 800, enabled: true },
  medium: { representativeDiameter: 1.8, minDiameter: 1.2, maxDiameter: 2.8, weightKg: 4200, enabled: true },
  large: { representativeDiameter: 3.5, minDiameter: 2.8, maxDiameter: 5.0, weightKg: 15000, enabled: true },
  extra_large: { representativeDiameter: 6.0, minDiameter: 5.0, maxDiameter: 9.0, weightKg: 45000, enabled: true },
};
const rockShapeProperties = {
  slab: { rolling: 0.55, friction: 1.2, restitution: 0.75, enabled: true },
  oval: { rolling: 1.25, friction: 0.75, restitution: 1.0, enabled: true },
  block: { rolling: 0.95, friction: 1.0, restitution: 0.9, enabled: true },
  irregular: { rolling: 0.75, friction: 1.25, restitution: 1.15, enabled: true },
};
const analysisState = {
  terrainLoaded: false,
  terrainData: null,
  contourData: null,
  groundTypeRegions: surfaceAreas,
  rockfallStartPoints: sourceLocations,
  rockfallStartAreas: sourceLocations,
  selectedRockSizes,
  selectedRockShapes,
  rockSizeProperties,
  rockShapeProperties,
  selectedAnalysisTypes,
  analysisResults: emptyAnalysisData(),
};
let pendingSurfaceColor = "";
let selectedObjectKey = "";
const displayOptions = {
  stopPoints: true,
  stopHull: true,
  north: true,
  scaleBar: true,
};
let terrainCache = null;
let activeTool = null;
let animationOn = false;
let animationTick = 0;
let frameHandle = null;
let terrainPreview = null;
let terrainColorCache = null;
let terrainContourCache = null;
const ZOOM_MIN_PERCENT = 25;
const ZOOM_MAX_PERCENT = 2400;
const ZOOM_STEPS = [25, 50, 75, 100, 125, 150, 200, 300, 400, 600, 800, 1000, 1200, 1600, 2000, 2400];
let terrainState = {
  fileName: "새 분석",
  fileSize: 0,
  loaded: false,
  coordinateInfo: null,
  demAnalysis: null,
  demPreview: null,
  visualMeshLOD: null,
  contourData: [],
  validAnalysisMask: null,
  filledAreaMask: null,
  cache: null,
  zoomState: {
    view1ZoomPercent: 100,
    view2ZoomPercent: 100,
    view3ZoomPercent: 100,
    minZoomPercent: ZOOM_MIN_PERCENT,
    maxZoomPercent: ZOOM_MAX_PERCENT,
  },
};
let viewScale = 1;
let viewCenter = {
  x: (world.minX + world.maxX) / 2,
  y: (world.minY + world.maxY) / 2,
};
let dragState = null;
let planDragState = null;
let sectionDragState = null;
let suppressNextClick = false;
let terrain3d = defaultTerrain3d();
let planView = defaultPlanView();
let sectionView = {
  scale: 1,
  offset: 0,
};
let projectStarted = false;

function emptyAnalysisData() {
  return {
    sourceRecords: [],
    rangeRecords: [],
    individualRows: [],
    trajectories: [],
    stopPoints: [],
    sectionLines: [],
    boundaryPolygons: [],
    measurementResults: [],
    summaries: {
      overall: emptySummary("전체"),
      byPoint: [],
      byRange: [],
      bySurface: [],
      bySize: [],
      byShape: [],
      bySizeShape: [],
      planAreas: [],
      sectionDistances: [],
      measurementResults: [],
    },
  };
}

function emptySummary(label = "") {
  return {
    label,
    count: 0,
    stoppedCount: 0,
    firstStopDistance: 0,
    meanStopDistance: 0,
    maxStopDistance: 0,
    stopSpreadDistance: 0,
    stopArea: 0,
    stopPerimeter: 0,
    hullMethod: "없음",
    minMoveDistance: 0,
    meanMoveDistance: 0,
    maxMoveDistance: 0,
    meanElevationDrop: 0,
    maxElevationDrop: 0,
    meanSlope: 0,
    maxSlope: 0,
    dominantDirection: "없음",
    majorStopReason: "없음",
    majorSurface: "없음",
    majorShape: "없음",
  };
}

function defaultSources() {
  return [
    { name: "A", x: 40, y: 8, type: "point" },
    { name: "B", x: 75, y: 8, type: "point" },
  ];
}

function numberFormat(value, digits = 1) {
  return Number(value).toLocaleString("ko-KR", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function ensureSourceMetadata(source, index = 0) {
  if (!source.id) {
    source.id = source.type === "range" ? `R${index + 1}` : `P${index + 1}`;
  }
  if (!source.name) source.name = source.id;
  if (!source.sectionId) source.sectionId = `S-${source.id}`;
  if (source.type === "range" && source.vertices?.length >= 3) {
    const c = centroid(source.vertices);
    source.x = Number.isFinite(source.x) ? source.x : c.x;
    source.y = Number.isFinite(source.y) ? source.y : c.y;
    source.area = polygonArea(source.vertices.map((point) => [point.x, point.y]));
    source.pointCount = Math.max(1, Math.round(Number(source.pointCount || controls.rangePointCount?.value || 20)));
    source.spacing = Math.max(0.5, Number(source.spacing || controls.rangeSpacing?.value || 5));
  }
  return source;
}

function normalizeSourceMetadata() {
  sourceLocations.forEach((source, index) => ensureSourceMetadata(source, index));
}

function sourceCenter(source) {
  if (source?.type === "range" && source.vertices?.length >= 3) return centroid(source.vertices);
  return { x: source?.x ?? (world.minX + world.maxX) / 2, y: source?.y ?? world.minY };
}

function currentRockConfig() {
  const width = safeNumber(controls.rockWidth.value);
  const length = safeNumber(controls.rockLength.value);
  const height = safeNumber(controls.rockHeight.value);
  const massTon = safeNumber(controls.rockWeight.value);
  return {
    shape: controls.rockShape.value,
    width,
    length,
    height,
    massTon,
  };
}


function syncAnalysisState() {
  analysisState.terrainLoaded = Boolean(terrainPreview);
  analysisState.terrainData = terrainPreview;
  analysisState.contourData = terrainContourCache;
  analysisState.groundTypeRegions = surfaceAreas;
  analysisState.rockfallStartPoints = sourceLocations.filter((source) => source.type !== "range");
  analysisState.rockfallStartAreas = sourceLocations.filter((source) => source.type === "range");
  analysisState.selectedRockSizes = selectedRockSizes;
  analysisState.selectedRockShapes = selectedRockShapes;
  analysisState.selectedAnalysisTypes = selectedAnalysisTypes;
  analysisState.analysisResults = analysisData;
}

function selectedCheckboxValues(selector, fallback) {
  const panelBoxes = metrics.menuPanelContent ? Array.from(metrics.menuPanelContent.querySelectorAll(selector)) : [];
  const boxes = panelBoxes.length ? panelBoxes : Array.from(document.querySelectorAll(selector));
  if (!boxes.length) return [...fallback];
  const values = [...new Set(boxes.filter((box) => box.checked).map((box) => box.value))];
  return values.length ? values : [];
}

function syncRockSelectionsFromUi() {
  selectedRockSizes = selectedCheckboxValues(".rock-size-check", selectedRockSizes);
  selectedRockShapes = selectedCheckboxValues(".rock-shape-check", selectedRockShapes);
  sizeOrder.forEach((size) => (rockSizeProperties[size].enabled = selectedRockSizes.includes(size)));
  shapeOrder.forEach((shape) => (rockShapeProperties[shape].enabled = selectedRockShapes.includes(shape)));
  syncAnalysisState();
  return { sizes: selectedRockSizes, shapes: selectedRockShapes };
}

function setRockCheckboxStates() {
  document.querySelectorAll(".rock-size-check").forEach((box) => (box.checked = selectedRockSizes.includes(box.value)));
  document.querySelectorAll(".rock-shape-check").forEach((box) => (box.checked = selectedRockShapes.includes(box.value)));
}

function buildAnalysisCombinations() {
  syncRockSelectionsFromUi();
  analysisCombinations = selectedRockSizes.flatMap((size) => selectedRockShapes.map((shape) => ({ size, shape })));
  syncAnalysisState();
  return analysisCombinations;
}

function analysisCombinationSummaryHtml() {
  const combos = analysisCombinations.length ? analysisCombinations : buildAnalysisCombinations();
  if (!combos.length) return "<p class=\"panel-note\">선택된 암석크기 또는 암석형태가 없습니다.</p>";
  return `<table><thead><tr><th>번호</th><th>암석크기</th><th>암석형태</th><th>직경</th><th>중량</th><th>지면조건</th><th>상태</th></tr></thead><tbody>${combos
    .map((combo, index) => {
      const prop = rockSizeProperties[combo.size];
      const groundLabel = surfaceAreas.length ? `${surfaceAreas.length}개 구역` : labels.surface[controls.surfacePreset.value];
      return `<tr><td>${index + 1}</td><td>${labels.size[combo.size]}</td><td>${labels.shape[combo.shape]}</td><td>${numberFormat(prop.representativeDiameter, 2)}m</td><td>${numberFormat(prop.weightKg, 0)}kg</td><td>${escapeHtml(groundLabel)}</td><td>적용</td></tr>`;
    })
    .join("")}</tbody></table>`;
}

function analysisTypeCheckboxesHtml() {
  return Object.entries(analysisTypeDefinitions)
    .map(([key, definition]) => `<label class="check-line"><input type="checkbox" class="analysis-type-check" value="${key}" ${selectedAnalysisTypes.includes(key) ? "checked" : ""} />${definition.label}</label>`)
    .join("");
}

function rockSelectionCheckboxesHtml() {
  const sizeHtml = sizeOrder.map((size) => `<label class="check-line"><input type="checkbox" class="rock-size-check" value="${size}" ${selectedRockSizes.includes(size) ? "checked" : ""} />${labels.size[size]}</label>`).join("");
  const shapeHtml = shapeOrder.map((shape) => `<label class="check-line"><input type="checkbox" class="rock-shape-check" value="${shape}" ${selectedRockShapes.includes(shape) ? "checked" : ""} />${labels.shape[shape]}</label>`).join("");
  return `<p class="mini-label">암석크기</p><div class="check-grid">${sizeHtml}</div><p class="mini-label">암석형태</p><div class="check-grid">${shapeHtml}</div>`;
}

function rockPropertiesTableHtml() {
  return `<table><thead><tr><th>암석 구분</th><th>대표 직경(m)</th><th>최소</th><th>최대</th><th>중량(kg)</th><th>사용</th></tr></thead><tbody>${sizeOrder
    .map((size) => {
      const prop = rockSizeProperties[size];
      return `<tr><td>${labels.size[size]}</td><td><input type="number" class="rock-size-property" data-rock-size="${size}" data-field="representativeDiameter" min="0.1" step="0.1" value="${prop.representativeDiameter}" /></td><td><input type="number" class="rock-size-property" data-rock-size="${size}" data-field="minDiameter" min="0.1" step="0.1" value="${prop.minDiameter}" /></td><td><input type="number" class="rock-size-property" data-rock-size="${size}" data-field="maxDiameter" min="0.1" step="0.1" value="${prop.maxDiameter}" /></td><td><input type="number" class="rock-size-property" data-rock-size="${size}" data-field="weightKg" min="1" step="10" value="${prop.weightKg}" /></td><td>${selectedRockSizes.includes(size) ? "사용" : "제외"}</td></tr>`;
    })
    .join("")}</tbody></table>`;
}

function surfaceRegionTableHtml() {
  if (!surfaceAreas.length) return "<p class=\"panel-note\">아직 지정된 지면종류 범위가 없습니다.</p>";
  return `<table><thead><tr><th>번호</th><th>지면 종류</th><th>면적</th><th>상태</th></tr></thead><tbody>${surfaceAreas
    .map((area, index) => `<tr><td>${index + 1}</td><td>${escapeHtml(labels.surface[area.surface] || area.type || area.surface || "지면")}</td><td>${formatArea(area.area || polygonArea((area.vertices || []).map((point) => [point.x, point.y])))}</td><td>${area.activeForAnalysis === false ? "분석 제외" : "분석 반영"}</td></tr>`)
    .join("")}</tbody></table>`;
}

function recordMeasurement(type, value, unit) {
  const row = { type, value, unit, createdAt: new Date().toISOString() };
  analysisData.measurementResults = [...(analysisData.measurementResults || []), row];
  analysisData.summaries.measurementResults = analysisData.measurementResults;
  return row;
}
function measurementResultsHtml() {
  const rows = analysisData.measurementResults || [];
  if (!rows.length) return "<p class=\"panel-note\">저장된 측정값이 없습니다.</p>";
  return `<table><thead><tr><th>측정 종류</th><th>값</th><th>단위</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${escapeHtml(row.type)}</td><td>${numberFormat(row.value, 2)}</td><td>${row.unit}</td></tr>`).join("")}</tbody></table>`;
}

function updateRockSizePropertiesFromPanel() {
  document.querySelectorAll(".rock-size-property").forEach((input) => {
    const size = input.dataset.rockSize;
    const field = input.dataset.field;
    if (!rockSizeProperties[size] || !field) return;
    const value = Number(input.value);
    if (Number.isFinite(value) && value > 0) rockSizeProperties[size][field] = value;
  });
}

function updateAnalysisSelectionFromUi() {
  const boxes = Array.from(document.querySelectorAll(".analysis-type-check"));
  if (boxes.length) selectedAnalysisTypes = boxes.filter((box) => box.checked).map((box) => box.value);
  syncAnalysisState();
  return selectedAnalysisTypes;
}

function resultViewForSelectedAnalysis() {
  const ordered = ["comprehensive", "distance", "area", "size", "shape", "surface", "section"];
  const key = ordered.find((item) => selectedAnalysisTypes.includes(item)) || selectedAnalysisTypes[0] || "comprehensive";
  return normalizeResultRequest(analysisTypeDefinitions[key] || resultViewDefaults.overall);
}

function setAnalysisButtonsDisabled(disabled) {
  controls.runAnalysis.disabled = disabled || !terrainPreview;
  document.querySelectorAll('[data-action="runAnalysis"]').forEach((button) => (button.disabled = disabled || !terrainPreview));
}

async function applyAnalysisCombinations() {
  updateProgress(0, "분석 조건 확인");
  await nextFrame();
  syncRockSelectionsFromUi();
  updateRockSizePropertiesFromPanel();
  updateProgress(20, "암석크기 조건 저장");
  await nextFrame();
  updateProgress(40, "암석형태 조건 저장");
  await nextFrame();
  updateProgress(60, "지면 종류 조건 연결");
  await nextFrame();
  buildAnalysisCombinations();
  updateProgress(80, "분석조합 생성");
  await nextFrame();
  const table = document.querySelector("#analysisCombinationTable");
  if (table) table.innerHTML = analysisCombinationSummaryHtml();
  updateProgress(100, "분석조합 적용 완료");
  metrics.status.textContent = `분석조합 적용 완료 · ${analysisCombinations.length}개 조합`;
  markProjectDirty();
}

function showSavedAnalysisResults() {
  if (!lastAnalysisResults || !lastAnalysisResults.individualRows?.length) {
    metrics.status.textContent = "저장된 분석 결과가 없습니다. 먼저 분석실행을 진행해 주세요.";
    updateProgress(0, "저장된 분석 결과 없음:");
    showResultPanel("분석결과", "저장된 분석 결과가 없습니다. 먼저 분석실행을 진행해 주세요.");
    return;
  }
  analysisData = lastAnalysisResults;
  allRows = analysisData.individualRows || allRows;
  filteredRows = applyCurrentFiltersToRows(allRows);
  applyResultViewToCanvases(resultViewForSelectedAnalysis());
  updateProgress(100, "저장된 분석결과 표시:");
}
function validateAnalysisInputs({ silent = false } = {}) {
  if (!terrainPreview?.values?.length) {
    if (!silent) metrics.status.textContent = "먼저 3D 지형자료를 불러오세요";
    return false;
  }
  if (!sourceLocations.length) {
    if (!silent) metrics.status.textContent = "낙석지점 또는 낙석범위를 먼저 지정하세요";
    return false;
  }
  syncRockSelectionsFromUi();
  if (!selectedRockSizes.length) {
    if (!silent) metrics.status.textContent = "분석을 실행할 수 없습니다. 암석크기를 1개 이상 선택해 주세요.";
    return false;
  }
  if (!selectedRockShapes.length) {
    if (!silent) metrics.status.textContent = "분석을 실행할 수 없습니다. 암석형태를 1개 이상 선택해 주세요.";
    return false;
  }
  const rock = currentRockConfig();
  if (![rock.width, rock.length, rock.height].every((value) => Number.isFinite(value) && value > 0)) {
    if (!silent) metrics.status.textContent = "암석 대표 크기 입력값은 0보다 커야 합니다";
    return false;
  }
  const invalidSize = selectedRockSizes.find((size) => {
    const prop = rockSizeProperties[size];
    return !prop || ![prop.representativeDiameter, prop.minDiameter, prop.maxDiameter, prop.weightKg].every((value) => Number.isFinite(Number(value)) && Number(value) > 0);
  });
  if (invalidSize) {
    if (!silent) metrics.status.textContent = `${labels.size[invalidSize]} 직경과 중량값을 확인해 주세요.`;
    return false;
  }
  if (!buildAnalysisCombinations().length) {
    if (!silent) metrics.status.textContent = "분석조합이 없습니다. 암석크기와 암석형태를 선택한 뒤 적용해 주세요.";
    return false;
  }
  if (!selectedAnalysisTypes.length) {
    if (!silent) metrics.status.textContent = "선택한 분석 항목이 없습니다. 분석 항목을 1개 이상 선택해 주세요.";
    return false;
  }
  if (!Number.isFinite(terrainPreview.minElevation) || !Number.isFinite(terrainPreview.maxElevation)) {
    if (!silent) metrics.status.textContent = "지형 고도값이 없어 단면도와 낙석분석을 실행할 수 없습니다";
    return false;
  }
  return true;
}

function updateProgress(percent, message = "") {
  const value = clamp(Number(percent) || 0, 0, 100);
  if (metrics.progressFill) metrics.progressFill.style.width = `${value}%`;
  if (metrics.progressLabel) metrics.progressLabel.textContent = `${Math.round(value)}%`;
  if (message) metrics.status.textContent = `${message} ${Math.round(value)}%`;
}

function markProjectDirty() {
  projectDirty = true;
}

function clearProjectDirty() {
  projectDirty = false;
}

function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

function defaultTerrain3d() {
  return {
    yaw: -0.55,
    pitch: 0.92,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    vertical: 0.38,
  };
}

function defaultPlanView() {
  return {
    scale: 1,
    centerX: (world.minX + world.maxX) / 2,
    centerY: (world.minY + world.maxY) / 2,
  };
}

function clampZoomPercent(value) {
  const numeric = Number(value);
  return clamp(Number.isFinite(numeric) ? numeric : 100, ZOOM_MIN_PERCENT, ZOOM_MAX_PERCENT);
}

function localToOriginalCoordinate(point) {
  const info = terrainState.coordinateInfo;
  if (!info) return { ...point };
  return {
    x: Number(info.originalMinX) + (Number(point.x) - world.minX),
    y: Number(info.originalMaxY) - (Number(point.y) - world.minY),
    z: Number.isFinite(Number(point.z)) ? Number(point.z) : undefined,
  };
}

function createTerrainMasks(parsedRows) {
  return {
    validAnalysisMask: parsedRows.map((row) => row.map((value) => (Number.isFinite(value) ? 1 : 0))),
    filledAreaMask: parsedRows.map((row) => row.map((value) => (Number.isFinite(value) ? 0 : 2))),
  };
}

function terrainLodForZoom(zoomPercent = terrain3d.zoom * 100) {
  if (zoomPercent >= 800) return { name: "LOD 2", targetCells: 420 };
  if (zoomPercent >= 200) return { name: "LOD 1", targetCells: 196 };
  return { name: "LOD 0", targetCells: 128 };
}

function seededRandom(seed) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function getSurface() {
  const preset = surfacePresets[controls.surfacePreset.value] || surfacePresets.rock;
  return {
    name: controls.surfacePreset.value,
    friction: Number(controls.friction.value) || preset.friction,
    rolling: Number(controls.rolling.value) || preset.rolling,
    restitution: Number(controls.restitution.value) || preset.restitution,
    roughness: Number(controls.roughness.value) || preset.roughness,
  };
}

function surfaceAtPoint(x, y) {
  for (let i = surfaceAreas.length - 1; i >= 0; i -= 1) {
    const area = surfaceAreas[i];
    if (area.activeForAnalysis !== false && area.vertices?.length >= 3 && pointInPolygon({ x, y }, area.vertices)) {
      return {
        name: area.surface,
        ...surfacePresets[area.surface],
      };
    }
  }
  return {
    name: controls.surfacePreset.value,
    ...surfacePresets[controls.surfacePreset.value],
  };
}

function blendSurface(a, b) {
  return {
    name: a.name === b.name ? a.name : "mixed",
    friction: (a.friction + b.friction) / 2,
    rolling: (a.rolling + b.rolling) / 2,
    restitution: (a.restitution + b.restitution) / 2,
    roughness: (a.roughness + b.roughness) / 2,
  };
}

function classifySize(width, length, height) {
  const maxDimension = Math.max(width, length, height);
  if (maxDimension < 2) return "small";
  if (maxDimension < 4) return "medium";
  if (maxDimension < 7) return "large";
  return "extra_large";
}

function classifyShape(width, length, height, requested) {
  return requested || "slab";
}

function getRockCombos() {
  syncRockSelectionsFromUi();
  buildAnalysisCombinations();
  const width = Math.max(0.1, Number(controls.rockWidth.value) || 1);
  const length = Math.max(0.1, Number(controls.rockLength.value) || 1);
  const height = Math.max(0.1, Number(controls.rockHeight.value) || 1);
  const inputMassTon = Math.max(0.01, Number(controls.rockWeight.value || 0));
  return analysisCombinations.map(({ size, shape }) => {
    const sizeProp = rockSizeProperties[size];
    const shapeProp = rockShapeProperties[shape];
    const diameter = sizeProp.representativeDiameter;
    const scale = diameter / Math.max(width, length, height, 0.1);
    const comboWidth = Math.max(0.1, width * scale);
    const comboLength = Math.max(0.1, length * scale);
    const comboHeight = Math.max(0.1, height * scale);
    const massTon = Math.max(0.01, (sizeProp.weightKg || inputMassTon * 1000) / 1000);
    const density = massTon / Math.max(0.001, comboWidth * comboLength * comboHeight);
    return {
      width: comboWidth,
      length: comboLength,
      height: comboHeight,
      density,
      massTon,
      shape,
      sizeClass: size,
      shapeRollingFactor: shapeProp.rolling,
      shapeFrictionFactor: shapeProp.friction,
      shapeRestitutionFactor: shapeProp.restitution,
    };
  });
}

function sourceStartPoint(source, seed) {
  if (source.type !== "range" || !source.vertices || source.vertices.length < 3) return source;
  const xs = source.vertices.map((point) => point.x);
  const ys = source.vertices.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const x = minX + seededRandom(seed + attempt * 7.1) * (maxX - minX);
    const y = minY + seededRandom(seed + attempt * 11.3) * (maxY - minY);
    if (pointInPolygon({ x, y }, source.vertices)) return { x, y };
  }
  return source;
}

function runSyntheticAnalysis({ silent = false } = {}) {
  if (!terrainPreview) {
    allRows = [];
    filteredRows = [];
    analysisData = emptyAnalysisData();
    fillSourceFilter();
    updateMetrics();
    draw();
    if (!silent) metrics.status.textContent = "먼저 3D 지형데이터를 불러오세요";
    return;
  }
  if (!validateAnalysisInputs({ silent })) {
    allRows = [];
    filteredRows = [];
    analysisData = buildAnalysisData([]);
    fillSourceFilter();
    updateMetrics();
    draw();
    return;
  }
  normalizeSourceMetadata();
  const combos = getRockCombos();
  const sources = sourceLocations;
  if (!sources.length) {
    allRows = [];
    filteredRows = [];
    analysisData = emptyAnalysisData();
    fillSourceFilter();
    updateMetrics();
    draw();
    if (!silent) metrics.status.textContent = "낙석지점을 추가한 뒤 분석을 실행하세요";
    return;
  }
  const requestedIterations = Number(controls.iterationPreset.value);
  const totalTarget = clamp(requestedIterations, 100, 10000);
  const perComboSource = Math.max(6, Math.floor(totalTarget / Math.max(1, combos.length * sources.length)));
  const surface = getSurface();
  const rows = [];
  let id = 0;

  sources.forEach((source, sourceIndex) => {
    combos.forEach((combo, comboIndex) => {
      const sourceRuns = source.type === "range" ? Math.max(perComboSource, Number(source.pointCount || 20)) : perComboSource;
      for (let i = 0; i < sourceRuns; i += 1) {
        const seed = (sourceIndex + 1) * 10000 + (comboIndex + 1) * 700 + i * 13;
        rows.push(simulateRockfall(source, combo, surface, seed, id));
        id += 1;
      }
    });
  });

  analysisData = buildAnalysisData(rows);
  allRows = analysisData.individualRows;
  fillSourceFilter();
  applyFilters();
  renderResultView(currentResultView);
  if (!silent) {
    metrics.status.textContent = `${numberFormat(allRows.length, 0)}회 낙석 궤적 분석 완료`;
  }
}

function currentAnalysisLabel() {
  return `${selectedAnalysisSubject()} · 낙석궤적 분석 결과`;
}

function selectedAnalysisSubject() {
  const selected = controls.source.value;
  const selectedSource =
    selected && selected !== "all"
      ? sourceLocations.find((item) => item.id === selected || item.name === selected)
      : selectedSectionSourceId && selectedSectionSourceId !== "all"
        ? sourceLocations.find((item) => item.id === selectedSectionSourceId)
        : null;
  if (!selectedSource) return "전체 낙석";
  return `${selectedSource.name} ${selectedSource.type === "range" ? "낙석범위" : "낙석지점"}`;
}

function setCurrentAnalysisTitle(resultKind = "낙석궤적 분석 결과") {
  currentAnalysisTitle = `${selectedAnalysisSubject()} · ${resultKind}`;
  return currentAnalysisTitle;
}

function displayResultView(view, resultKind, options = {}) {
  if (options.paths !== undefined) setCheckboxValue(controls.paths, options.paths);
  if (options.sectionLine !== undefined) setCheckboxValue(controls.sectionLine, options.sectionLine);
  if (options.stopPoints !== undefined) displayOptions.stopPoints = options.stopPoints;
  if (options.stopHull !== undefined) displayOptions.stopHull = options.stopHull;
  setCurrentAnalysisTitle(resultKind);
  renderResultView(view);
  updateMenuPanelStats();
  draw();
  metrics.status.textContent = `${currentAnalysisTitle} 표시`;
}

function normalizeResultRequest(requestOrKey) {
  if (!requestOrKey) return resultViewDefaults.overall;
  if (typeof requestOrKey === "string") return resultViewDefaults[requestOrKey] || resultViewDefaults.overall;
  return {
    ...resultViewDefaults.overall,
    ...requestOrKey,
    options: { ...(resultViewDefaults.overall.options || {}), ...(requestOrKey.options || {}) },
  };
}

function selectPendingResultView(requestOrKey) {
  pendingResultView = normalizeResultRequest(requestOrKey);
  syncResultChoiceButtons();
  const runLabel = document.querySelector("#selectedResultRunLabel");
  if (runLabel) runLabel.textContent = `선택 결과: ${pendingResultView.label || pendingResultView.resultKind}`;
  metrics.status.textContent = `${pendingResultView.label || pendingResultView.resultKind} 선택됨 · 하단의 [분석 실행]을 누르면 1번·2번·3번 창에 반영됩니다.`;
}

function syncResultChoiceButtons() {
  document.querySelectorAll("[data-result-key]").forEach((button) => {
    const selected = button.dataset.action === pendingResultView.action || button.dataset.resultKey === pendingResultView.key;
    button.classList.toggle("is-selected", selected);
    button.setAttribute("aria-pressed", selected ? "true" : "false");
  });
}

function applyResultViewToCanvases(requestOrKey = pendingResultView) {
  const request = normalizeResultRequest(requestOrKey);
  if (request.options?.paths !== undefined) setCheckboxValue(controls.paths, request.options.paths);
  if (request.options?.sectionLine !== undefined) setCheckboxValue(controls.sectionLine, request.options.sectionLine);
  if (request.options?.stopPoints !== undefined) displayOptions.stopPoints = request.options.stopPoints;
  if (request.options?.stopHull !== undefined) displayOptions.stopHull = request.options.stopHull;
  setCurrentAnalysisTitle(request.resultKind);
  renderResultView(request.view);
  if (request.detail) metrics.selection.textContent = request.detail;
  updateMenuPanelStats();
  draw();
  syncResultChoiceButtons();
  metrics.status.textContent = `${currentAnalysisTitle} 완료 · 1번 3D 분석지형, 2번 평면도, 3번 단면도에 반영했습니다.`;
}

async function runAnalysisWithProgress() {
  if (analysisRunning) {
    metrics.status.textContent = "분석 실행 중입니다. 현재 계산이 끝난 뒤 다시 실행해 주세요.";
    return;
  }
  analysisRunning = true;
  setAnalysisButtonsDisabled(true);
  try {
    updateAnalysisSelectionFromUi();
    updateProgress(0, "분석 조건 확인");
    await nextFrame();
    if (!terrainPreview?.values?.length) {
      updateProgress(0, "오류: 3D 지형을 먼저 불러와 주세요.");
      return;
    }
    updateProgress(10, "지형 데이터 연결");
    await nextFrame();
    if (!sourceLocations.length) {
      updateProgress(10, "오류: 낙석지점 또는 낙석범위를 먼저 지정해 주세요.");
      return;
    }
    updateProgress(20, "낙석 시작 조건 확인");
    await nextFrame();
    syncRockSelectionsFromUi();
    updateRockSizePropertiesFromPanel();
    buildAnalysisCombinations();
    if (!validateAnalysisInputs({ silent: false })) {
      updateProgress(0, "분석 조건 오류:");
      return;
    }
    updateProgress(35, "암석크기·형태 조합 생성");
    await nextFrame();
    normalizeSourceMetadata();
    renderSectionTabs();
    updateProgress(50, "낙석 궤적 계산");
    await nextFrame();
    runSyntheticAnalysis({ silent: true });
    updateProgress(65, selectedAnalysisTypes.includes("distance") ? "거리 분석 계산" : "분석 결과 정리");
    await nextFrame();
    analysisData = buildAnalysisData(allRows);
    analysisData.createdAt = new Date();
    analysisData.selectedConditions = {
      rockSizes: [...selectedRockSizes],
      rockShapes: [...selectedRockShapes],
      groundTypes: surfaceAreas.map((area) => area.surface),
      startPoints: sourceLocations.filter((source) => source.type !== "range").map((source) => source.id),
      startAreas: sourceLocations.filter((source) => source.type === "range").map((source) => source.id),
      analysisTypes: [...selectedAnalysisTypes],
    };
    updateProgress(75, selectedAnalysisTypes.includes("area") ? "범위 분석 계산" : "결과표 계산");
    await nextFrame();
    updateProgress(85, selectedAnalysisTypes.includes("section") ? "단면 분석 계산" : "창 갱신 준비");
    await nextFrame();
    lastAnalysisResults = analysisData;
    syncAnalysisState();
    const viewRequest = resultViewForSelectedAnalysis();
    pendingResultView = viewRequest;
    updateProgress(95, "결과 시각화 생성");
    applyResultViewToCanvases(viewRequest);
    await nextFrame();
    updateProgress(100, "분석 완료");
    metrics.status.textContent = `분석 완료 100% · ${selectedAnalysisTypes.map((key) => analysisTypeDefinitions[key]?.label || key).join(", ")} · ${numberFormat(allRows.length, 0)}회 낙석 궤적 산출`;
    markProjectDirty();
  } finally {
    analysisRunning = false;
    setAnalysisButtonsDisabled(false);
    syncCommandButtonState();
  }
}

function simulateRockfall(source, combo, surface, seed, iteration) {
  const start = sourceStartPoint(source, seed);
  const startZ = elevationAt(start.x, start.y);
  const startSurface = surfaceAtPoint(start.x, start.y);
  const slopePotential = terrainMobility(start.x, start.y);
  const slopeAngle = slopeDirection(start.x, start.y);
  const valleyAngle = angleToValley(start.x, start.y);
  const valleyPull = controls.valleyEffect.checked ? valleyConcentration(start.x, start.y) * (controls.terrainType.value === "valley" ? 0.9 : 0.55) : 0;
  const jitter = (seededRandom(seed + 1.7) - 0.5) * (32 + surface.roughness * 30);
  const angle = blendAngle(slopeAngle + jitter, valleyAngle, valleyPull);
  const volume = combo.width * combo.length * combo.height;
  const shapeFactor = { slab: 0.6, oval: 0.52, block: 1.0, irregular: 0.75 }[combo.shape] || 0.8;
  const massTon = combo.massTon || (volume * shapeFactor * combo.density);
  
  const sizeEffect = { small: -0.15, medium: 0.05, large: 0.15, extra_large: 0.25 }[combo.sizeClass];
  const mobilityEffect = { slab: 0.05, oval: 0.25, block: 0.1, irregular: -0.05 }[combo.shape] ?? 0;
  const firstSurfaceLoss = startSurface.friction * 0.48 + startSurface.rolling * 0.34 + startSurface.roughness * 0.32 - startSurface.restitution * 0.22;
  const massEffect = clamp(Math.log1p(massTon) / 12, 0.02, 0.3);
  const distanceBase = 15 + slopePotential * 85;
  const distanceNoise = (seededRandom(seed + 8.5) - 0.5) * 25;
  const plannedDistance = clamp(distanceBase * (1 + sizeEffect + mobilityEffect + massEffect) - firstSurfaceLoss * 45 + distanceNoise, 2, 150);
  const rad = (angle * Math.PI) / 180;
  let finalX = start.x + Math.sin(rad) * plannedDistance;
  let finalY = start.y + Math.cos(rad) * plannedDistance;
  finalX += lateralCurvatureOffset(finalX, finalY, seed) * controls.valleyEffect.checked;
  finalX = clamp(finalX, world.minX + 1, world.maxX - 1);
  finalY = clamp(finalY, world.minY + 1, world.maxY - 1);
  const validStop = stopAtAnalysisBoundary(start, { x: finalX, y: finalY });
  finalX = validStop.x;
  finalY = validStop.y;
  const effectiveSurface = blendSurface(startSurface, surfaceAtPoint(finalX, finalY));
  const planarDistance = distanceBetween(start, { x: finalX, y: finalY });
  const finalSlope = localSlope(finalX, finalY);
  const finalValley = valleyConcentration(finalX, finalY);
  const finalZ = elevationAt(finalX, finalY);
  const surfaceDistance = planarDistance * (1 + finalSlope / 100 + effectiveSurface.roughness * 0.08);
  const stopReason = chooseStopReason(finalX, finalY, finalSlope, finalValley, effectiveSurface, seed);

  return {
    rock_id: `RK-${iteration + 1}`,
    scenario: terrainState.fileName,
    iteration,
    source_id: source.id,
    range_id: source.type === "range" ? source.id : "",
    source: source.name,
    source_type: source.type,
    rock_size_class: combo.sizeClass,
    rock_shape: combo.shape,
    width_m: combo.width,
    length_m: combo.length,
    height_m: combo.height,
    density_t_m3: combo.density,
    mass_t: massTon,
    surface_type: effectiveSurface.name,
    friction: effectiveSurface.friction,
    roughness: effectiveSurface.roughness,
    start_x: start.x,
    start_y: start.y,
    start_z: startZ,
    final_x: finalX,
    final_y: finalY,
    final_z: finalZ,
    stop_z: finalZ,
    elevation_drop_m: startZ - finalZ,
    planar_distance_m: planarDistance,
    total_distance_m: surfaceDistance,
    surface_distance_m: surfaceDistance,
    stop_reason: stopReason,
    stop_reason_label: labels.reason[stopReason] || stopReason,
    path_surface: effectiveSurface.name,
    passed_valley: pathTouchesValley(start, { x: finalX, y: finalY }),
    stopped_in_valley: finalValley > 0.62,
    final_slope_deg: finalSlope,
    final_valley_concentration: finalValley,
    analysis_mask_clipped: validStop.truncated,
  };
}

function chooseStopReason(x, y, slope, valley, surface, seed) {
  const nearBoundary = x < world.minX + 2 || x > world.maxX - 2 || y > world.maxY - 2;
  if (nearBoundary) return "boundary_limit";
  if (valley > 0.7 && slope < 24) return "valley_floor";
  if (slope < 13) return "low_slope";
  if (surface.roughness > 0.58 && seededRandom(seed + 9) > 0.42) return "trapped_by_roughness";
  if (surface.friction > 0.5 && seededRandom(seed + 19) > 0.45) return "friction_stop";
  return "low_speed";
}

function terrainMobility(x, y) {
  if (terrainPreview) {
    return clamp(localSlope(x, y) / 45 + valleyConcentration(x, y) * 0.12, 0.18, 1.05);
  }
  const type = controls.terrainType.value;
  const base = {
    complex: 0.72,
    slope: 0.78,
    ridge: 0.68,
    valley: 0.82,
    terrace: 0.55,
  }[type];
  return clamp(base + (1 - y / world.maxY) * 0.25 + valleyConcentration(x, y) * 0.08, 0.25, 1.05);
}

function slopeDirection(x, y) {
  if (terrainPreview) {
    const gradient = previewGradient(x, y);
    return (Math.atan2(-gradient.dx, -gradient.dy) * 180) / Math.PI;
  }
  const type = controls.terrainType.value;
  const ridgeBias = type === "ridge" ? (x < 65 ? -12 : 12) : 0;
  const complexWave = Math.sin((x + y) * 0.09) * 12;
  return ridgeBias + complexWave;
}

function angleToValley(x, y) {
  const vx = valleyCenterX(y + 24);
  return (Math.atan2(vx - x, 24) * 180) / Math.PI;
}

function blendAngle(a, b, weight) {
  const w = clamp(weight, 0, 1);
  let delta = ((b - a + 540) % 360) - 180;
  return a + delta * w;
}

function lateralCurvatureOffset(x, y, seed) {
  const curve = Math.sin(y * 0.1 + seed * 0.03) * 2.4;
  const valleyPull = (valleyCenterX(y) - x) * 0.035 * valleyConcentration(x, y);
  return curve + valleyPull;
}

function valleyCenterX(y) {
  if (terrainPreview && terrainPreview.rowValleyX?.length) {
    const t = clamp((y - world.minY) / Math.max(1e-9, world.maxY - world.minY), 0, 1);
    const index = t * (terrainPreview.rowValleyX.length - 1);
    const i0 = Math.floor(index);
    const i1 = Math.min(i0 + 1, terrainPreview.rowValleyX.length - 1);
    const f = index - i0;
    return terrainPreview.rowValleyX[i0] * (1 - f) + terrainPreview.rowValleyX[i1] * f;
  }
  return 65 + Math.sin(y * 0.09) * 4.5;
}

function valleyConcentration(x, y) {
  if (terrainPreview) {
    const distance = Math.abs(x - valleyCenterX(y));
    const span = Math.max(15, (world.maxX - world.minX) * 0.08);
    return clamp(Math.exp(-(distance * distance) / (span * span)), 0, 1);
  }
  const distance = Math.abs(x - valleyCenterX(y));
  const base = Math.exp(-(distance * distance) / 115);
  return clamp(base * (0.75 + y / 160), 0, 1);
}

function localSlope(x, y) {
  if (terrainPreview) {
    const gradient = previewGradient(x, y);
    return clamp((Math.atan(Math.hypot(gradient.dx, gradient.dy)) * 180) / Math.PI, 0, 70);
  }
  const downSlope = 43 * (1 - y / world.maxY);
  const ridge = Math.abs(Math.sin(x * 0.12) * 7);
  const valley = valleyConcentration(x, y) * 6;
  return clamp(5 + downSlope + ridge - valley, 3, 58);
}

function elevationAt(x, y) {
  if (terrainPreview) {
    return samplePreviewElevation(x, y);
  }
  const high = 126 - y * 0.92;
  const ridge = Math.sin(x * 0.16) * 4 + Math.cos((x + y) * 0.06) * 3;
  const valley = -valleyConcentration(x, y) * 7;
  return high + ridge + valley;
}

function pathTouchesValley(start, end) {
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    const x = start.x + (end.x - start.x) * t;
    const y = start.y + (end.y - start.y) * t;
    if (valleyConcentration(x, y) > 0.58) return true;
  }
  return false;
}

function samplePreviewElevation(x, y) {
  if (!terrainPreview?.values?.length) return NaN;
  const rows = terrainPreview.values.length;
  const cols = terrainPreview.values[0].length;
  const col = clamp(((x - world.minX) / Math.max(1e-9, world.maxX - world.minX)) * (cols - 1), 0, cols - 1);
  const row = clamp(((y - world.minY) / Math.max(1e-9, world.maxY - world.minY)) * (rows - 1), 0, rows - 1);
  const r0 = Math.floor(row);
  const c0 = Math.floor(col);
  const r1 = Math.min(r0 + 1, rows - 1);
  const c1 = Math.min(c0 + 1, cols - 1);
  const dr = row - r0;
  const dc = col - c0;
  const v00 = terrainPreview.values[r0][c0];
  const v01 = terrainPreview.values[r0][c1];
  const v10 = terrainPreview.values[r1][c0];
  const v11 = terrainPreview.values[r1][c1];
  const values = [v00, v01, v10, v11].filter(Number.isFinite);
  if (!values.length) return terrainPreview.minElevation ?? 0;
  const fallback = values.reduce((sum, value) => sum + value, 0) / values.length;
  const a = Number.isFinite(v00) ? v00 : fallback;
  const b = Number.isFinite(v01) ? v01 : fallback;
  const c = Number.isFinite(v10) ? v10 : fallback;
  const d = Number.isFinite(v11) ? v11 : fallback;
  return a * (1 - dr) * (1 - dc) + b * (1 - dr) * dc + c * dr * (1 - dc) + d * dr * dc;
}

function isValidAnalysisPoint(x, y) {
  const mask = terrainState.validAnalysisMask;
  if (!mask?.length || !mask[0]?.length) return true;
  const row = Math.round(clamp(((y - world.minY) / Math.max(1e-9, world.maxY - world.minY)) * (mask.length - 1), 0, mask.length - 1));
  const col = Math.round(clamp(((x - world.minX) / Math.max(1e-9, world.maxX - world.minX)) * (mask[0].length - 1), 0, mask[0].length - 1));
  return mask[row][col] === 1;
}

function stopAtAnalysisBoundary(start, end) {
  let previous = { x: start.x, y: start.y };
  for (let index = 1; index <= 48; index += 1) {
    const ratio = index / 48;
    const candidate = {
      x: start.x + (end.x - start.x) * ratio,
      y: start.y + (end.y - start.y) * ratio,
    };
    if (!isValidAnalysisPoint(candidate.x, candidate.y)) {
      return { ...previous, truncated: true };
    }
    previous = candidate;
  }
  return { x: end.x, y: end.y, truncated: false };
}

function previewGradient(x, y) {
  const dx = Math.max(terrainPreview?.cellSizeX ?? 1, (world.maxX - world.minX) / Math.max(1, terrainPreview?.displayWidth ?? 100));
  const dy = Math.max(terrainPreview?.cellSizeY ?? 1, (world.maxY - world.minY) / Math.max(1, terrainPreview?.displayHeight ?? 100));
  const zLeft = samplePreviewElevation(x - dx, y);
  const zRight = samplePreviewElevation(x + dx, y);
  const zUp = samplePreviewElevation(x, y - dy);
  const zDown = samplePreviewElevation(x, y + dy);
  return {
    dx: Number.isFinite(zLeft) && Number.isFinite(zRight) ? (zRight - zLeft) / (2 * dx) : 0,
    dy: Number.isFinite(zUp) && Number.isFinite(zDown) ? (zDown - zUp) / (2 * dy) : 0,
  };
}

function groupBy(rows, keyFn) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = keyFn(row) || "없음";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  });
  return groups;
}

function average(values) {
  const finite = values.filter(Number.isFinite);
  return finite.length ? finite.reduce((sum, value) => sum + value, 0) / finite.length : 0;
}

function modeValue(values, fallback = "없음") {
  const counts = {};
  values.filter((value) => value !== undefined && value !== null && value !== "").forEach((value) => {
    counts[value] = (counts[value] || 0) + 1;
  });
  const winner = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return winner ? winner[0] : fallback;
}

function polygonPerimeter(points) {
  if (points.length < 2) return 0;
  let perimeter = 0;
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    perimeter += Math.hypot(next[0] - point[0], next[1] - point[1]);
  });
  return perimeter;
}

function stopAreaForRows(rows) {
  const points = rows.map((row) => [row.final_x, row.final_y]).filter((point) => point.every(Number.isFinite));
  if (points.length < 3) {
    return {
      hull: points,
      area: 0,
      perimeter: points.length === 2 ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) : 0,
      method: points.length ? "점/선형 분포" : "없음",
    };
  }
  const hull = convexHull(points);
  return {
    hull,
    area: polygonArea(hull),
    perimeter: polygonPerimeter(hull),
    method: "Convex Hull",
  };
}

function dominantDirection(rows) {
  if (!rows.length) return "없음";
  const sx = rows.reduce((sum, row) => sum + Math.sin(Math.atan2(row.final_x - row.start_x, row.final_y - row.start_y)), 0);
  const sy = rows.reduce((sum, row) => sum + Math.cos(Math.atan2(row.final_x - row.start_x, row.final_y - row.start_y)), 0);
  const deg = (Math.atan2(sx, sy) * 180) / Math.PI;
  const normalized = (deg + 360) % 360;
  const names = ["북", "북동", "동", "남동", "남", "남서", "서", "북서"];
  return names[Math.round(normalized / 45) % 8];
}

function downSlopeUnit(x, y, fallback = { x: 0, y: 1 }) {
  const gradient = previewGradient(x, y);
  let vx = -gradient.dx;
  let vy = -gradient.dy;
  const length = Math.hypot(vx, vy);
  if (!Number.isFinite(length) || length < 1e-8) return fallback;
  return { x: vx / length, y: vy / length };
}

function polylineLength(points) {
  let length = 0;
  for (let i = 1; i < points.length; i += 1) {
    length += distanceBetween(points[i - 1], points[i]);
  }
  return length;
}

function sampleSectionProfile(points) {
  const distances = [0];
  const elevations = [elevationAt(points[0].x, points[0].y)];
  for (let i = 1; i < points.length; i += 1) {
    distances.push(distances[i - 1] + distanceBetween(points[i - 1], points[i]));
    elevations.push(elevationAt(points[i].x, points[i].y));
  }
  return { distances, elevations };
}

function buildSectionLineForSource(source, requiredLength = 0) {
  if (!terrainPreview) return null;
  const center = sourceCenter(source);
  const spacing = Math.max(1, Math.min(10, Math.max(terrainPreview.cellSizeX || 1, terrainPreview.cellSizeY || 1) * 4));
  const span = Math.max(world.maxX - world.minX, world.maxY - world.minY);
  const targetLength = Math.max(requiredLength * 1.12, span * 0.72, spacing * 12);
  const points = [{ x: clamp(center.x, world.minX, world.maxX), y: clamp(center.y, world.minY, world.maxY) }];
  let direction = downSlopeUnit(center.x, center.y, { x: 0, y: 1 });
  let total = 0;
  for (let step = 0; step < 600 && total < targetLength; step += 1) {
    const current = points[points.length - 1];
    const local = downSlopeUnit(current.x, current.y, direction);
    direction = {
      x: direction.x * 0.72 + local.x * 0.28,
      y: direction.y * 0.72 + local.y * 0.28,
    };
    const dLength = Math.hypot(direction.x, direction.y) || 1;
    direction.x /= dLength;
    direction.y /= dLength;
    const next = {
      x: current.x + direction.x * spacing,
      y: current.y + direction.y * spacing,
    };
    if (next.x < world.minX || next.x > world.maxX || next.y < world.minY || next.y > world.maxY) break;
    points.push(next);
    total += spacing;
    if (total > targetLength * 0.6 && localSlope(next.x, next.y) < 3.5 && total > requiredLength * 1.1) break;
  }
  if (points.length < 2) {
    points.push({
      x: clamp(center.x, world.minX, world.maxX),
      y: clamp(center.y + Math.max(spacing * 4, span * 0.2), world.minY, world.maxY),
    });
  }
  const profile = sampleSectionProfile(points);
  const end = points[points.length - 1];
  const totalLength = polylineLength(points);
  const directionDeg = ((Math.atan2(end.x - center.x, end.y - center.y) * 180) / Math.PI + 360) % 360;
  return {
    id: source.sectionId || `S-${source.id}`,
    sourceId: source.type === "point" ? source.id : "",
    rangeId: source.type === "range" ? source.id : "",
    sourceName: source.name,
    sourceType: source.type,
    start: { x: center.x, y: center.y, z: elevationAt(center.x, center.y) },
    end: { x: end.x, y: end.y, z: elevationAt(end.x, end.y) },
    points,
    directionDeg,
    totalLength,
    sampleSpacing: spacing,
    distances: profile.distances,
    elevations: profile.elevations,
  };
}

function projectPointToSectionLine(point, line) {
  if (!line?.points?.length) return { distance: 0, lateral: 0, z: elevationAt(point.x, point.y) };
  let best = { distance: 0, lateral: Infinity, z: line.elevations?.[0] ?? elevationAt(line.points[0].x, line.points[0].y) };
  let cumulative = 0;
  for (let i = 1; i < line.points.length; i += 1) {
    const a = line.points[i - 1];
    const b = line.points[i];
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const len2 = vx * vx + vy * vy || 1;
    const rawT = ((point.x - a.x) * vx + (point.y - a.y) * vy) / len2;
    const t = clamp(rawT, 0, 1);
    const px = a.x + vx * t;
    const py = a.y + vy * t;
    const segmentLength = Math.sqrt(len2);
    const lateral = Math.hypot(point.x - px, point.y - py);
    const z = elevationAt(px, py);
    const distance = cumulative + segmentLength * t;
    if (lateral < best.lateral) best = { distance, lateral, z };
    cumulative += segmentLength;
  }
  const first = line.points[0];
  const second = line.points[1] || first;
  const firstLen = Math.hypot(second.x - first.x, second.y - first.y) || 1;
  const firstDot = ((point.x - first.x) * (second.x - first.x) + (point.y - first.y) * (second.y - first.y)) / firstLen;
  if (firstDot < 0 && Math.abs(firstDot) < best.lateral * 1.8) {
    best.distance = firstDot;
    best.lateral = Math.hypot(point.x - (first.x + ((second.x - first.x) / firstLen) * firstDot), point.y - (first.y + ((second.y - first.y) / firstLen) * firstDot));
    best.z = elevationAt(point.x, point.y);
  }
  return best;
}

function buildSourceRecord(source) {
  const center = sourceCenter(source);
  return {
    id: source.id,
    name: source.name,
    type: source.type,
    x: center.x,
    y: center.y,
    z: elevationAt(center.x, center.y),
    surface: labels.surface[surfaceAtPoint(center.x, center.y).name] || surfaceAtPoint(center.x, center.y).name,
    sectionId: source.sectionId,
  };
}

function buildRangeRecord(source) {
  const center = sourceCenter(source);
  return {
    id: source.id,
    name: source.name,
    vertices: source.vertices || [],
    area: source.area || polygonArea((source.vertices || []).map((point) => [point.x, point.y])),
    x: center.x,
    y: center.y,
    z: elevationAt(center.x, center.y),
    pointCount: source.pointCount || 0,
    spacing: source.spacing || 0,
    sectionId: source.sectionId,
  };
}

function summarizeRows(rows, label = "전체") {
  if (!rows.length) return emptySummary(label);
  const projectionDistances = rows.map((row) => Number.isFinite(row.section_projection_m) ? row.section_projection_m : row.planar_distance_m);
  const stopArea = stopAreaForRows(rows);
  const stopReason = modeValue(rows.map((row) => labels.reason[row.stop_reason] || row.stop_reason));
  const shape = modeValue(rows.map((row) => labels.shape[row.rock_shape] || row.rock_shape));
  const surface = modeValue(rows.map((row) => labels.surface[row.surface_type] || labels.surface[row.path_surface] || row.surface_type));
  return {
    label,
    count: rows.length,
    stoppedCount: rows.filter((row) => row.stop_reason !== "boundary_limit").length,
    firstStopDistance: Math.min(...projectionDistances),
    meanStopDistance: average(projectionDistances),
    maxStopDistance: Math.max(...projectionDistances),
    stopSpreadDistance: Math.max(...projectionDistances) - Math.min(...projectionDistances),
    stopArea: stopArea.area,
    stopPerimeter: stopArea.perimeter,
    hullMethod: stopArea.method,
    hull: stopArea.hull,
    minMoveDistance: Math.min(...rows.map((row) => row.total_distance_m || row.surface_distance_m)),
    meanMoveDistance: average(rows.map((row) => row.total_distance_m || row.surface_distance_m)),
    maxMoveDistance: Math.max(...rows.map((row) => row.total_distance_m || row.surface_distance_m)),
    meanElevationDrop: average(rows.map((row) => row.elevation_drop_m)),
    maxElevationDrop: Math.max(...rows.map((row) => row.elevation_drop_m)),
    meanSlope: average(rows.map((row) => row.final_slope_deg)),
    maxSlope: Math.max(...rows.map((row) => row.final_slope_deg)),
    dominantDirection: dominantDirection(rows),
    majorStopReason: stopReason,
    majorSurface: surface,
    majorShape: shape,
  };
}

function buildAnalysisData(rows) {
  normalizeSourceMetadata();
  const rowsBySource = groupBy(rows, (row) => row.source_id || row.source);
  const sectionLines = sourceLocations.map((source) => {
    const sourceRows = rowsBySource.get(source.id) || [];
    const maxDistance = sourceRows.length ? Math.max(...sourceRows.map((row) => row.planar_distance_m || 0)) : 0;
    return buildSectionLineForSource(source, maxDistance);
  }).filter(Boolean);
  const sectionBySource = new Map(sectionLines.map((line) => [line.sourceId || line.rangeId, line]));
  const projectedRows = rows.map((row) => {
    const line = sectionBySource.get(row.source_id || row.range_id);
    const projection = projectPointToSectionLine({ x: row.final_x, y: row.final_y }, line);
    return {
      ...row,
      section_line_id: line?.id || "",
      section_projection_m: projection.distance,
      section_lateral_offset_m: projection.lateral,
      section_projected_z: projection.z,
      reverse_projection: projection.distance < 0,
    };
  });
  const pointSources = sourceLocations.filter((source) => source.type !== "range");
  const rangeSources = sourceLocations.filter((source) => source.type === "range");
  const byPoint = pointSources.map((source) => ({
    ...buildSourceRecord(source),
    ...summarizeRows(projectedRows.filter((row) => row.source_id === source.id), source.name),
  }));
  const byRange = rangeSources.map((source) => ({
    ...buildRangeRecord(source),
    ...summarizeRows(projectedRows.filter((row) => row.source_id === source.id), source.name),
  }));
  const bySurface = Array.from(groupBy(projectedRows, (row) => row.surface_type).entries()).map(([surface, group]) => ({
    surface,
    surfaceLabel: labels.surface[surface] || surface,
    ...summarizeRows(group, labels.surface[surface] || surface),
  }));
  const bySize = sizeOrder.map((size) => {
    const group = projectedRows.filter((row) => row.rock_size_class === size);
    return {
      size,
      sizeLabel: labels.size[size] || size,
      color: labels.sizeColor[size] || "#666666",
      ...summarizeRows(group, labels.size[size] || size),
    };
  });
  const byShape = shapeOrder.map((shape) => {
    const group = projectedRows.filter((row) => row.rock_shape === shape);
    return {
      shape,
      shapeLabel: labels.shape[shape] || shape,
      symbol: labels.shapeSymbol[shape] || "circle",
      ...summarizeRows(group, labels.shape[shape] || shape),
    };
  });
  const bySizeShape = sizeOrder.flatMap((size) =>
    shapeOrder.map((shape) => {
      const group = projectedRows.filter((row) => row.rock_size_class === size && row.rock_shape === shape);
      return {
        size,
        shape,
        sizeLabel: labels.size[size] || size,
        shapeLabel: labels.shape[shape] || shape,
        color: labels.sizeColor[size] || "#666666",
        symbol: labels.shapeSymbol[shape] || "circle",
        ...summarizeRows(group, `${labels.size[size] || size} ${labels.shape[shape] || shape}`),
      };
    }),
  );
  const planAreas = sourceLocations.map((source) => ({
    analysisType: source.type === "range" ? "낙석범위" : "낙석지점",
    sourceId: source.type === "point" ? source.id : "",
    rangeId: source.type === "range" ? source.id : "",
    sourceName: source.name,
    ...stopAreaForRows(projectedRows.filter((row) => row.source_id === source.id)),
  }));
  const sectionDistances = sourceLocations.map((source) => {
    const line = sectionBySource.get(source.id);
    const summary = summarizeRows(projectedRows.filter((row) => row.source_id === source.id), source.name);
    return {
      analysisType: source.type === "range" ? "낙석범위" : "낙석지점",
      sourceId: source.type === "point" ? source.id : "",
      rangeId: source.type === "range" ? source.id : "",
      sourceName: source.name,
      line,
      ...summary,
    };
  });
  return {
    sourceRecords: pointSources.map(buildSourceRecord),
    rangeRecords: rangeSources.map(buildRangeRecord),
    individualRows: projectedRows,
    trajectories: projectedRows.map((row) => ({ id: row.rock_id, sourceId: row.source_id, rangeId: row.range_id, size: row.rock_size_class, shape: row.rock_shape, points: [[row.start_x, row.start_y, row.start_z], [row.final_x, row.final_y, row.final_z]] })),
    stopPoints: projectedRows.map((row) => ({ id: row.rock_id, sourceId: row.source_id, rangeId: row.range_id, size: row.rock_size_class, shape: row.rock_shape, x: row.final_x, y: row.final_y, z: row.final_z })),
    boundaryPolygons: planAreas,
    measurementResults: analysisData.measurementResults || [],
    sectionLines,
    summaries: {
      overall: summarizeRows(projectedRows, "전체"),
      byPoint,
      byRange,
      bySurface,
      bySize,
      byShape,
      bySizeShape,
      planAreas,
      sectionDistances,
    },
  };
}

function fillSourceFilter() {
  const previous = controls.source.value;
  const sources = [...new Set([...sourceLocations.map((source) => source.name), ...allRows.map((row) => row.source)])].sort();
  controls.source.innerHTML = '<option value="all">전체</option>';
  sources.forEach((source) => {
    const option = document.createElement("option");
    option.value = source;
    option.textContent = source;
    controls.source.appendChild(option);
  });
  if (sources.includes(previous)) controls.source.value = previous;
  renderSectionTabs();
}

function applyCurrentFiltersToRows(rows) {
  return rows.filter((row) => {
    if (controls.source.value !== "all" && row.source !== controls.source.value) return false;
    if (controls.size.value !== "all" && row.rock_size_class !== controls.size.value) return false;
    if (controls.shape.value !== "all" && row.rock_shape !== controls.shape.value) return false;
    return true;
  });
}
function applyFilters() {
  filteredRows = applyCurrentFiltersToRows(allRows);
  updateMetrics();
  draw();
}

function updateMetrics() {
  const summary = summarizeRows(filteredRows, controls.source.value === "all" ? "전체" : controls.source.value);
  const count = summary.count;
  const valleyRate = count ? filteredRows.filter((row) => row.passed_valley).length / count : 0;
  const hull = summary.hull || [];

  metrics.count.textContent = count.toLocaleString("ko-KR");
  metrics.mean.textContent = `${numberFormat(summary.meanStopDistance)}m`;
  metrics.max.textContent = `${numberFormat(summary.maxStopDistance)}m`;
  metrics.valley.textContent = `${Math.round(valleyRate * 100)}%`;
  metrics.area.textContent = `${Math.round(summary.stopArea).toLocaleString("ko-KR")}㎡`;

  const reasons = {};
  filteredRows.forEach((row) => {
    const label = labels.reason[row.stop_reason] || row.stop_reason;
    reasons[label] = (reasons[label] || 0) + 1;
  });
  const maxReason = Math.max(1, ...Object.values(reasons));
  metrics.reasons.innerHTML = "";
  Object.entries(reasons)
    .sort((a, b) => b[1] - a[1])
    .forEach(([reason, value]) => {
      const row = document.createElement("div");
      row.className = "reason-row";
      row.innerHTML = `<span>${reason}</span><strong>${value}</strong><div class="reason-bar" style="width:${Math.max(8, (value / maxReason) * 100)}%"></div>`;
      metrics.reasons.appendChild(row);
    });

  const sourceText = controls.source.value === "all" ? "전체 발생 위치" : `${controls.source.value} 발생 위치`;
  const sizeText = controls.size.options[controls.size.selectedIndex].textContent;
  const shapeText = controls.shape.options[controls.shape.selectedIndex].textContent;
  const hullStats = rangeStats(hull);
  metrics.selection.textContent = count
    ? `${sourceText}, ${sizeText}, ${shapeText} 결과입니다. 최초 정지거리 ${numberFormat(summary.firstStopDistance)}m, 평균 정지거리 ${numberFormat(summary.meanStopDistance)}m, 최대 정지거리 ${numberFormat(summary.maxStopDistance)}m, 정지점 분포거리 ${numberFormat(summary.stopSpreadDistance)}m, 정지범위 폭 ${numberFormat(hullStats.width)}m, 길이 ${numberFormat(hullStats.height)}m, 면적 ${Math.round(summary.stopArea).toLocaleString("ko-KR")}㎡입니다.`
    : "낙석지점이 없습니다. 낙석점 도구로 지도에서 추가하거나 좌표로 지점을 추가하세요.";
  drawSection();
  if (!metrics.resultDetail.classList.contains("is-hidden")) renderResultView(currentResultView);
}

function isResultLayoutVisible() {
  return workspaceEl.classList.contains("layout-results");
}

function showResultPanel(title, detailText = "") {
  metrics.resultDetail.classList.toggle("is-hidden", !isResultLayoutVisible());
  metrics.resultTitle.textContent = title;
  if (detailText) metrics.selection.textContent = detailText;
}

function hideResultPanel() {
  metrics.resultDetail.classList.add("is-hidden");
}

function formatMeters(value) {
  return `${numberFormat(Number.isFinite(Number(value)) ? Number(value) : 0, 2)}m`;
}

function formatArea(value) {
  return `${numberFormat(Number.isFinite(Number(value)) ? Number(value) : 0, 2)}㎡`;
}

function resultRowsToTable(rows, columns) {
  if (!rows.length) return "<p>표시할 분석결과가 없습니다.</p>";
  return `<table><thead><tr>${columns.map((column) => `<th>${column.label}</th>`).join("")}</tr></thead><tbody>${rows
    .map((row) => `<tr>${columns.map((column) => `<td>${escapeHtml(String(column.value(row)))}</td>`).join("")}</tr>`)
    .join("")}</tbody></table>`;
}

function renderSummaryStats(summary) {
  return `
    <div class="panel-grid">
      <div class="panel-stat"><span>발생 낙석 수</span><strong>${summary.count.toLocaleString("ko-KR")}</strong></div>
      <div class="panel-stat"><span>정지 낙석 수</span><strong>${summary.stoppedCount.toLocaleString("ko-KR")}</strong></div>
      <div class="panel-stat"><span>최초 정지거리</span><strong>${formatMeters(summary.firstStopDistance)}</strong></div>
      <div class="panel-stat"><span>평균 정지거리</span><strong>${formatMeters(summary.meanStopDistance)}</strong></div>
      <div class="panel-stat"><span>최대 정지거리</span><strong>${formatMeters(summary.maxStopDistance)}</strong></div>
      <div class="panel-stat"><span>분포거리</span><strong>${formatMeters(summary.stopSpreadDistance)}</strong></div>
      <div class="panel-stat"><span>분포면적</span><strong>${formatArea(summary.stopArea)}</strong></div>
      <div class="panel-stat"><span>주요 정지 원인</span><strong>${summary.majorStopReason}</strong></div>
    </div>
  `;
}

function renderResultView(view = currentResultView) {
  currentResultView = view;
  const summary = summarizeRows(filteredRows, controls.source.value === "all" ? "전체" : controls.source.value);
  const pointColumns = [
    { label: "ID", value: (row) => row.id },
    { label: "이름", value: (row) => row.name },
    { label: "발생 수", value: (row) => row.count },
    { label: "최초", value: (row) => formatMeters(row.firstStopDistance) },
    { label: "평균", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "최대", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포면적", value: (row) => formatArea(row.stopArea) },
    { label: "주요 원인", value: (row) => row.majorStopReason },
  ];
  const rangeColumns = [
    { label: "ID", value: (row) => row.id },
    { label: "이름", value: (row) => row.name },
    { label: "범위면적", value: (row) => formatArea(row.area || 0) },
    { label: "시작점", value: (row) => row.pointCount || 0 },
    { label: "최초", value: (row) => formatMeters(row.firstStopDistance) },
    { label: "평균", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "최대", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포면적", value: (row) => formatArea(row.stopArea) },
  ];
  const individualColumns = [
    { label: "낙석 ID", value: (row) => row.rock_id },
    { label: "소속", value: (row) => row.source_id },
    { label: "암석크기", value: (row) => labels.size[row.rock_size_class] || row.rock_size_class },
    { label: "암석형태", value: (row) => labels.shape[row.rock_shape] || row.rock_shape },
    { label: "3D 이동", value: (row) => formatMeters(row.total_distance_m) },
    { label: "평면거리", value: (row) => formatMeters(row.planar_distance_m) },
    { label: "투영거리", value: (row) => formatMeters(row.section_projection_m) },
    { label: "이격거리", value: (row) => formatMeters(row.section_lateral_offset_m) },
    { label: "정지 원인", value: (row) => row.stop_reason_label },
  ];
  const areaColumns = [
    { label: "구분", value: (row) => row.analysisType },
    { label: "이름", value: (row) => row.sourceName },
    { label: "외곽선", value: (row) => row.method },
    { label: "면적", value: (row) => formatArea(row.area) },
    { label: "둘레", value: (row) => formatMeters(row.perimeter) },
  ];
  const sectionColumns = [
    { label: "구분", value: (row) => row.analysisType },
    { label: "이름", value: (row) => row.sourceName },
    { label: "단면선", value: (row) => row.line?.id || "" },
    { label: "최초", value: (row) => formatMeters(row.firstStopDistance) },
    { label: "평균", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "최대", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포거리", value: (row) => formatMeters(row.stopSpreadDistance) },
  ];
  const surfaceColumns = [
    { label: "지면종류", value: (row) => row.surfaceLabel },
    { label: "낙석 수", value: (row) => row.count },
    { label: "평균 이동거리", value: (row) => formatMeters(row.meanMoveDistance) },
    { label: "평균 정지거리", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "정지 비율", value: (row) => `${Math.round((row.stoppedCount / Math.max(1, row.count)) * 100)}%` },
  ];
  const sizeColumns = [
    { label: "암석 크기", value: (row) => row.sizeLabel },
    { label: "낙석 수", value: (row) => row.count },
    { label: "최종 정지점", value: (row) => row.stoppedCount },
    { label: "평균 이동거리", value: (row) => formatMeters(row.meanMoveDistance) },
    { label: "최대 이동거리", value: (row) => formatMeters(row.maxMoveDistance) },
    { label: "최초 정지거리", value: (row) => formatMeters(row.firstStopDistance) },
    { label: "평균 정지거리", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "최대 정지거리", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포면적", value: (row) => formatArea(row.stopArea) },
    { label: "색상", value: (row) => row.color },
  ];
  const shapeColumns = [
    { label: "암석 형태", value: (row) => row.shapeLabel },
    { label: "낙석 수", value: (row) => row.count },
    { label: "최종 정지점", value: (row) => row.stoppedCount },
    { label: "평균 이동거리", value: (row) => formatMeters(row.meanMoveDistance) },
    { label: "최대 정지거리", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포면적", value: (row) => formatArea(row.stopArea) },
    { label: "주요 정지 원인", value: (row) => row.majorStopReason },
    { label: "도형", value: (row) => row.symbol },
  ];
  const sizeShapeColumns = [
    { label: "암석크기", value: (row) => row.sizeLabel },
    { label: "암석형태", value: (row) => row.shapeLabel },
    { label: "낙석 수", value: (row) => row.count },
    { label: "최종 정지점", value: (row) => row.stoppedCount },
    { label: "평균 이동거리", value: (row) => formatMeters(row.meanMoveDistance) },
    { label: "최대 이동거리", value: (row) => formatMeters(row.maxMoveDistance) },
    { label: "최초 정지거리", value: (row) => formatMeters(row.firstStopDistance) },
    { label: "평균 정지거리", value: (row) => formatMeters(row.meanStopDistance) },
    { label: "최대 정지거리", value: (row) => formatMeters(row.maxStopDistance) },
    { label: "분포거리", value: (row) => formatMeters(row.stopSpreadDistance) },
    { label: "분포면적", value: (row) => formatArea(row.stopArea) },
    { label: "색상/도형", value: (row) => `${row.color} / ${row.symbol}` },
  ];
  const views = {
    overall: ["전체 분석결과", renderSummaryStats(analysisData.summaries.overall)],
    point: ["낙석지점별 분석결과", resultRowsToTable(analysisData.summaries.byPoint, pointColumns)],
    range: ["낙석범위별 분석결과", resultRowsToTable(analysisData.summaries.byRange, rangeColumns)],
    individual: ["개별 낙석 결과", resultRowsToTable(filteredRows.slice(0, 80), individualColumns)],
    planArea: ["평면도 정지분포 면적", resultRowsToTable(analysisData.summaries.planAreas, areaColumns)],
    sectionDistance: ["단면도 정지분포 거리", resultRowsToTable(analysisData.summaries.sectionDistances, sectionColumns)],
    surface: ["지면종류별 분석결과", resultRowsToTable(analysisData.summaries.bySurface, surfaceColumns)],
    size: ["암석크기별 분석결과", resultRowsToTable(analysisData.summaries.bySize, sizeColumns)],
    shape: ["암석형태별 분석결과", resultRowsToTable(analysisData.summaries.byShape, shapeColumns)],
    sizeShape: ["크기·형태 복합분석", resultRowsToTable(analysisData.summaries.bySizeShape, sizeShapeColumns)],
    measurements: ["사용자 측정 결과", measurementResultsHtml()],
    current: ["현재 선택 결과", renderSummaryStats(summary)],
  };
  const [title, table] = views[view] || views.current;
  showResultPanel(title);
  metrics.resultTable.innerHTML = table;
  updateMenuPanelStats();
}
function setMenuPanel(title, html) {
  metrics.menuPanelTitle.textContent = "메뉴 설정";
  metrics.menuPanelContent.innerHTML = html ? `<div class="panel-subtitle">${escapeHtml(title)}</div>${html}` : "";
  metrics.menuPanelContent.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      runCommand(button.dataset.action);
    });
  });
  bindMenuPanelInputs();
  syncCommandButtonState();
}

function updateMenuPanelStats() {
  if (!metrics.menuPanelContent.dataset.dynamicStats) return;
  const summary = controls.source.value === "all" ? analysisData.summaries.overall : summarizeRows(filteredRows, controls.source.value);
  metrics.menuPanelContent.innerHTML = renderSummaryStats(summary);
}

function surfaceChoicesHtml(current = controls.surfacePreset.value) {
  return Object.entries(labels.surface)
    .filter(([key]) => key !== "mixed")
    .map(([key, label]) => `<button type="button" class="wide-button ${current === key ? "is-selected" : ""}" data-surface-choice="${key}">${label}</button>`)
    .join("");
}

function sourceSelectOptions(type = "all") {
  const candidates = sourceLocations.filter((source) => type === "all" || (type === "range" ? source.type === "range" : source.type !== "range"));
  return [`<option value="">선택</option>`, ...candidates.map((source) => `<option value="${escapeHtml(source.id)}">${escapeHtml(source.name)} (${source.id})</option>`)].join("");
}

function surfaceAreaSelectOptions() {
  return [`<option value="">선택</option>`, ...surfaceAreas.map((area, index) => `<option value="${index}">${escapeHtml(area.name)}</option>`)].join("");
}

function outputSettingsHtml() {
  return `
    <p class="mini-label">낙석결과 개별 출력</p>
    <div class="check-grid">
      <label class="check-line"><input type="checkbox" checked />낙석거리 분석 결과</label>
      <label class="check-line"><input type="checkbox" checked />낙석범위 분석 결과</label>
      <label class="check-line"><input type="checkbox" checked />암석크기별 분석 결과</label>
      <label class="check-line"><input type="checkbox" checked />암석형태별 분석 결과</label>
      <label class="check-line"><input type="checkbox" checked />단면 분석 결과</label>
      <label class="check-line"><input type="checkbox" checked />낙석 궤적·정지점 좌표</label>
    </div>
    <p class="mini-label">창별 화면 출력</p>
    <label>출력 범위
      <select id="panelOutputExtent">
        <option value="current">현재 확대 화면 출력</option>
        <option value="full">전체 지형 화면 출력</option>
        <option value="selection">선택 영역 출력</option>
      </select>
    </label>
    <label>출력 대상
      <select id="panelOutputTarget">
        <option value="terrain">1번 3D 지형창</option>
        <option value="plan">2번 평면도</option>
        <option value="section">3번 단면도</option>
        <option value="results">분석결과 표</option>
      </select>
    </label>
    <div class="inline-grid">
      <label>이미지 형식
        <select id="panelImageFormat">
          <option value="png">PNG</option>
          <option value="jpg">JPG</option>
        </select>
      </label>
      <label>해상도
        <select id="panelDpi">
          <option value="300">300dpi</option>
          <option value="600" selected>600dpi</option>
          <option value="1200">1200dpi</option>
        </select>
      </label>
    </div>
    <label>벡터 형식
      <select id="panelVectorFormat">
        <option value="geojson">GeoJSON</option>
        <option value="dxf">DXF</option>
        <option value="svg">SVG</option>
      </select>
    </label>
  `;
}

function zoomPercentForView(view) {
  if (view === "terrain") return Math.round(terrain3d.zoom * 100);
  if (view === "plan") return Math.round(planView.scale * 100);
  return Math.round(sectionView.scale * 100);
}

function zoomOptionsHtml(value) {
  return ZOOM_STEPS.map((step) => `<option value="${step}" ${step === value ? "selected" : ""}>${step}%</option>`).join("");
}

function zoomControlHtml(view, label) {
  const percent = zoomPercentForView(view);
  return `
    <p class="mini-label">${label} 확대율</p>
    <div class="zoom-control" data-zoom-view="${view}">
      <button type="button" class="wide-button zoom-icon" data-zoom-delta="-1" title="축소">-</button>
      <select class="zoom-select" aria-label="${label} 확대율 선택">${zoomOptionsHtml(percent)}</select>
      <button type="button" class="wide-button zoom-icon" data-zoom-delta="1" title="확대">+</button>
      <input type="number" class="zoom-input" min="${ZOOM_MIN_PERCENT}" max="${ZOOM_MAX_PERCENT}" value="${percent}" aria-label="${label} 확대율 직접 입력" />
      <span>%</span>
      <button type="button" class="wide-button zoom-fit" data-zoom-fit="true">맞춤</button>
      <button type="button" class="wide-button zoom-reset" data-zoom-percent="100">100%</button>
    </div>
  `;
}

function setMenuPanelForMenu(menuName) {
  const normalizedMenuName = menuName === "분석 실행/결과" ? "분석결과" : menuName;
  currentMenuContext = normalizedMenuName;
  const panels = {
    파일: `
      <div class="button-grid">
        <button type="button" class="wide-button" data-action="loadTerrainUnified">3D 지형자료 불러오기</button>
        <button type="button" class="wide-button" data-action="openProject">프로젝트 열기</button>
        <button type="button" class="wide-button" data-action="saveProject">프로젝트 저장</button>
        <button type="button" class="wide-button" data-action="saveProjectAs">다른 이름으로 저장</button>
        <button type="button" class="wide-button" data-action="exitApp">종료</button>
      </div>
      <p class="panel-note">파일 메뉴는 3D 지형자료와 프로젝트 열기/저장만 담당합니다. 분석결과 출력은 분석결과 메뉴에서 실행합니다.</p>
    `,
    지면종류: `
      <p class="panel-note">암반, 토사, 나무, 초지를 3D 지형 위에 복합 범위로 지정합니다.</p>
      <div class="button-grid">${surfaceChoicesHtml()}</div>
      <label>지면종류
        <select id="panelSurfacePreset">
          <option value="rock">암반</option>
          <option value="soil">토사</option>
          <option value="tree">나무</option>
          <option value="grass">초지</option>
        </select>
      </label>
      <label>범위 지정 방식
        <select id="panelSurfaceDrawMode">
          <option value="polygon">폴리곤</option>
          <option value="free">자유선</option>
        </select>
      </label>
      <div class="color-row">
        <button type="button" class="color-swatch" data-surface-color="#8d8f93" style="background:#8d8f93" title="암반"></button>
        <button type="button" class="color-swatch" data-surface-color="#936238" style="background:#936238" title="토사"></button>
        <button type="button" class="color-swatch" data-surface-color="#245c35" style="background:#245c35" title="나무"></button>
        <button type="button" class="color-swatch" data-surface-color="#7cc66b" style="background:#7cc66b" title="초지"></button>
      </div>
      <label>사용자 색상
        <input type="color" id="panelSurfaceColor" value="#8d8f93" />
      </label>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="startSurfaceDrawing">범위 지정 시작</button>
        <button type="button" class="wide-button" data-action="finishRange">적용</button>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="editSelectedSurfaceArea">수정</button>
        <button type="button" class="wide-button" data-action="toggleSurfaceOverlay">표시 / 숨김</button>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="clearSurfaceAreas">초기화</button>
        <button type="button" class="wide-button" data-action="cancelSelection">취소</button>
      </div>
      <p class="mini-label">지정된 지면종류 구역</p>
      ${surfaceRegionTableHtml()}
    `,
    낙석지점: `
      <label>이름
        <input type="text" id="panelSourceName" value="${escapeHtml(controls.sourceName.value || "암반-1")}" />
      </label>
      <div class="inline-grid">
        <label>X 좌표 <input type="number" id="panelCoordX" step="0.1" value="${escapeHtml(controls.coordX.value)}" /></label>
        <label>Y 좌표 <input type="number" id="panelCoordY" step="0.1" value="${escapeHtml(controls.coordY.value)}" /></label>
      </div>
      <label>범위 지정 방식
        <select id="panelRangeMode">
          <option value="polygon">폴리곤</option>
          <option value="free">자유곡선</option>
        </select>
      </label>
      <div class="button-grid">
        <button type="button" class="wide-button" data-action="selectPoint">낙석지점 지정</button>
        <button type="button" class="wide-button" data-action="selectRange">낙석범위 지정</button>
        <button type="button" class="wide-button" data-action="addCoordinateFromPanel">좌표지점 지정</button>
        <button type="button" class="wide-button" data-action="toggleSectionLine">단면선 표시 / 숨김</button>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="finishRange">범위 적용</button>
        <button type="button" class="wide-button" data-action="cancelSelection">취소</button>
      </div>
    `,
    암석: `
      ${rockSelectionCheckboxesHtml()}
      <p class="mini-label">암석크기별 직경·중량</p>
      ${rockPropertiesTableHtml()}
      <div class="inline-grid">
        <label>대표 가로 m <input type="number" id="panelRockWidth" min="0.1" max="50" step="0.1" value="${escapeHtml(controls.rockWidth.value)}" /></label>
        <label>대표 세로 m <input type="number" id="panelRockLength" min="0.1" max="50" step="0.1" value="${escapeHtml(controls.rockLength.value)}" /></label>
        <label>대표 높이 m <input type="number" id="panelRockHeight" min="0.1" max="50" step="0.1" value="${escapeHtml(controls.rockHeight.value)}" /></label>
        <label>기본 중량 t <input type="number" id="panelRockWeight" min="0.01" step="0.01" value="${escapeHtml(controls.rockWeight.value)}" /></label>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="applyRockSettingsFromPanel">암석 조건 적용</button>
        <button type="button" class="wide-button" data-action="applyAnalysisCombinations">분석조합 적용</button>
      </div>
      <div id="analysisCombinationTable">${analysisCombinationSummaryHtml()}</div>
    `,
    분석결과: `
      <p class="panel-note">분석 항목을 1개 이상 선택한 뒤 [분석실행]을 누르면 공통 분석 결과가 저장되고 1번·2번·3번 창이 함께 갱신됩니다.</p>
      <div class="check-grid analysis-type-grid">${analysisTypeCheckboxesHtml()}</div>
      <div class="analysis-run-block">
        <div class="inline-actions">
          <button type="button" class="wide-button run-button result-run-button" data-action="runAnalysis">분석실행</button>
          <button type="button" class="wide-button" data-action="showSavedAnalysisResults">분석결과</button>
        </div>
      </div>
      <p class="mini-label">생성된 분석조합</p>
      <div id="analysisCombinationTable">${analysisCombinationSummaryHtml()}</div>
      ${outputSettingsHtml()}
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="exportExcel">엑셀 결과 출력</button>
        <button type="button" class="wide-button" data-action="exportHighResImage">창별 이미지 출력</button>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="exportVectorFile">벡터파일 출력</button>
        <button type="button" class="wide-button" data-action="exportIndividualDrawing">개별 낙석 도면 출력</button>
      </div>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="refreshResults">결과 새로고침</button>
        <button type="button" class="wide-button" data-action="clearResults">결과 초기화</button>
      </div>
    `,
    도구: `
      <button type="button" class="wide-button" data-action="showDistanceResult">낙석거리 측정</button>
      <button type="button" class="wide-button" data-action="showRangeArea">낙석범위 면적 측정</button>
      <button type="button" class="wide-button" data-action="measureDistance">사용자 지정 거리 측정</button>
      <button type="button" class="wide-button" data-action="measureAreaTool">사용자 지정 면적 측정</button>
      <div class="inline-actions">
        <button type="button" class="wide-button" data-action="copyMeasurement">측정값 복사</button>
        <button type="button" class="wide-button" data-action="saveMeasurement">측정값 저장</button>
      </div>
      <button type="button" class="wide-button" data-action="clearMeasurements">측정 초기화</button>
    `,
    선택수정: `
      <label>낙석지점
        <select id="panelEditSource">${sourceSelectOptions("point")}</select>
      </label>
      <label>낙석범위
        <select id="panelEditRange">${sourceSelectOptions("range")}</select>
      </label>
      <label>지면종류 범위
        <select id="panelEditSurface">${surfaceAreaSelectOptions()}</select>
      </label>
      <label>수정 이름
        <input type="text" id="panelEditName" placeholder="선택 객체 이름" />
      </label>
      <div class="button-grid">
        <button type="button" class="wide-button" data-action="deleteSelectedSourceFromPanel">낙석지점 지우기</button>
        <button type="button" class="wide-button" data-action="applySourceEditFromPanel">낙석지점 수정하기</button>
        <button type="button" class="wide-button" data-action="deleteSelectedRange">낙석범위 지우기</button>
        <button type="button" class="wide-button" data-action="applyRangeEditFromPanel">낙석범위 수정하기</button>
        <button type="button" class="wide-button" data-action="deleteSelectedSurfaceArea">지면종류 범위 지우기</button>
        <button type="button" class="wide-button" data-action="applySurfaceEditFromPanel">지면종류 범위 수정하기</button>
      </div>
    `,
    보기: `
      <div class="button-grid">
        <button type="button" class="wide-button" data-action="showTerrainView">3D 지형 표시</button>
        <button type="button" class="wide-button" data-action="showPlanView">평면도 표시</button>
        <button type="button" class="wide-button" data-action="showSectionView">단면도 표시</button>
        <button type="button" class="wide-button" data-action="togglePaths">낙석궤적 표시</button>
        <button type="button" class="wide-button" data-action="toggleStopPoints">최종 정지점 표시</button>
        <button type="button" class="wide-button" data-action="toggleStopHull">정지점 외곽선 표시</button>
        <button type="button" class="wide-button" data-action="toggleSectionLine">단면선 표시</button>
        <button type="button" class="wide-button" data-action="toggleNorthIndicator">방위표 표시 / 숨김</button>
        <button type="button" class="wide-button" data-action="toggleScaleBar">스케일바 표시 / 숨김</button>
        <button type="button" class="wide-button" data-action="fitView">전체보기</button>
      </div>
      ${zoomControlHtml("terrain", "1번 3D 분석지형")}
      ${zoomControlHtml("plan", "2번 평면도")}
      ${zoomControlHtml("section", "3번 단면도")}
    `,
    창: `
      <div class="button-grid">
        <button type="button" class="wide-button" data-action="layoutDefault">기본 창 구성</button>
        <button type="button" class="wide-button" data-action="layoutTerrainOnly">1번 3D 분석지형 창 전체 보기</button>
        <button type="button" class="wide-button" data-action="layoutPlanOnly">2번 평면도 창 전체 보기</button>
        <button type="button" class="wide-button" data-action="layoutSectionOnly">3번 단면도 창 전체 보기</button>
        <button type="button" class="wide-button" data-action="layoutResultsFull">4번 분석결과 창 전체 화면 보기</button>
        <button type="button" class="wide-button" data-action="layoutTerrainPlan">1번 + 2번 보기</button>
        <button type="button" class="wide-button" data-action="layoutTerrainSection">1번 + 3번 보기</button>
        <button type="button" class="wide-button" data-action="layoutPlanSection">2번 + 3번 보기</button>
        <button type="button" class="wide-button" data-action="layoutAll">전체 창 보기</button>
        <button type="button" class="wide-button" data-action="layoutReset">창 크기 초기화</button>
        <button type="button" class="wide-button" data-action="layoutReset">창 배치 초기화</button>
      </div>
    `,
    도움말: `
      <button type="button" class="wide-button" data-action="openHelpPdf">사용방법 PDF 열기</button>
      <button type="button" class="wide-button" data-action="searchHelpPdf">사용방법 PDF 검색</button>
      <button type="button" class="wide-button" data-action="showHelpByMenu">메뉴별 사용방법 보기</button>
      <button type="button" class="wide-button" data-action="showVersionInfo">버전 정보</button>
      <button type="button" class="wide-button" data-action="showCopyrightInfo">저작권 정보</button>
    `,
  };
  const panelTitles = {
    파일: "파일 설정",
    지면종류: "지면종류 설정",
    낙석지점: "낙석지점 설정",
    암석: "암석 설정",
    분석결과: "분석 실행/결과 설정",
    도구: "도구 설정",
    선택수정: "선택영역 수정",
    보기: "보기 설정",
    창: "창 설정",
    도움말: "도움말 설정",
  };
  setMenuPanel(panelTitles[normalizedMenuName] || normalizedMenuName, panels[normalizedMenuName] || renderSummaryStats(analysisData.summaries.overall));
  if (!panels[normalizedMenuName]) metrics.menuPanelContent.dataset.dynamicStats = "true";
  else delete metrics.menuPanelContent.dataset.dynamicStats;
}

function rgbaToHex(rgba, fallback = "#8d8f93") {
  const match = String(rgba || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!match) return fallback;
  return `#${[match[1], match[2], match[3]]
    .map((value) => clamp(Number(value), 0, 255).toString(16).padStart(2, "0"))
    .join("")}`;
}

function bindMenuPanelInputs() {
  const surfaceSelect = document.querySelector("#panelSurfacePreset");
  const surfaceMode = document.querySelector("#panelSurfaceDrawMode");
  const rangeMode = document.querySelector("#panelRangeMode");
  const colorInput = document.querySelector("#panelSurfaceColor");
  if (surfaceSelect) {
    surfaceSelect.value = controls.surfacePreset.value;
    surfaceSelect.addEventListener("change", () => {
      controls.surfacePreset.value = surfaceSelect.value;
      applySurfacePreset();
      const nextColor = rgbaToHex(surfacePresets[surfaceSelect.value]?.color);
      if (colorInput) colorInput.value = nextColor;
      pendingSurfaceColor = nextColor;
      metrics.status.textContent = `${labels.surface[surfaceSelect.value]} 지면종류 선택`;
    });
  }
  if (surfaceMode) {
    surfaceMode.value = controls.surfaceDrawMode.value;
    surfaceMode.addEventListener("change", () => {
      controls.surfaceDrawMode.value = surfaceMode.value;
      surfaceDraft = [];
      rangeDraft = [];
      draw();
    });
  }
  if (rangeMode) {
    rangeMode.value = controls.surfaceDrawMode.value;
    rangeMode.addEventListener("change", () => {
      controls.surfaceDrawMode.value = rangeMode.value;
      rangeDraft = [];
      draw();
    });
  }
  if (colorInput) {
    colorInput.value = rgbaToHex(surfacePresets[controls.surfacePreset.value]?.color);
    pendingSurfaceColor = colorInput.value;
    colorInput.addEventListener("input", () => {
      pendingSurfaceColor = colorInput.value;
    });
  }
  metrics.menuPanelContent.querySelectorAll("[data-surface-choice]").forEach((button) => {
    button.addEventListener("click", () => {
      const value = button.dataset.surfaceChoice;
      controls.surfacePreset.value = value;
      if (surfaceSelect) surfaceSelect.value = value;
      applySurfacePreset();
      const nextColor = rgbaToHex(surfacePresets[value]?.color);
      pendingSurfaceColor = nextColor;
      if (colorInput) colorInput.value = nextColor;
      metrics.menuPanelContent.querySelectorAll("[data-surface-choice]").forEach((item) => item.classList.toggle("is-selected", item === button));
      metrics.status.textContent = `${labels.surface[value]} 지면종류 선택`;
    });
  });
  metrics.menuPanelContent.querySelectorAll("[data-surface-color]").forEach((button) => {
    button.addEventListener("click", () => {
      pendingSurfaceColor = button.dataset.surfaceColor;
      if (colorInput) colorInput.value = pendingSurfaceColor;
      metrics.menuPanelContent.querySelectorAll("[data-surface-color]").forEach((item) => item.classList.toggle("is-selected", item === button));
    });
  });
  const panelSourceName = document.querySelector("#panelSourceName");
  const panelCoordX = document.querySelector("#panelCoordX");
  const panelCoordY = document.querySelector("#panelCoordY");
  const panelRangePointCount = document.querySelector("#panelRangePointCount");
  const panelRangeSpacing = document.querySelector("#panelRangeSpacing");
  if (panelSourceName) panelSourceName.addEventListener("input", () => (controls.sourceName.value = panelSourceName.value));
  if (panelCoordX) panelCoordX.addEventListener("input", () => (controls.coordX.value = panelCoordX.value));
  if (panelCoordY) panelCoordY.addEventListener("input", () => (controls.coordY.value = panelCoordY.value));
  if (panelRangePointCount) panelRangePointCount.addEventListener("input", () => (controls.rangePointCount.value = panelRangePointCount.value));
  if (panelRangeSpacing) panelRangeSpacing.addEventListener("input", () => (controls.rangeSpacing.value = panelRangeSpacing.value));
  const rockShape = document.querySelector("#panelRockShape");
  const rockWidth = document.querySelector("#panelRockWidth");
  const rockLength = document.querySelector("#panelRockLength");
  const rockHeight = document.querySelector("#panelRockHeight");
  const rockWeight = document.querySelector("#panelRockWeight");
  if (rockShape) rockShape.value = controls.rockShape.value;
  if (rockShape) rockShape.addEventListener("change", () => (controls.rockShape.value = rockShape.value));
  if (rockWidth) rockWidth.addEventListener("input", () => (controls.rockWidth.value = rockWidth.value));
  if (rockLength) rockLength.addEventListener("input", () => (controls.rockLength.value = rockLength.value));
  if (rockHeight) rockHeight.addEventListener("input", () => (controls.rockHeight.value = rockHeight.value));
  if (rockWeight) rockWeight.addEventListener("input", () => (controls.rockWeight.value = rockWeight.value));
  metrics.menuPanelContent.querySelectorAll(".rock-size-check, .rock-shape-check").forEach((box) => {
    box.addEventListener("change", () => {
      syncRockSelectionsFromUi();
      const table = document.querySelector("#analysisCombinationTable");
      if (table) table.innerHTML = analysisCombinationSummaryHtml();
      metrics.status.textContent = `암석 조건 선택 변경 · ${selectedRockSizes.length}개 크기 × ${selectedRockShapes.length}개 형태`;
    });
  });
  metrics.menuPanelContent.querySelectorAll(".rock-size-property").forEach((input) => {
    input.addEventListener("input", () => {
      updateRockSizePropertiesFromPanel();
      const table = document.querySelector("#analysisCombinationTable");
      if (table) table.innerHTML = analysisCombinationSummaryHtml();
    });
  });
  metrics.menuPanelContent.querySelectorAll(".analysis-type-check").forEach((box) => {
    box.addEventListener("change", () => {
      updateAnalysisSelectionFromUi();
      if (!selectedAnalysisTypes.length) metrics.status.textContent = "선택한 분석 항목이 없습니다. 분석 항목을 1개 이상 선택해 주세요.";
      else metrics.status.textContent = `${selectedAnalysisTypes.map((key) => analysisTypeDefinitions[key]?.label || key).join(", ")} 선택됨`;
    });
  });
  metrics.menuPanelContent.querySelectorAll(".zoom-control").forEach((group) => {
    const view = group.dataset.zoomView;
    const select = group.querySelector(".zoom-select");
    const input = group.querySelector(".zoom-input");
    const applyValue = (value) => {
      const percent = applyZoomForView(view, value);
      if (select) {
        const custom = select.querySelector("[data-custom]");
        if (!ZOOM_STEPS.includes(percent)) {
          const option = custom || document.createElement("option");
          option.dataset.custom = "true";
          option.value = String(percent);
          option.textContent = `${percent}%`;
          if (!custom) select.appendChild(option);
        } else {
          custom?.remove();
        }
        select.value = String(percent);
      }
      if (input) input.value = String(percent);
    };
    if (select) select.addEventListener("change", () => applyValue(select.value));
    if (input) {
      input.addEventListener("change", () => applyValue(input.value));
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") applyValue(input.value);
      });
    }
    group.querySelectorAll("[data-zoom-delta]").forEach((button) => {
      button.addEventListener("click", () => {
        const current = zoomPercentForView(view);
        const direction = Number(button.dataset.zoomDelta);
        const next = direction > 0
          ? ZOOM_STEPS.find((step) => step > current) || ZOOM_MAX_PERCENT
          : [...ZOOM_STEPS].reverse().find((step) => step < current) || ZOOM_MIN_PERCENT;
        applyValue(next);
      });
    });
    group.querySelector("[data-zoom-fit]")?.addEventListener("click", () => fitZoomForView(view));
    group.querySelector("[data-zoom-percent]")?.addEventListener("click", () => applyValue(100));
  });
  setRockCheckboxStates();
  updateAnalysisSelectionFromUi();  syncResultChoiceButtons();
}

function applyPendingSurfaceColor() {
  const rgba = hexToRgba(pendingSurfaceColor, controls.surfacePreset.value === "tree" ? 0.38 : 0.34);
  if (!rgba) return;
  surfacePresets[controls.surfacePreset.value].color = rgba;
  draw();
}

function startSurfaceDrawing() {
  applyPendingSurfaceColor();
  setActiveTool("surface");
}

function cancelSelection() {
  rangeDraft = [];
  surfaceDraft = [];
  areaMeasureDraft = [];
  activeTool = null;
  syncCommandButtonState();
  draw();
  metrics.status.textContent = "현재 선택 작업을 취소했습니다";
}

function addCoordinateFromPanel() {
  const name = document.querySelector("#panelSourceName")?.value ?? controls.sourceName.value;
  const x = document.querySelector("#panelCoordX")?.value ?? controls.coordX.value;
  const y = document.querySelector("#panelCoordY")?.value ?? controls.coordY.value;
  controls.sourceName.value = name;
  controls.coordX.value = x;
  controls.coordY.value = y;
  addPointSource(name, x, y);
}

function applyRockSettingsFromPanel() {
  const shape = document.querySelector("#panelRockShape")?.value;
  const width = document.querySelector("#panelRockWidth")?.value;
  const length = document.querySelector("#panelRockLength")?.value;
  const height = document.querySelector("#panelRockHeight")?.value;
  const weight = document.querySelector("#panelRockWeight")?.value;
  if (shape) controls.rockShape.value = shape;
  if (width) controls.rockWidth.value = width;
  if (length) controls.rockLength.value = length;
  if (height) controls.rockHeight.value = height;
  if (weight) controls.rockWeight.value = weight;
  updateRockSizePropertiesFromPanel();
  syncRockSelectionsFromUi();
  buildAnalysisCombinations();
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = `암석 조건을 적용했습니다 · ${analysisCombinations.length}개 분석조합`;
}

function buildTerrain(width, height) {
  if (terrainPreview?.values?.length) {
    terrainCache = {
      width,
      height,
      cols: terrainPreview.values[0].length,
      rows: terrainPreview.values.length,
      values: terrainPreview.values,
    };
    terrainColorCache = null;
    terrainContourCache = null;
    return;
  }
  terrainCache = { width, height, cols: 0, rows: 0, values: [] };
  terrainColorCache = null;
  terrainContourCache = null;
}

function fillMissingTerrainValues(rows, fallbackValue) {
  const filled = rows.map((row) => row.map((value) => (Number.isFinite(value) ? value : NaN)));
  const height = filled.length;
  const width = filled[0]?.length || 0;
  for (let pass = 0; pass < 3; pass += 1) {
    for (let row = 0; row < height; row += 1) {
      for (let col = 0; col < width; col += 1) {
        if (Number.isFinite(filled[row][col])) continue;
        let sum = 0;
        let count = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            if (!dx && !dy) continue;
            const neighbor = filled[row + dy]?.[col + dx];
            if (Number.isFinite(neighbor)) {
              sum += neighbor;
              count += 1;
            }
          }
        }
        if (count) filled[row][col] = sum / count;
      }
    }
  }
  return filled.map((row) => row.map((value) => (Number.isFinite(value) ? value : fallbackValue)));
}

function draw() {
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(720, Math.floor(rect.width * ratio));
  const height = Math.max(460, Math.floor(rect.height * ratio));
  if (canvas.width !== width || canvas.height !== height || !terrainCache) {
    canvas.width = width;
    canvas.height = height;
    buildTerrain(width, height);
  }

  ctx.clearRect(0, 0, width, height);
  if (!terrainPreview) {
    drawEmptyTerrain(width, height);
    drawPlan();
    drawSection();
    return;
  }
  drawTerrain(width, height);
  if (controls.valley.checked) drawValley(width, height);
  if (controls.surfaceOverlay.checked) drawSurfaceAreas(width, height);
  if (controls.sectionLine.checked) drawAutoSectionLine(width, height);
  drawStopRange(width, height);
  if (controls.paths.checked) drawPaths(width, height);
  drawRanges(width, height);
  drawSurfaceDraft(width, height);
  drawAreaMeasureDraft(width, height);
  drawSources(width, height);
  drawMeasurement(width, height);
  drawScaleCompass(width, height);
  drawTerrainAnalysisTitle(width, height);
  drawPlan();
}

function drawTerrainAnalysisTitle(width, height) {
  if (!currentAnalysisTitle) return;
  ctx.save();
  ctx.font = "bold 15px Malgun Gothic, Segoe UI";
  ctx.textAlign = "right";
  ctx.textBaseline = "bottom";
  const text = currentAnalysisTitle;
  const x = width - 18;
  const y = height - 18;
  const measured = ctx.measureText(text).width;
  ctx.fillStyle = "rgba(0,0,0,0.52)";
  ctx.fillRect(x - measured - 16, y - 25, measured + 24, 32);
  ctx.fillStyle = "#f7fbff";
  ctx.fillText(text, x, y - 4);
  ctx.restore();
}

function drawTerrain(width, height) {
  const { cols, rows, values } = terrainCache;
  if (!cols || !rows) return;
  const mode = currentRenderMode();
  const mainMode = mode === "combined" && !controls.contours.checked ? "color" : mode;
  drawTerrainSurface3D(width, height, cols, rows, values, mainMode);
}

function drawTerrainSurface3D(width, height, cols, rows, values, mode) {
  const stats = terrainElevationStats();
  const lod = terrainLodForZoom();
  const step = Math.max(1, Math.ceil(Math.max(cols, rows) / lod.targetCells));
  const cells = [];
  for (let row = 0; row < rows - step; row += step) {
    for (let col = 0; col < cols - step; col += step) {
      const z00 = values[row][col];
      const z10 = values[row][col + step];
      const z11 = values[row + step][col + step];
      const z01 = values[row + step][col];
      if (![z00, z10, z11, z01].every(Number.isFinite)) continue;
      const p00 = projectTerrain3D(gridWorldX(col, cols), gridWorldY(row, rows), z00, width, height, stats);
      const p10 = projectTerrain3D(gridWorldX(col + step, cols), gridWorldY(row, rows), z10, width, height, stats);
      const p11 = projectTerrain3D(gridWorldX(col + step, cols), gridWorldY(row + step, rows), z11, width, height, stats);
      const p01 = projectTerrain3D(gridWorldX(col, cols), gridWorldY(row + step, rows), z01, width, height, stats);
      const minX = Math.min(p00.x, p10.x, p11.x, p01.x);
      const maxX = Math.max(p00.x, p10.x, p11.x, p01.x);
      const minY = Math.min(p00.y, p10.y, p11.y, p01.y);
      const maxY = Math.max(p00.y, p10.y, p11.y, p01.y);
      if (maxX < -24 || minX > width + 24 || maxY < -24 || minY > height + 24) continue;
      const avg = (z00 + z10 + z11 + z01) / 4;
      const normalized = (avg - stats.min) / Math.max(1e-9, stats.range);
      cells.push({
        points: [p00, p10, p11, p01],
        depth: (p00.depth + p10.depth + p11.depth + p01.depth) / 4,
        color: elevationColor(normalized, 0.72 + normalized * 0.1),
      });
    }
  }

  cells.sort((a, b) => a.depth - b.depth);
  ctx.save();
  ctx.fillStyle = "#07101f";
  ctx.fillRect(0, 0, width, height);
  cells.forEach((cell) => {
    ctx.beginPath();
    cell.points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    if (mode === "contour") {
      ctx.fillStyle = "rgba(8,18,31,0.96)";
    } else {
      ctx.fillStyle = `rgb(${cell.color.r}, ${cell.color.g}, ${cell.color.b})`;
    }
    ctx.fill();
  });

  drawTerrainMesh3D(width, height, cols, rows, values, stats, step * 4);
  if (mode !== "color") drawTerrainContours3D(width, height, cols, rows, values, stats, step * 2);
  draw3DHelpLabels(width, height);
  ctx.restore();
}

function terrainElevationStats() {
  return {
    min: Number(terrainPreview?.minElevation ?? 0),
    max: Number(terrainPreview?.maxElevation ?? 1),
    range: Math.max(1e-9, Number(terrainPreview?.maxElevation ?? 1) - Number(terrainPreview?.minElevation ?? 0)),
  };
}

function gridWorldX(col, cols) {
  return world.minX + (col / Math.max(1, cols - 1)) * (world.maxX - world.minX);
}

function gridWorldY(row, rows) {
  return world.minY + (row / Math.max(1, rows - 1)) * (world.maxY - world.minY);
}

function projectTerrain3D(x, y, z, width, height, stats = terrainElevationStats()) {
  if (!Number.isFinite(z)) z = stats.min;
  const span = Math.max(world.maxX - world.minX, world.maxY - world.minY, 1e-9);
  const centerX = (world.minX + world.maxX) / 2;
  const centerY = (world.minY + world.maxY) / 2;
  const nx = (x - centerX) / span;
  const ny = (y - centerY) / span;
  const nz = ((z - stats.min) / stats.range - 0.5) * terrain3d.vertical;
  const cosYaw = Math.cos(terrain3d.yaw);
  const sinYaw = Math.sin(terrain3d.yaw);
  const rx = nx * cosYaw - ny * sinYaw;
  const ry = nx * sinYaw + ny * cosYaw;
  const sinPitch = Math.sin(terrain3d.pitch);
  const cosPitch = Math.cos(terrain3d.pitch);
  const scale = Math.min(width, height) * 1.05 * terrain3d.zoom;
  return {
    x: width / 2 + rx * scale + terrain3d.offsetX,
    y: height * 0.58 + (ry * sinPitch - nz * cosPitch) * scale + terrain3d.offsetY,
    depth: ry * cosPitch + nz * sinPitch,
  };
}

function drawTerrainMesh3D(width, height, cols, rows, values, stats, step) {
  ctx.strokeStyle = "rgba(255,255,255,0.13)";
  ctx.lineWidth = 0.8;
  for (let row = 0; row < rows; row += step) {
    drawTerrainGridLine3D(width, height, cols, rows, values, stats, row, true, step);
  }
  for (let col = 0; col < cols; col += step) {
    drawTerrainGridLine3D(width, height, cols, rows, values, stats, col, false, step);
  }
}

function drawTerrainGridLine3D(width, height, cols, rows, values, stats, fixed, horizontal, step) {
  ctx.beginPath();
  let started = false;
  const count = horizontal ? cols : rows;
  for (let i = 0; i < count; i += step) {
    const row = horizontal ? fixed : i;
    const col = horizontal ? i : fixed;
    const z = values[Math.min(row, rows - 1)]?.[Math.min(col, cols - 1)];
    if (!Number.isFinite(z)) {
      started = false;
      continue;
    }
    const p = projectTerrain3D(gridWorldX(col, cols), gridWorldY(row, rows), z, width, height, stats);
    if (!started) {
      ctx.moveTo(p.x, p.y);
      started = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.stroke();
}

function drawTerrainContours3D(width, height, cols, rows, values, stats, step) {
  const levels = Array.from({ length: 22 }, (_, index) => stats.min + ((index + 1) / 23) * stats.range);
  ctx.save();
  ctx.strokeStyle = "rgba(245,251,255,0.82)";
  ctx.lineWidth = 1.15;
  levels.forEach((level, levelIndex) => {
    ctx.globalAlpha = levelIndex % 5 === 0 ? 0.95 : 0.62;
    let labelPlaced = false;
    for (let row = 0; row < rows - step; row += step) {
      for (let col = 0; col < cols - step; col += step) {
        const z00 = values[row][col];
        const z10 = values[row][col + step];
        const z11 = values[row + step][col + step];
        const z01 = values[row + step][col];
        if (![z00, z10, z11, z01].every(Number.isFinite)) continue;
        const points = [];
        addContourPoint3D(points, level, z00, z10, col, row, col + step, row, cols, rows, width, height, stats);
        addContourPoint3D(points, level, z10, z11, col + step, row, col + step, row + step, cols, rows, width, height, stats);
        addContourPoint3D(points, level, z11, z01, col + step, row + step, col, row + step, cols, rows, width, height, stats);
        addContourPoint3D(points, level, z01, z00, col, row + step, col, row, cols, rows, width, height, stats);
        if (points.length >= 2) {
          ctx.beginPath();
          ctx.moveTo(points[0].x, points[0].y);
          ctx.lineTo(points[1].x, points[1].y);
          ctx.stroke();
          if (!labelPlaced && levelIndex % 5 === 0 && row > rows * 0.15 && col > cols * 0.15) {
            const lx = (points[0].x + points[1].x) / 2;
            const ly = (points[0].y + points[1].y) / 2;
            ctx.save();
            ctx.globalAlpha = 1;
            ctx.font = "10px Malgun Gothic, Segoe UI";
            const label = `EL. ${Math.round(level)}m`;
            const w = ctx.measureText(label).width;
            ctx.fillStyle = "rgba(7,16,31,0.72)";
            ctx.fillRect(lx + 4, ly - 13, w + 8, 14);
            ctx.fillStyle = "#f7fbff";
            ctx.fillText(label, lx + 8, ly - 3);
            ctx.restore();
            labelPlaced = true;
          }
        }
        if (points.length >= 4) {
          ctx.beginPath();
          ctx.moveTo(points[2].x, points[2].y);
          ctx.lineTo(points[3].x, points[3].y);
          ctx.stroke();
        }
      }
    }
  });
  ctx.restore();
}

function addContourPoint3D(points, level, zA, zB, colA, rowA, colB, rowB, cols, rows, width, height, stats) {
  const minEdge = Math.min(zA, zB);
  const maxEdge = Math.max(zA, zB);
  if (level < minEdge || level > maxEdge || zA === zB) return;
  const t = (level - zA) / (zB - zA);
  const col = colA + (colB - colA) * t;
  const row = rowA + (rowB - rowA) * t;
  points.push(projectTerrain3D(gridWorldX(col, cols), gridWorldY(row, rows), level, width, height, stats));
}

function drawTerrainFrame3D(width, height, stats) {
  const corners = [
    projectTerrain3D(world.minX, world.minY, elevationAt(world.minX, world.minY), width, height, stats),
    projectTerrain3D(world.maxX, world.minY, elevationAt(world.maxX, world.minY), width, height, stats),
    projectTerrain3D(world.maxX, world.maxY, elevationAt(world.maxX, world.maxY), width, height, stats),
    projectTerrain3D(world.minX, world.maxY, elevationAt(world.minX, world.maxY), width, height, stats),
  ];
  ctx.strokeStyle = "rgba(255,255,255,0.78)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  corners.forEach((point, index) => {
    if (index === 0) ctx.moveTo(point.x, point.y);
    else ctx.lineTo(point.x, point.y);
  });
  ctx.closePath();
  ctx.stroke();
}

function draw3DHelpLabels(width, height) {
  ctx.fillStyle = "rgba(255,255,255,0.72)";
  ctx.font = "12px Malgun Gothic, Segoe UI";
  ctx.fillText("3D 분석지형", 18, 24);
}

function niceScaleLength(targetMeters) {
  const candidates = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];
  return candidates.reduce((best, candidate) => (Math.abs(candidate - targetMeters) < Math.abs(best - targetMeters) ? candidate : best), candidates[0]);
}

function drawScaleCompass(width, height) {
  if (!terrainPreview || (!displayOptions.north && !displayOptions.scaleBar)) return;
  const span = Math.max(world.maxX - world.minX, world.maxY - world.minY, 1e-9);
  const pixelsPerMeter = (Math.min(width, height) * 1.05 * terrain3d.zoom) / span;
  const barMeters = niceScaleLength(span / terrain3d.zoom * 0.15);
  const barPixels = clamp(barMeters * pixelsPerMeter, 54, 180);
  const left = 30;
  const bottom = height - 30;
  const compassX = left + 20;
  const compassY = bottom - 58;
  const northAngle = -terrain3d.yaw - Math.PI / 2;

  ctx.save();
  ctx.fillStyle = "rgba(0,0,0,0.52)";
  ctx.fillRect(left - 10, bottom - 94, Math.max(160, barPixels + 72), 82);
  ctx.strokeStyle = "#ffffff";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 2;
  if (displayOptions.north) {
    ctx.beginPath();
    ctx.moveTo(compassX, compassY);
    ctx.lineTo(compassX + Math.cos(northAngle) * 26, compassY + Math.sin(northAngle) * 26);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(compassX, compassY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = "bold 12px Malgun Gothic, Segoe UI";
    ctx.textAlign = "center";
    ctx.fillText("N", compassX + Math.cos(northAngle) * 34, compassY + Math.sin(northAngle) * 34 + 4);
  }
  ctx.textAlign = "left";
  ctx.font = "12px Malgun Gothic, Segoe UI";
  if (displayOptions.scaleBar) {
    ctx.fillText("0m", left, bottom - 12);
    ctx.fillText(`${barMeters.toLocaleString("ko-KR")}m`, left + barPixels - 8, bottom - 12);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(left, bottom);
    ctx.lineTo(left + barPixels, bottom);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTerrainRaster(targetCtx, map, cols, rows, values, mode) {
  const visible = {
    minX: Math.max(world.minX, map.view.minX),
    maxX: Math.min(world.maxX, map.view.maxX),
    minY: Math.max(world.minY, map.view.minY),
    maxY: Math.min(world.maxY, map.view.maxY),
  };
  if (visible.minX >= visible.maxX || visible.minY >= visible.maxY) return;
  const destination = projectWithMap(visible.minX, visible.minY, map);
  const drawW = (visible.maxX - visible.minX) * map.scale;
  const drawH = (visible.maxY - visible.minY) * map.scale;
  const source = sourceRectFromView(cols, rows, visible);
  targetCtx.save();
  targetCtx.imageSmoothingEnabled = false;
  targetCtx.fillStyle = "#07101f";
  targetCtx.fillRect(destination.x, destination.y, drawW, drawH);
  if (mode !== "contour") {
    targetCtx.drawImage(getTerrainColorRaster(cols, rows, values), source.x, source.y, source.w, source.h, destination.x, destination.y, drawW, drawH);
  }
  if (mode !== "color") {
    targetCtx.drawImage(getTerrainContourRaster(cols, rows, values), source.x, source.y, source.w, source.h, destination.x, destination.y, drawW, drawH);
  }
  targetCtx.restore();
}

function sourceRectFromView(cols, rows, view) {
  const spanX = Math.max(1e-9, world.maxX - world.minX);
  const spanY = Math.max(1e-9, world.maxY - world.minY);
  const x = clamp(((view.minX - world.minX) / spanX) * cols, 0, cols - 1);
  const y = clamp(((view.minY - world.minY) / spanY) * rows, 0, rows - 1);
  const x2 = clamp(((view.maxX - world.minX) / spanX) * cols, x + 1, cols);
  const y2 = clamp(((view.maxY - world.minY) / spanY) * rows, y + 1, rows);
  return { x, y, w: x2 - x, h: y2 - y };
}

function currentRenderMode() {
  return controls.renderMode?.value || "combined";
}

function shouldDrawContours() {
  const mode = currentRenderMode();
  return mode === "combined" && controls.contours.checked;
}

function drawEmptyTerrain(width, height) {
  ctx.save();
  ctx.fillStyle = "#07101f";
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x += Math.max(36, width / 18)) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y += Math.max(36, height / 14)) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }
  ctx.restore();
}

function getTerrainColorRaster(cols, rows, values) {
  const slopeOn = controls.slope.checked;
  const mode = currentRenderMode();
  if (terrainColorCache && terrainColorCache.cols === cols && terrainColorCache.rows === rows && terrainColorCache.slopeOn === slopeOn && terrainColorCache.mode === mode) {
    return terrainColorCache.canvas;
  }
  let min = Infinity;
  let max = -Infinity;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const value = values[row][col];
      if (Number.isFinite(value)) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) {
    min = 0;
    max = 1;
  }
  const raster = document.createElement("canvas");
  raster.width = cols;
  raster.height = rows;
  const rasterCtx = raster.getContext("2d");
  const image = rasterCtx.createImageData(cols, rows);
  const range = Math.max(1e-9, max - min);
  let offset = 0;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const value = values[row][col];
      if (!Number.isFinite(value)) {
        image.data[offset] = 5;
        image.data[offset + 1] = 9;
        image.data[offset + 2] = 20;
        image.data[offset + 3] = 255;
      } else {
        const v = (value - min) / range;
        const shade = slopeOn ? hillshadeAt(values, row, col, min, range) : 0.72;
        const color = elevationColor(v, shade);
        image.data[offset] = color.r;
        image.data[offset + 1] = color.g;
        image.data[offset + 2] = color.b;
        image.data[offset + 3] = 255;
      }
      offset += 4;
    }
  }
  rasterCtx.putImageData(image, 0, 0);
  terrainColorCache = { canvas: raster, cols, rows, slopeOn, mode };
  return raster;
}

function elevationColor(value, shade) {
  const stops = [
    { p: 0, r: 16, g: 55, b: 92 },
    { p: 0.22, r: 37, g: 112, b: 122 },
    { p: 0.44, r: 88, g: 151, b: 82 },
    { p: 0.64, r: 183, g: 157, b: 78 },
    { p: 0.82, r: 183, g: 103, b: 62 },
    { p: 1, r: 238, g: 226, b: 191 },
  ];
  let left = stops[0];
  let right = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i += 1) {
    if (value >= stops[i].p && value <= stops[i + 1].p) {
      left = stops[i];
      right = stops[i + 1];
      break;
    }
  }
  const t = clamp((value - left.p) / Math.max(1e-9, right.p - left.p), 0, 1);
  const mix = (a, b) => a + (b - a) * t;
  const light = 0.46 + shade * 0.72;
  return {
    r: Math.floor(clamp(mix(left.r, right.r) * light, 0, 255)),
    g: Math.floor(clamp(mix(left.g, right.g) * light, 0, 255)),
    b: Math.floor(clamp(mix(left.b, right.b) * light, 0, 255)),
  };
}

function hillshadeAt(values, row, col, min, range) {
  const rows = values.length;
  const cols = values[0]?.length || 0;
  const left = Number.isFinite(values[row]?.[Math.max(0, col - 1)]) ? values[row][Math.max(0, col - 1)] : values[row][col];
  const right = Number.isFinite(values[row]?.[Math.min(cols - 1, col + 1)]) ? values[row][Math.min(cols - 1, col + 1)] : values[row][col];
  const up = Number.isFinite(values[Math.max(0, row - 1)]?.[col]) ? values[Math.max(0, row - 1)][col] : values[row][col];
  const down = Number.isFinite(values[Math.min(rows - 1, row + 1)]?.[col]) ? values[Math.min(rows - 1, row + 1)][col] : values[row][col];
  const gx = ((right - left) / range) * 8;
  const gy = ((down - up) / range) * 8;
  return clamp(0.72 - gx * 0.22 - gy * 0.28, 0.18, 1);
}

function getTerrainContourRaster(cols, rows, values) {
  if (terrainContourCache && terrainContourCache.cols === cols && terrainContourCache.rows === rows) return terrainContourCache.canvas;
  let min = Infinity;
  let max = -Infinity;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const value = values[row][col];
      if (Number.isFinite(value)) {
        if (value < min) min = value;
        if (value > max) max = value;
      }
    }
  }
  const raster = document.createElement("canvas");
  raster.width = cols;
  raster.height = rows;
  const rasterCtx = raster.getContext("2d");
  rasterCtx.clearRect(0, 0, cols, rows);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) {
    terrainContourCache = { canvas: raster, cols, rows };
    return raster;
  }
  const levels = Array.from({ length: 28 }, (_, index) => min + ((index + 1) / 29) * (max - min));
  const step = Math.max(1, Math.floor(Math.max(cols, rows) / 900));
  rasterCtx.strokeStyle = "rgba(220,240,255,0.92)";
  rasterCtx.lineWidth = Math.max(1.2, step * 0.9);
  levels.forEach((level, levelIndex) => {
    rasterCtx.globalAlpha = levelIndex % 5 === 0 ? 0.95 : 0.72;
    for (let row = 0; row < rows - step; row += step) {
      for (let col = 0; col < cols - step; col += step) {
        const z00 = values[row][col];
        const z10 = values[row][col + step];
        const z11 = values[row + step][col + step];
        const z01 = values[row + step][col];
        if (![z00, z10, z11, z01].every(Number.isFinite)) continue;
        const points = [];
        addContourPoint(points, level, z00, z10, col, row, col + step, row);
        addContourPoint(points, level, z10, z11, col + step, row, col + step, row + step);
        addContourPoint(points, level, z11, z01, col + step, row + step, col, row + step);
        addContourPoint(points, level, z01, z00, col, row + step, col, row);
        if (points.length >= 2) {
          rasterCtx.beginPath();
          rasterCtx.moveTo(points[0].x, points[0].y);
          rasterCtx.lineTo(points[1].x, points[1].y);
          rasterCtx.stroke();
        }
        if (points.length >= 4) {
          rasterCtx.beginPath();
          rasterCtx.moveTo(points[2].x, points[2].y);
          rasterCtx.lineTo(points[3].x, points[3].y);
          rasterCtx.stroke();
        }
      }
    }
  });
  rasterCtx.globalAlpha = 1;
  terrainContourCache = { canvas: raster, cols, rows };
  return raster;
}

function addContourPoint(points, level, zA, zB, xA, yA, xB, yB) {
  const minEdge = Math.min(zA, zB);
  const maxEdge = Math.max(zA, zB);
  if (level < minEdge || level > maxEdge || zA === zB) return;
  const t = (level - zA) / (zB - zA);
  points.push({ x: xA + (xB - xA) * t, y: yA + (yB - yA) * t });
}

function drawContours(width, height) {
  const { cols, rows, values } = terrainCache;
  if (!cols || !rows) return;
  const map = mapTransform(width, height);
  const source = sourceRectFromView(cols, rows, map.view);
  const raster = getTerrainContourRaster(cols, rows, values);
  const drawW = (map.view.maxX - map.view.minX) * map.scale;
  const drawH = (map.view.maxY - map.view.minY) * map.scale;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(raster, source.x, source.y, source.w, source.h, map.x0, map.y0, drawW, drawH);
  ctx.restore();
}

function drawValley(width, height) {
  ctx.save();
  ctx.strokeStyle = "rgba(94,217,255,0.9)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = world.minY; y <= world.maxY; y += 1.5) {
    const x = valleyCenterX(y);
    const p = projectMain(x, y, width, height);
    if (y === world.minY) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  ctx.fillStyle = "rgba(94,217,255,0.9)";
  ctx.font = "bold 13px Malgun Gothic, Segoe UI";
  ctx.fillText("곡부 중심선", 18, 44);
  ctx.restore();
}

function drawPaths(width, height) {
  ctx.save();
  const stride = Math.max(1, Math.ceil(filteredRows.length / 1800));
  filteredRows.forEach((row, index) => {
    if (index % stride !== 0) return;
    const a = projectMain(row.start_x, row.start_y, width, height);
    const b = projectMain(row.final_x, row.final_y, width, height);
    const t = animationOn ? (animationTick * Number(controls.speed.value) + index * 0.017) % 1 : 1;
    const end = pointAlongCurve(a, b, row.iteration, t);
    
    const sizeColor = labels.sizeColor[row.rock_size_class] || "#3d87d6";
    const isLarge = row.rock_size_class === "large" || row.rock_size_class === "extra_large";
    
    ctx.strokeStyle = sizeColor + "66"; // 투명도 추가
    ctx.lineWidth = isLarge ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    const c = controlPoint(a, b, row.iteration);
    ctx.quadraticCurveTo(c.x, c.y, end.x, end.y);
    ctx.stroke();

    if (displayOptions.stopPoints) {
      const symbol = labels.shapeSymbol[row.rock_shape] || "circle";
      drawRockSymbol(ctx, end.x, end.y, isLarge ? 10 : 7, symbol, sizeColor);
    }
  });
  ctx.restore();
}

function drawSources(width, height) {
  ctx.save();
  sourceLocations.forEach((source) => {
    if (controls.source.value !== "all" && controls.source.value !== source.name) return;
    const p = projectMain(source.x, source.y, width, height);
    ctx.fillStyle = "#f5d364";
    ctx.strokeStyle = "rgba(0,0,0,0.62)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, source.type === "range" ? 12 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#05070c";
    ctx.font = "bold 13px Segoe UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(source.name.slice(0, 3), p.x, p.y);
  });
  ctx.restore();
}

function drawRanges(width, height) {
  ctx.save();
  sourceLocations
    .filter((source) => source.type === "range" && source.vertices)
    .forEach((source) => drawPolygon(source.vertices, width, height, "rgba(255,80,190,0.16)", "rgba(255,80,190,0.86)"));
  if (rangeDraft.length) {
    drawPolygon(rangeDraft, width, height, "rgba(32,231,255,0.12)", "rgba(32,231,255,0.82)", false);
  }
  ctx.restore();
}

function drawSurfaceAreas(width, height) {
  ctx.save();
  surfaceAreas.forEach((area) => {
    const preset = surfacePresets[area.surface] || surfacePresets.rock;
    drawPolygon(area.vertices, width, height, preset.color, preset.color.replace("0.34", "0.82").replace("0.38", "0.86"));
  });
  ctx.restore();
}

function drawSurfaceDraft(width, height) {
  if (!surfaceDraft.length) return;
  const preset = surfacePresets[controls.surfacePreset.value] || surfacePresets.rock;
  drawPolygon(surfaceDraft, width, height, preset.color, "rgba(255,255,255,0.9)", false);
}

function drawAreaMeasureDraft(width, height) {
  if (!areaMeasureDraft.length && !measureArea) return;
  if (measureArea?.vertices?.length) {
    drawPolygon(measureArea.vertices, width, height, "rgba(255,255,255,0.1)", "rgba(255,255,255,0.9)");
  }
  if (areaMeasureDraft.length) {
    drawPolygon(areaMeasureDraft, width, height, "rgba(255,255,255,0.06)", "rgba(255,255,255,0.78)", false);
  }
}

function drawAutoSectionLine(width, height) {
  const lines = sectionLinesForDisplay();
  if (!lines.length) return;
  ctx.save();
  lines.forEach((line, index) => {
    ctx.strokeStyle = index === 0 ? "rgba(255,255,255,0.95)" : "rgba(255,255,255,0.62)";
    ctx.lineWidth = index === 0 ? 2.4 : 1.6;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    line.points.forEach((point, pointIndex) => {
      const p = projectMain(point.x, point.y, width, height);
      if (pointIndex === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    const start = projectMain(line.start.x, line.start.y, width, height);
    const end = projectMain(line.end.x, line.end.y, width, height);
    drawArrowHead(ctx, start, end, "#ffffff");
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px Malgun Gothic, Segoe UI";
    ctx.fillText(`${line.id} ${line.sourceName}`, start.x + 8, start.y - 8);
  });
  ctx.restore();
}

function autoSectionLine() {
  const target = getSourceForSection();
  if (!terrainPreview || !target) return null;
  const existing = analysisData.sectionLines.find((line) => line.sourceId === target.id || line.rangeId === target.id);
  return existing || buildSectionLineForSource(ensureSourceMetadata(target, sourceLocations.indexOf(target)));
}

function sectionLinesForDisplay() {
  if (!terrainPreview) return [];
  if (controls.source.value !== "all") {
    const target = getSourceForSection();
    return target ? [autoSectionLine()].filter(Boolean) : [];
  }
  if (analysisData.sectionLines.length) return analysisData.sectionLines;
  return sourceLocations.map((source, index) => buildSectionLineForSource(ensureSourceMetadata(source, index))).filter(Boolean);
}

function drawArrowHead(targetCtx, from, to, color) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const size = 10;
  targetCtx.save();
  targetCtx.fillStyle = color;
  targetCtx.beginPath();
  targetCtx.moveTo(to.x, to.y);
  targetCtx.lineTo(to.x - Math.cos(angle - Math.PI / 6) * size, to.y - Math.sin(angle - Math.PI / 6) * size);
  targetCtx.lineTo(to.x - Math.cos(angle + Math.PI / 6) * size, to.y - Math.sin(angle + Math.PI / 6) * size);
  targetCtx.closePath();
  targetCtx.fill();
  targetCtx.restore();
}

function drawPolygon(points, width, height, fill, stroke, closePath = true) {
  if (!points.length) return;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;
  ctx.beginPath();
  points.forEach((point, index) => {
    const p = projectMain(point.x, point.y, width, height);
    if (index === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  if (closePath && points.length > 2) {
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();
}

function drawStopRange(width, height) {
  if (!displayOptions.stopHull) return;
  const hull = convexHull(filteredRows.map((row) => [row.final_x, row.final_y]));
  if (hull.length < 2) return;
  ctx.save();
  ctx.fillStyle = "rgba(224,67,67,0.12)";
  ctx.strokeStyle = "rgba(224,67,67,0.82)";
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  hull.forEach(([x, y], index) => {
    const p = projectMain(x, y, width, height);
    if (index === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  if (hull.length >= 3) {
    ctx.closePath();
    ctx.fill();
  }
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawMeasurement(width, height) {
  if (!measureLine) return;
  const a = projectMain(measureLine.a.x, measureLine.a.y, width, height);
  const b = projectMain(measureLine.b.x, measureLine.b.y, width, height);
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 14px Segoe UI";
  ctx.textAlign = "center";
  ctx.fillText(`${numberFormat(measureLine.distance)}m`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 10);
  ctx.restore();
}

function drawSection() {
  const rect = sectionCanvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(320, Math.floor(rect.width * ratio));
  const height = Math.max(150, Math.floor(rect.height * ratio));
  if (sectionCanvas.width !== width || sectionCanvas.height !== height) {
    sectionCanvas.width = width;
    sectionCanvas.height = height;
  }
  sectionCtx.clearRect(0, 0, width, height);
  sectionCtx.fillStyle = "#07101c";
  sectionCtx.fillRect(0, 0, width, height);
  if (!terrainPreview) {
    sectionCtx.fillStyle = "#f7fbff";
    sectionCtx.font = "13px Malgun Gothic, Segoe UI";
    sectionCtx.textAlign = "center";
    sectionCtx.fillText("3D 지형을 불러오면 단면도가 표시됩니다.", width / 2, height / 2);
    return;
  }
  const line = autoSectionLine();
  if (!line) {
    sectionCtx.fillStyle = "#f7fbff";
    sectionCtx.font = "13px Malgun Gothic, Segoe UI";
    sectionCtx.textAlign = "center";
    sectionCtx.fillText("낙석지점 또는 낙석범위를 지정하면 단면도가 자동 생성됩니다.", width / 2, height / 2);
    return;
  }
  const sectionSourceId = selectedSectionSourceId !== "all" ? selectedSectionSourceId : line.sourceId || line.rangeId || "";
  const rows = selectedSectionSourceId === "all" ? filteredRows : filteredRows.filter((row) => row.source_id === sectionSourceId || row.range_id === sectionSourceId);
  const summary = summarizeRows(rows, "단면");
  const projectionValues = rows.map((row) => row.section_projection_m).filter(Number.isFinite);
  const minDistance = Math.min(0, projectionValues.length ? Math.min(...projectionValues) : 0);
  const maxDistance = Math.max(line.totalLength, projectionValues.length ? Math.max(...projectionValues) * 1.12 : 40, 40);
  const totalSpan = maxDistance - minDistance;
  constrainSectionView();
  const visibleDistance = totalSpan / sectionView.scale;
  const startDistance = minDistance + clamp(sectionView.offset * totalSpan, 0, Math.max(0, totalSpan - visibleDistance));
  const endDistance = startDistance + visibleDistance;
  const profile = line.distances.map((d, index) => ({ d, z: line.elevations[index] })).filter((point) => point.d >= startDistance - 5 && point.d <= endDistance + 5);
  const stopElevations = rows.map((row) => row.section_projected_z).filter(Number.isFinite);
  const minZRaw = Math.min(...profile.map((p) => p.z), ...stopElevations, line.start.z);
  const maxZRaw = Math.max(...profile.map((p) => p.z), ...stopElevations, line.start.z);
  const zPad = Math.max(5, (maxZRaw - minZRaw) * 0.12);
  const minZ = Math.floor((minZRaw - zPad) / 5) * 5;
  const maxZ = Math.ceil((maxZRaw + zPad) / 5) * 5;
  const left = 78;
  const sidePanelWidth = width > 760 ? 200 : 0;
  const right = width - 24 - sidePanelWidth;
  const top = 28;
  const bottom = height - 50;
  const xForD = (d) => left + ((d - startDistance) / Math.max(1e-9, visibleDistance)) * (right - left);
  const yForZ = (z) => bottom - ((z - minZ) / Math.max(1e-9, maxZ - minZ)) * (bottom - top);

  sectionCtx.strokeStyle = "rgba(255,255,255,0.16)";
  sectionCtx.fillStyle = "rgba(255,255,255,0.72)";
  sectionCtx.lineWidth = 1;
  sectionCtx.font = "10px Malgun Gothic, Segoe UI";
  for (let z = minZ; z <= maxZ; z += 5) {
    const y = yForZ(z);
    sectionCtx.beginPath();
    sectionCtx.moveTo(left, y);
    sectionCtx.lineTo(right, y);
    sectionCtx.stroke();
    sectionCtx.textAlign = "right";
    sectionCtx.fillText(`${z}m`, left - 12, y + 3);
    sectionCtx.textAlign = "left";
  }
  const distanceTick = visibleDistance > 180 ? 20 : 10;
  const firstTick = Math.ceil(startDistance / distanceTick) * distanceTick;
  for (let d = firstTick; d <= endDistance; d += distanceTick) {
    const x = xForD(d);
    sectionCtx.strokeStyle = "rgba(255,255,255,0.09)";
    sectionCtx.beginPath();
    sectionCtx.moveTo(x, top);
    sectionCtx.lineTo(x, bottom);
    sectionCtx.stroke();
    sectionCtx.fillStyle = "rgba(255,255,255,0.72)";
    sectionCtx.textAlign = "center";
    sectionCtx.fillText(`${Math.round(d)}m`, x, bottom + 18);
    sectionCtx.textAlign = "left";
  }

  sectionCtx.strokeStyle = "#20e7ff";
  sectionCtx.lineWidth = 3;
  sectionCtx.beginPath();
  profile.forEach((point, index) => {
    const x = xForD(point.d);
    const y = yForZ(point.z);
    if (index === 0) sectionCtx.moveTo(x, y);
    else sectionCtx.lineTo(x, y);
  });
  sectionCtx.stroke();

  if (rows.length) {
    const firstX = xForD(summary.firstStopDistance);
    const maxX = xForD(summary.maxStopDistance);
    sectionCtx.fillStyle = "rgba(255,53,200,0.16)";
    sectionCtx.fillRect(Math.min(firstX, maxX), top, Math.abs(maxX - firstX), bottom - top);
    [
      ["최초", summary.firstStopDistance, "#f5d364"],
      ["평균", summary.meanStopDistance, "#ffffff"],
      ["최대", summary.maxStopDistance, "#ff3e3e"],
    ].forEach(([label, distance, color]) => {
      const x = xForD(distance);
      if (x < left || x > right) return;
      sectionCtx.strokeStyle = color;
      sectionCtx.lineWidth = 1.6;
      sectionCtx.setLineDash([6, 5]);
      sectionCtx.beginPath();
      sectionCtx.moveTo(x, top);
      sectionCtx.lineTo(x, bottom);
      sectionCtx.stroke();
      sectionCtx.setLineDash([]);
      sectionCtx.fillStyle = color;
      sectionCtx.font = "bold 10px Malgun Gothic, Segoe UI";
      sectionCtx.fillText(`${label} ${numberFormat(distance)}m`, x + 4, top + 12);
    });
  }

  sectionCtx.fillStyle = "#f5d364";
  const startX = xForD(0);
  const startY = yForZ(line.start.z);
  sectionCtx.beginPath();
  sectionCtx.arc(startX, startY, 5, 0, Math.PI * 2);
  sectionCtx.fill();

  rows.slice(0, 1500).forEach((row) => {
    const d = row.section_projection_m;
    if (!Number.isFinite(d) || d < startDistance || d > endDistance) return;
    const x = xForD(d);
    const y = yForZ(row.section_projected_z);
    const sizeColor = labels.sizeColor[row.rock_size_class] || "#ff3e3e";
    const symbol = labels.shapeSymbol[row.rock_shape] || "circle";
    const isLarge = row.rock_size_class === "large" || row.rock_size_class === "extra_large";
    drawRockSymbol(sectionCtx, x, y, isLarge ? 8 : 6, symbol, sizeColor);
  });
  sectionCtx.fillStyle = "#f7fbff";
  sectionCtx.font = "12px Malgun Gothic, Segoe UI";
  sectionCtx.textAlign = "left";
  sectionCtx.fillText(`시작점 기준 거리(m) · ${Math.round(sectionView.scale * 100)}%`, left, height - 14);
  sectionCtx.save();
  sectionCtx.translate(18, height / 2 + 24);
  sectionCtx.rotate(-Math.PI / 2);
  sectionCtx.textAlign = "center";
  sectionCtx.fillText("해발고도(m)", 0, 0);
  sectionCtx.restore();
  drawSectionLegendAndDistances(width, height, summary, sidePanelWidth);
  drawSectionAnalysisTitle(width, height);
}

function drawSectionAnalysisTitle(width, height) {
  if (!currentAnalysisTitle) return;
  const text = currentAnalysisTitle.replace("낙석궤적 분석 결과", "낙석 단면도");
  sectionCtx.save();
  sectionCtx.font = "bold 13px Malgun Gothic, Segoe UI";
  sectionCtx.textAlign = "right";
  sectionCtx.textBaseline = "top";
  const measured = sectionCtx.measureText(text).width;
  const x = width - 14;
  const y = 10;
  sectionCtx.fillStyle = "rgba(0,0,0,0.48)";
  sectionCtx.fillRect(x - measured - 14, y - 5, measured + 22, 26);
  sectionCtx.fillStyle = "#f7fbff";
  sectionCtx.fillText(text, x, y);
  sectionCtx.restore();
}

function drawSectionLegendAndDistances(width, height, summary, sidePanelWidth) {
  const panelWidth = sidePanelWidth || 178;
  const x = sidePanelWidth ? width - sidePanelWidth + 12 : width - panelWidth - 12;
  const y = sidePanelWidth ? 42 : 36;
  const legend = [
    ["지형 단면선", "#20e7ff"],
    ["낙석 시작점", "#f5d364"],
    ["최초 정지거리", "#f5d364"],
    ["평균 정지거리", "#ffffff"],
    ["최대 정지거리", "#ff3e3e"],
    ["정지점 분포구간", "#ff35c8"],
  ];
  sectionCtx.save();
  sectionCtx.fillStyle = "rgba(255,255,255,0.95)";
  sectionCtx.fillRect(x - 8, y - 10, panelWidth - 8, Math.min(height - y - 12, 380));
  sectionCtx.strokeStyle = "rgba(0,0,0,0.2)";
  sectionCtx.strokeRect(x - 8, y - 10, panelWidth - 8, Math.min(height - y - 12, 380));
  sectionCtx.font = "10px Malgun Gothic, Segoe UI";
  sectionCtx.textAlign = "left";
  legend.forEach(([label, color], index) => {
    const yy = y + index * 15;
    sectionCtx.strokeStyle = color;
    sectionCtx.fillStyle = color;
    sectionCtx.lineWidth = 2;
    sectionCtx.beginPath();
    sectionCtx.moveTo(x, yy);
    sectionCtx.lineTo(x + 18, yy);
    sectionCtx.stroke();
    sectionCtx.fillStyle = "#10151f";
    sectionCtx.fillText(label, x + 24, yy + 4);
  });

  // 추가 범례: 크기 및 형태
  let yy = y + legend.length * 15 + 10;
  sectionCtx.fillStyle = "#000";
  sectionCtx.font = "bold 10px Malgun Gothic";
  sectionCtx.fillText("암석 크기 (채움색)", x, yy);
  yy += 15;
  Object.entries(labels.size).forEach(([key, label], index) => {
    sectionCtx.fillStyle = labels.sizeColor[key];
    sectionCtx.fillRect(x, yy - 8, 12, 10);
    sectionCtx.fillStyle = "#000";
    sectionCtx.font = "10px Malgun Gothic";
    sectionCtx.fillText(label, x + 18, yy);
    yy += 14;
  });

  yy += 5;
  sectionCtx.font = "bold 10px Malgun Gothic";
  sectionCtx.fillText("암석 형태 (도형)", x, yy);
  yy += 15;
  Object.entries(labels.shape).forEach(([key, label], index) => {
    const symbol = labels.shapeSymbol[key];
    drawRockSymbol(sectionCtx, x + 6, yy - 4, 10, symbol, "#ccc");
    sectionCtx.fillStyle = "#000";
    sectionCtx.font = "10px Malgun Gothic";
    sectionCtx.fillText(label, x + 18, yy);
    yy += 14;
  });

  sectionCtx.font = "italic 9px Malgun Gothic";
  sectionCtx.fillText("도형=형태, 색상=크기", x, yy + 5);

  const statsY = y + legend.length * 15 + 165;
  const stats = [
    ["최초 정지거리", summary.firstStopDistance],
    ["평균 정지거리", summary.meanStopDistance],
    ["최대 정지거리", summary.maxStopDistance],
    ["정지점 분포거리", summary.stopSpreadDistance],
  ];
  sectionCtx.font = "bold 12px Malgun Gothic, Segoe UI";
  stats.forEach(([label, value], index) => {
    const yy = statsY + index * 22;
    sectionCtx.fillStyle = "#273040";
    sectionCtx.fillText(label, x, yy);
    sectionCtx.fillStyle = "#111827";
    sectionCtx.font = "bold 16px Malgun Gothic, Segoe UI";
    sectionCtx.fillText(`${numberFormat(value, 2)} m`, x + 82, yy);
    sectionCtx.font = "bold 12px Malgun Gothic, Segoe UI";
  });
  sectionCtx.restore();
}

function bounceHeightForRow(row, index) {
  const shapeBoost = { slab: 10, oval: 22, block: 16, irregular: 26 }[row.rock_shape] ?? 12;
  return shapeBoost + Math.sin(index * 1.7) * 4 + clamp(row.final_slope_deg, 0, 45) * 0.35;
}

function constrainSectionView() {
  sectionView.scale = clamp(sectionView.scale, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  const maxOffset = Math.max(0, 1 - 1 / sectionView.scale);
  sectionView.offset = clamp(sectionView.offset, 0, maxOffset);
}

function drawPlan() {
  const rect = planCanvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const width = Math.max(320, Math.floor(rect.width * ratio));
  const height = Math.max(170, Math.floor(rect.height * ratio));
  if (planCanvas.width !== width || planCanvas.height !== height) {
    planCanvas.width = width;
    planCanvas.height = height;
  }
  planCtx.clearRect(0, 0, width, height);
  planCtx.fillStyle = "#07101c";
  planCtx.fillRect(0, 0, width, height);
  if (!terrainPreview) {
    planCtx.fillStyle = "#f7fbff";
    planCtx.font = "13px Malgun Gothic, Segoe UI";
    planCtx.textAlign = "center";
    planCtx.fillText("3D 지형을 불러오면 평면도가 표시됩니다.", width / 2, height / 2);
    return;
  }
  const { cols, rows, values } = terrainCache;
  const map = planMapTransform(width, height);
  const planMode = controls.planRenderMode.value;
  if (cols && rows) drawTerrainRaster(planCtx, map, cols, rows, values, planMode);
  if (controls.valley.checked) drawPlanValley(map);
  drawPlanSurfaceAreas(map);
  if (controls.sectionLine.checked) drawPlanSectionLine(map);
  drawPlanRanges(map);
  drawPlanHull(map);
  drawPlanPaths(map);
  drawPlanSources(map);
  drawPlanScaleCompass(width, height, map);
  drawPlanAnalysisTitle(width, height);
}

function drawPlanAnalysisTitle(width, height) {
  if (!currentAnalysisTitle) return;
  const text = currentAnalysisTitle.replace("낙석궤적 분석 결과", "평면 정지분포도");
  planCtx.save();
  planCtx.font = "bold 13px Malgun Gothic, Segoe UI";
  planCtx.textAlign = "right";
  planCtx.textBaseline = "top";
  const measured = planCtx.measureText(text).width;
  const x = width - 14;
  const y = 12;
  planCtx.fillStyle = "rgba(0,0,0,0.48)";
  planCtx.fillRect(x - measured - 14, y - 5, measured + 22, 26);
  planCtx.fillStyle = "#f7fbff";
  planCtx.fillText(text, x, y);
  planCtx.restore();
}

function drawPlanScaleCompass(width, height, map) {
  if (!terrainPreview || (!displayOptions.north && !displayOptions.scaleBar)) return;
  const barMeters = niceScaleLength((world.maxX - world.minX) / Math.max(1, planView.scale) * 0.18);
  const barPixels = clamp(barMeters * map.scale, 50, 170);
  const left = 24;
  const bottom = height - 26;
  planCtx.save();
  planCtx.fillStyle = "rgba(0,0,0,0.52)";
  planCtx.fillRect(left - 10, bottom - 78, Math.max(150, barPixels + 74), 70);
  planCtx.strokeStyle = "#fff";
  planCtx.fillStyle = "#fff";
  if (displayOptions.north) {
    planCtx.lineWidth = 2;
    planCtx.beginPath();
    planCtx.moveTo(left + 22, bottom - 28);
    planCtx.lineTo(left + 22, bottom - 60);
    planCtx.stroke();
    planCtx.beginPath();
    planCtx.moveTo(left + 22, bottom - 66);
    planCtx.lineTo(left + 15, bottom - 54);
    planCtx.lineTo(left + 29, bottom - 54);
    planCtx.closePath();
    planCtx.fill();
    planCtx.font = "bold 12px Malgun Gothic, Segoe UI";
    planCtx.textAlign = "center";
    planCtx.fillText("N", left + 22, bottom - 68);
  }
  if (displayOptions.scaleBar) {
    planCtx.textAlign = "left";
    planCtx.font = "12px Malgun Gothic, Segoe UI";
    planCtx.fillText("0m", left, bottom - 12);
    planCtx.fillText(`${barMeters.toLocaleString("ko-KR")}m`, left + barPixels - 8, bottom - 12);
    planCtx.lineWidth = 5;
    planCtx.beginPath();
    planCtx.moveTo(left, bottom);
    planCtx.lineTo(left + barPixels, bottom);
    planCtx.stroke();
  }
  planCtx.restore();
}

function drawPlanSurfaceAreas(map) {
  if (!controls.surfaceOverlay.checked) return;
  planCtx.save();
  surfaceAreas.forEach((area) => {
    const preset = surfacePresets[area.surface] || surfacePresets.rock;
    planCtx.fillStyle = preset.color;
    planCtx.strokeStyle = preset.color.replace("0.34", "0.86").replace("0.38", "0.9");
    planCtx.lineWidth = 1.5;
    planCtx.beginPath();
    area.vertices.forEach((point, index) => {
      const p = projectWithMap(point.x, point.y, map);
      if (index === 0) planCtx.moveTo(p.x, p.y);
      else planCtx.lineTo(p.x, p.y);
    });
    planCtx.closePath();
    planCtx.fill();
    planCtx.stroke();
  });
  planCtx.restore();
}

function drawPlanSectionLine(map) {
  const lines = sectionLinesForDisplay();
  if (!lines.length) return;
  planCtx.save();
  lines.forEach((line, index) => {
    planCtx.strokeStyle = index === 0 ? "#ffffff" : "rgba(255,255,255,0.62)";
    planCtx.lineWidth = index === 0 ? 2 : 1.3;
    planCtx.setLineDash([9, 7]);
    planCtx.beginPath();
    line.points.forEach((point, pointIndex) => {
      const p = projectWithMap(point.x, point.y, map);
      if (pointIndex === 0) planCtx.moveTo(p.x, p.y);
      else planCtx.lineTo(p.x, p.y);
    });
    planCtx.stroke();
    planCtx.setLineDash([]);
    const start = projectWithMap(line.start.x, line.start.y, map);
    const end = projectWithMap(line.end.x, line.end.y, map);
    drawArrowHead(planCtx, start, end, "#ffffff");
    planCtx.fillStyle = "#ffffff";
    planCtx.font = "bold 10px Malgun Gothic, Segoe UI";
    planCtx.fillText(line.id, start.x + 4, start.y - 4);
  });
  planCtx.restore();
}

function drawPlanRanges(map) {
  planCtx.save();
  sourceLocations
    .filter((source) => source.type === "range" && source.vertices?.length)
    .forEach((source) => {
      planCtx.fillStyle = "rgba(255,80,190,0.14)";
      planCtx.strokeStyle = "rgba(255,80,190,0.86)";
      planCtx.lineWidth = 1.6;
      planCtx.beginPath();
      source.vertices.forEach((point, index) => {
        const p = projectWithMap(point.x, point.y, map);
        if (index === 0) planCtx.moveTo(p.x, p.y);
        else planCtx.lineTo(p.x, p.y);
      });
      planCtx.closePath();
      planCtx.fill();
      planCtx.stroke();
    });
  planCtx.restore();
}

function drawPlanValley(map) {
  planCtx.save();
  const bandLeft = [];
  const bandRight = [];
  const spanX = world.maxX - world.minX;
  const bandHalfWidth = Math.max(spanX * 0.018, 8);
  const steps = 96;
  for (let i = 0; i <= steps; i += 1) {
    const y = world.minY + ((world.maxY - world.minY) * i) / steps;
    const center = valleyCenterX(y);
    bandLeft.push(projectWithMap(center - bandHalfWidth, y, map));
    bandRight.push(projectWithMap(center + bandHalfWidth, y, map));
  }
  planCtx.beginPath();
  bandLeft.forEach((point, index) => {
    if (index === 0) planCtx.moveTo(point.x, point.y);
    else planCtx.lineTo(point.x, point.y);
  });
  [...bandRight].reverse().forEach((point) => planCtx.lineTo(point.x, point.y));
  planCtx.closePath();
  planCtx.fillStyle = "rgba(94,217,255,0.16)";
  planCtx.fill();
  planCtx.strokeStyle = "rgba(94,217,255,0.55)";
  planCtx.lineWidth = 1.4;
  planCtx.stroke();

  planCtx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const y = world.minY + ((world.maxY - world.minY) * i) / steps;
    const p = projectWithMap(valleyCenterX(y), y, map);
    if (i === 0) planCtx.moveTo(p.x, p.y);
    else planCtx.lineTo(p.x, p.y);
  }
  planCtx.strokeStyle = "#5ed9ff";
  planCtx.lineWidth = 2.2;
  planCtx.stroke();
  planCtx.restore();
}

function drawPlanHull(map) {
  if (!displayOptions.stopHull) return;
  const hull = convexHull(filteredRows.map((row) => [row.final_x, row.final_y]));
  if (hull.length < 2) return;
  planCtx.save();
  planCtx.fillStyle = "rgba(255,53,200,0.18)";
  planCtx.strokeStyle = "rgba(255,53,200,0.92)";
  planCtx.lineWidth = 2.2;
  planCtx.setLineDash([10, 7]);
  planCtx.beginPath();
  hull.forEach(([x, y], index) => {
    const p = projectWithMap(x, y, map);
    if (index === 0) planCtx.moveTo(p.x, p.y);
    else planCtx.lineTo(p.x, p.y);
  });
  if (hull.length >= 3) {
    planCtx.closePath();
    planCtx.fill();
  }
  planCtx.stroke();
  planCtx.setLineDash([]);
  const area = polygonArea(hull);
  const center = centroid(hull.map(([x, y]) => ({ x, y })));
  const label = projectWithMap(center.x, center.y, map);
  planCtx.fillStyle = "#fff";
  planCtx.font = "bold 11px Malgun Gothic, Segoe UI";
  planCtx.fillText(`분포면적 ${Math.round(area).toLocaleString("ko-KR")}㎡`, label.x + 6, label.y - 6);
  planCtx.restore();
}

function drawPlanPaths(map) {
  if (!filteredRows.length || !controls.paths.checked) return;
  planCtx.save();
  const stride = Math.max(1, Math.ceil(filteredRows.length / 800));
  filteredRows.forEach((row, index) => {
    if (index % stride !== 0) return;
    const a = projectWithMap(row.start_x, row.start_y, map);
    const b = projectWithMap(row.final_x, row.final_y, map);
    
    const sizeColor = labels.sizeColor[row.rock_size_class] || "#3d87d6";
    const isLarge = row.rock_size_class === "large" || row.rock_size_class === "extra_large";
    
    planCtx.strokeStyle = sizeColor + "88";
    planCtx.lineWidth = isLarge ? 2.4 : 1.4;
    planCtx.beginPath();
    planCtx.moveTo(a.x, a.y);
    planCtx.lineTo(b.x, b.y);
    planCtx.stroke();
    if (displayOptions.stopPoints) {
      const symbol = labels.shapeSymbol[row.rock_shape] || "circle";
      drawRockSymbol(planCtx, b.x, b.y, isLarge ? 9 : 6, symbol, sizeColor);
    }
  });
  planCtx.restore();
}

function drawPlanSources(map) {
  planCtx.save();
  sourceLocations.forEach((source) => {
    const p = projectWithMap(source.x, source.y, map);
    planCtx.fillStyle = "#f5d364";
    planCtx.strokeStyle = "#05070c";
    planCtx.lineWidth = 2;
    planCtx.beginPath();
    planCtx.arc(p.x, p.y, 6, 0, Math.PI * 2);
    planCtx.fill();
    planCtx.stroke();
  });
  planCtx.restore();
}

function drawPlanViewBox(map) {
  const view = viewBounds();
  const a = projectWithMap(view.minX, view.minY, map);
  const b = projectWithMap(view.maxX, view.maxY, map);
  planCtx.save();
  planCtx.strokeStyle = "#ffffff";
  planCtx.lineWidth = 1.4;
  planCtx.setLineDash([7, 5]);
  planCtx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
  planCtx.restore();
}

function getSourceForSection() {
  if (selectedSectionSourceId && selectedSectionSourceId !== "all") {
    return sourceLocations.find((source) => source.id === selectedSectionSourceId);
  }
  if (controls.source.value !== "all") return sourceLocations.find((source) => source.name === controls.source.value);
  return sourceLocations[0];
}

function viewBounds() {
  constrainViewCenter();
  const centerX = viewCenter.x;
  const centerY = viewCenter.y;
  const spanX = (world.maxX - world.minX) / viewScale;
  const spanY = (world.maxY - world.minY) / viewScale;
  return {
    minX: centerX - spanX / 2,
    maxX: centerX + spanX / 2,
    minY: centerY - spanY / 2,
    maxY: centerY + spanY / 2,
  };
}

function constrainViewCenter() {
  const spanX = (world.maxX - world.minX) / viewScale;
  const spanY = (world.maxY - world.minY) / viewScale;
  const minCenterX = world.minX + spanX / 2;
  const maxCenterX = world.maxX - spanX / 2;
  const minCenterY = world.minY + spanY / 2;
  const maxCenterY = world.maxY - spanY / 2;
  viewCenter.x = minCenterX > maxCenterX ? (world.minX + world.maxX) / 2 : clamp(viewCenter.x, minCenterX, maxCenterX);
  viewCenter.y = minCenterY > maxCenterY ? (world.minY + world.maxY) / 2 : clamp(viewCenter.y, minCenterY, maxCenterY);
}

function mapTransform(width, height) {
  return mapTransformForView(width, height, viewBounds());
}

function fullMapTransform(width, height) {
  return mapTransformForView(width, height, {
    minX: world.minX,
    maxX: world.maxX,
    minY: world.minY,
    maxY: world.maxY,
  });
}

function constrainPlanView() {
  planView.scale = clamp(planView.scale, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  const spanX = (world.maxX - world.minX) / planView.scale;
  const spanY = (world.maxY - world.minY) / planView.scale;
  const minCenterX = world.minX + spanX / 2;
  const maxCenterX = world.maxX - spanX / 2;
  const minCenterY = world.minY + spanY / 2;
  const maxCenterY = world.maxY - spanY / 2;
  planView.centerX = minCenterX > maxCenterX ? (world.minX + world.maxX) / 2 : clamp(planView.centerX, minCenterX, maxCenterX);
  planView.centerY = minCenterY > maxCenterY ? (world.minY + world.maxY) / 2 : clamp(planView.centerY, minCenterY, maxCenterY);
}

function planMapTransform(width, height) {
  constrainPlanView();
  const spanX = (world.maxX - world.minX) / planView.scale;
  const spanY = (world.maxY - world.minY) / planView.scale;
  return mapTransformForView(width, height, {
    minX: planView.centerX - spanX / 2,
    maxX: planView.centerX + spanX / 2,
    minY: planView.centerY - spanY / 2,
    maxY: planView.centerY + spanY / 2,
  });
}

function mapTransformForView(width, height, view) {
  const spanX = Math.max(1e-9, view.maxX - view.minX);
  const spanY = Math.max(1e-9, view.maxY - view.minY);
  const marginX = width * 0.055;
  const marginY = height * 0.055;
  const scale = Math.min((width - marginX * 2) / spanX, (height - marginY * 2) / spanY);
  const drawW = spanX * scale;
  const drawH = spanY * scale;
  return {
    view,
    scale,
    x0: (width - drawW) / 2,
    y0: (height - drawH) / 2,
  };
}

function projectWithMap(x, y, map) {
  return {
    x: map.x0 + (x - map.view.minX) * map.scale,
    y: map.y0 + (y - map.view.minY) * map.scale,
  };
}

function project(x, y, width, height) {
  const map = mapTransform(width, height);
  return projectWithMap(x, y, map);
}

function projectMain(x, y, width, height) {
  if (!terrainPreview) return project(x, y, width, height);
  return projectTerrain3D(x, y, elevationAt(x, y), width, height);
}

function screenToWorld(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const ratioX = canvas.width / rect.width;
  const ratioY = canvas.height / rect.height;
  const sx = (clientX - rect.left) * ratioX;
  const sy = (clientY - rect.top) * ratioY;
  if (terrainPreview?.values?.length) return screenToWorld3D(sx, sy);
  const map = mapTransform(canvas.width, canvas.height);
  const x = (sx - map.x0) / map.scale + map.view.minX;
  const y = (sy - map.y0) / map.scale + map.view.minY;
  return {
    x: clamp(x, world.minX, world.maxX),
    y: clamp(y, world.minY, world.maxY),
  };
}

function screenToWorld3D(sx, sy) {
  const values = terrainPreview.values;
  const rows = values.length;
  const cols = values[0]?.length || 0;
  const stats = terrainElevationStats();
  const step = Math.max(1, Math.ceil(Math.max(cols, rows) / terrainLodForZoom().targetCells));
  let best = { x: (world.minX + world.maxX) / 2, y: (world.minY + world.maxY) / 2, distance: Infinity };
  for (let row = 0; row < rows; row += step) {
    for (let col = 0; col < cols; col += step) {
      const z = values[row][col];
      if (!Number.isFinite(z)) continue;
      const x = gridWorldX(col, cols);
      const y = gridWorldY(row, rows);
      const p = projectTerrain3D(x, y, z, canvas.width, canvas.height, stats);
      const distance = Math.hypot(p.x - sx, p.y - sy);
      if (distance < best.distance) best = { x, y, distance };
    }
  }
  return { x: clamp(best.x, world.minX, world.maxX), y: clamp(best.y, world.minY, world.maxY) };
}

function isClientInsideTerrain(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const ratioX = canvas.width / rect.width;
  const ratioY = canvas.height / rect.height;
  const sx = (clientX - rect.left) * ratioX;
  const sy = (clientY - rect.top) * ratioY;
  if (terrainPreview?.values?.length) {
    const point = screenToWorld3D(sx, sy);
    const projected = projectMain(point.x, point.y, canvas.width, canvas.height);
    return Math.hypot(projected.x - sx, projected.y - sy) < Math.max(80, Math.min(canvas.width, canvas.height) * 0.11);
  }
  const map = mapTransform(canvas.width, canvas.height);
  const maxX = map.x0 + (map.view.maxX - map.view.minX) * map.scale;
  const maxY = map.y0 + (map.view.maxY - map.view.minY) * map.scale;
  return sx >= map.x0 && sx <= maxX && sy >= map.y0 && sy <= maxY;
}

function controlPoint(a, b, seed) {
  const bend = Math.sin(seed * 1.7) * 45;
  return {
    x: (a.x + b.x) / 2 + bend,
    y: (a.y + b.y) / 2 - 28 - Math.cos(seed * 0.9) * 28,
  };
}

function pointAlongCurve(a, b, seed, t) {
  const c = controlPoint(a, b, seed);
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function drawRockSymbol(targetCtx, x, y, size, symbol, color) {
  targetCtx.save();
  targetCtx.fillStyle = color;
  targetCtx.strokeStyle = "#111827";
  targetCtx.lineWidth = 1.2;
  targetCtx.beginPath();
  const half = size / 2;
  
  if (symbol === "rect") {
    targetCtx.rect(x - size * 0.7, y - half, size * 1.4, size);
  } else if (symbol === "circle") {
    targetCtx.arc(x, y, half, 0, Math.PI * 2);
  } else if (symbol === "diamond") {
    targetCtx.moveTo(x, y - half * 1.3);
    targetCtx.lineTo(x + half * 1.3, y);
    targetCtx.lineTo(x, y + half * 1.3);
    targetCtx.lineTo(x - half * 1.3, y);
    targetCtx.closePath();
  } else if (symbol === "star") {
    for (let i = 0; i < 5; i++) {
      targetCtx.lineTo(x + Math.cos(((18 + i * 72) * Math.PI) / 180) * half * 1.3, y - Math.sin(((18 + i * 72) * Math.PI) / 180) * half * 1.3);
      targetCtx.lineTo(x + Math.cos(((54 + i * 72) * Math.PI) / 180) * half * 0.6, y - Math.sin(((54 + i * 72) * Math.PI) / 180) * half * 0.6);
    }
    targetCtx.closePath();
  } else {
    targetCtx.arc(x, y, half, 0, Math.PI * 2);
  }
  
  targetCtx.fill();
  targetCtx.stroke();
  targetCtx.restore();
}

function convexHull(points) {
  const unique = [...new Set(points.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`))]
    .map((p) => p.split(",").map(Number))
    .sort((a, b) => (a[0] === b[0] ? a[1] - b[1] : a[0] - b[0]));
  if (unique.length <= 1) return unique;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  unique.forEach((p) => {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  });
  const upper = [];
  [...unique].reverse().forEach((p) => {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  });
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

function polygonArea(points) {
  if (points.length < 3) return 0;
  let area = 0;
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    area += point[0] * next[1] - next[0] * point[1];
  });
  return Math.abs(area) / 2;
}

function rangeStats(points) {
  if (!points.length) return { width: 0, height: 0 };
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return {
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect = yi > point.y !== yj > point.y && point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function centroid(points) {
  const total = points.reduce(
    (acc, point) => ({
      x: acc.x + point.x,
      y: acc.y + point.y,
    }),
    { x: 0, y: 0 },
  );
  return {
    x: total.x / points.length,
    y: total.y / points.length,
  };
}

function uniqueSourceName(base) {
  const clean = (base || "P").trim() || "P";
  const existing = new Set(sourceLocations.map((source) => source.name));
  if (!existing.has(clean)) return clean;
  let index = 2;
  while (existing.has(`${clean}-${index}`)) index += 1;
  return `${clean}-${index}`;
}

function addPointSource(name, x, y) {
  if (!terrainPreview) {
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 낙석지점을 추가하세요";
    return;
  }
  const inputX = Number(x);
  const inputY = Number(y);
  if (!Number.isFinite(inputX) || !Number.isFinite(inputY) || inputX < world.minX || inputX > world.maxX || inputY < world.minY || inputY > world.maxY) {
    metrics.status.textContent = "입력한 X, Y 좌표가 현재 지형 범위를 벗어났습니다.";
    updateProgress(0, "오류: 좌표 범위 초과");
    return;
  }
  if (!isValidAnalysisPoint(inputX, inputY)) {
    metrics.status.textContent = "선택한 위치는 시각화용 보간 영역이므로 낙석 분석 시작점으로 사용할 수 없습니다.";
    updateProgress(0, "오류: 분석 제외 영역 선택");
    return;
  }
  const point = {
    id: `P${sourceLocations.filter((source) => source.type !== "range").length + 1}`,
    name: uniqueSourceName(name),
    x: inputX,
    y: inputY,
    type: "point",
  };
  point.sectionId = `S-${point.id}`;
  sourceLocations.push(point);
  selectedSectionSourceId = point.id;
  updateSourceList();
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = `${point.name} 발생 위치 추가`;
}

function finishRangeSelection() {
  if (!terrainPreview) {
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 범위를 선택하세요";
    return;
  }
  if (activeTool === "surface") {
    finishSurfaceArea();
    return;
  }
  if (activeTool === "area") {
    finishMeasuredArea();
    return;
  }
  if (rangeDraft.length < 3) {
    metrics.status.textContent = "범위 선택은 최소 3개 지점이 필요합니다";
    return;
  }
  if (rangeDraft.some((point) => !isValidAnalysisPoint(point.x, point.y))) {
    metrics.status.textContent = "낙석범위에 시각화용 보간 영역이 포함되어 저장할 수 없습니다.";
    updateProgress(0, "오류: 낙석범위에 분석 제외 영역 포함");
    return;
  }
  const center = centroid(rangeDraft);
  const source = {
    id: `R${sourceLocations.filter((item) => item.type === "range").length + 1}`,
    name: uniqueSourceName(`범위-${sourceLocations.filter((item) => item.type === "range").length + 1}`),
    x: center.x,
    y: center.y,
    type: "range",
    vertices: [...rangeDraft],
    spacing: Math.max(0.5, Number(controls.rangeSpacing.value || 5)),
    pointCount: Math.max(1, Math.round(Number(controls.rangePointCount.value || 20))),
  };
  source.sectionId = `S-${source.id}`;
  source.area = polygonArea(source.vertices.map((point) => [point.x, point.y]));
  sourceLocations.push(source);
  selectedSectionSourceId = source.id;
  rangeDraft = [];
  updateSourceList();
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = `${source.name} 발생 범위 추가`;
}

function finishSurfaceArea() {
  if (surfaceDraft.length < 3) {
    metrics.status.textContent = "지면종류 범위는 최소 3개 지점이 필요합니다";
    return;
  }
  applyPendingSurfaceColor();
  const surface = controls.surfacePreset.value;
  const vertices = surfaceDraft.map((point) => ({ ...point }));
  const area = polygonArea(vertices.map((point) => [point.x, point.y]));
  const activeForAnalysis = vertices.every((point) => isValidAnalysisPoint(point.x, point.y));
  surfaceAreas.push({
    id: `ground_region_${String(surfaceAreas.length + 1).padStart(3, "0")}`,
    name: `${labels.surface[surface]}-${surfaceAreas.length + 1}`,
    type: labels.surface[surface] || surface,
    surface,
    polygon: vertices,
    vertices,
    area,
    color: pendingSurfaceColor || rgbaToHex(surfacePresets[surface]?.color),
    createdAt: new Date().toISOString(),
    visible: true,
    activeForAnalysis,
  });
  surfaceDraft = [];
  updateSurfaceList();
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = activeForAnalysis
    ? `${labels.surface[surface]} 지면범위를 저장했습니다`
    : `${labels.surface[surface]} 지면범위를 저장했습니다. 보간 영역이 포함되어 분석에서는 제외됩니다.`;
}

function finishMeasuredArea() {
  if (areaMeasureDraft.length < 3) {
    metrics.status.textContent = "면적 측정은 최소 3개 지점이 필요합니다";
    return;
  }
  const area = polygonArea(areaMeasureDraft.map((point) => [point.x, point.y]));
  measureArea = { vertices: [...areaMeasureDraft], area };
  recordMeasurement("사용자 지정 면적", area, "㎡");
  areaMeasureDraft = [];
  metrics.measureText.textContent = `사용자 지정 면적 ${Math.round(area).toLocaleString("ko-KR")}㎡`;
  showResultPanel("사용자 지정 면적 측정", measurementResultsHtml());
  draw();
}

function updateSourceList() {
  metrics.sourceList.innerHTML = "";
  if (!sourceLocations.length) {
    metrics.sourceList.innerHTML = "<div class=\"source-pill\"><strong>없음</strong><span>낙석지점을 추가하세요</span><button type=\"button\" disabled>×</button></div>";
    renderSectionTabs();
    return;
  }
  sourceLocations.forEach((source) => {
    const row = document.createElement("div");
    row.className = "source-pill";
    const rangeText = source.type === "range" ? `범위 · 시작점 ${source.pointCount || 20}개` : "점";
    row.innerHTML = `<strong>${source.name}</strong><span>${rangeText} · X ${numberFormat(source.x)} / Y ${numberFormat(source.y)}</span><button type="button" data-delete-source="${escapeHtml(source.name)}" title="이 낙석지점 삭제">×</button>`;
    metrics.sourceList.appendChild(row);
  });
  renderSectionTabs();
}

function renderSectionTabs() {
  if (!metrics.sectionTabs) return;
  const items = [{ id: "all", label: "전체 보기" }, ...sourceLocations.map((source) => ({ id: source.id, label: `${source.name} 단면도` }))];
  if (!items.some((item) => item.id === selectedSectionSourceId)) selectedSectionSourceId = sourceLocations[0]?.id || "all";
  metrics.sectionTabs.innerHTML = "";
  items.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.dataset.sectionSource = item.id;
    button.classList.toggle("is-active", selectedSectionSourceId === item.id);
    metrics.sectionTabs.appendChild(button);
  });
}

function selectSectionSource(sourceId) {
  selectedSectionSourceId = sourceId || "all";
  const target = sourceLocations.find((source) => source.id === selectedSectionSourceId);
  if (target) controls.source.value = target.name;
  else controls.source.value = "all";
  applyFilters();
  renderSectionTabs();
  drawSection();
  metrics.status.textContent = target ? `${target.name} 개별 단면도 표시` : "전체 단면도 표시";
}

function updateSurfaceList() {
  if (!metrics.surfaceList) return;
  metrics.surfaceList.innerHTML = "";
  if (!surfaceAreas.length) {
    metrics.surfaceList.innerHTML = "<div class=\"source-pill\"><strong>없음</strong><span>지면종류 범위를 지정하세요</span><button type=\"button\" disabled>×</button></div>";
    return;
  }
  surfaceAreas.forEach((area, index) => {
    const row = document.createElement("div");
    row.className = "source-pill";
    row.innerHTML = `<strong>${area.name}</strong><span>${labels.surface[area.surface]} · 꼭짓점 ${area.vertices.length}개</span><button type="button" data-delete-surface="${index}" title="이 지면범위 삭제">×</button>`;
    metrics.surfaceList.appendChild(row);
  });
}

function clearSurfaceAreas() {
  surfaceAreas = [];
  surfaceDraft = [];
  updateSurfaceList();
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = "지면종류 범위를 초기화했습니다";
}

function clearAllSources() {
  sourceLocations = [];
  rangeDraft = [];
  measureLine = null;
  measurePoints = [];
  updateSourceList();
  selectedSectionSourceId = "all";
  runSyntheticAnalysis({ silent: true });
  markProjectDirty();
  metrics.status.textContent = "발생 위치를 모두 지웠습니다";
}

function deleteSourceByName(name) {
  const before = sourceLocations.length;
  sourceLocations = sourceLocations.filter((source) => source.name !== name);
  rangeDraft = rangeDraft.filter((point) => point.name !== name);
  if (controls.source.value === name) controls.source.value = "all";
  if (!sourceLocations.some((source) => source.id === selectedSectionSourceId)) selectedSectionSourceId = sourceLocations[0]?.id || "all";
  updateSourceList();
  runSyntheticAnalysis({ silent: true });
  if (before !== sourceLocations.length) markProjectDirty();
  metrics.status.textContent = before === sourceLocations.length ? "삭제할 낙석지점을 찾지 못했습니다" : `${name} 낙석지점을 삭제했습니다`;
}

function deleteSelectedSource() {
  const selected = controls.source.value;
  if (!selected || selected === "all") {
    metrics.status.textContent = "오른쪽 '표시 발생지'에서 삭제할 지점을 먼저 선택하세요";
    return;
  }
  deleteSourceByName(selected);
}

function editSelectedSource() {
  const selected = controls.source.value;
  const source = sourceLocations.find((item) => item.name === selected);
  if (!source) {
    metrics.status.textContent = "수정할 낙석지점을 먼저 선택하세요";
    return;
  }
  controls.sourceName.value = source.name;
  controls.coordX.value = Number(source.x).toFixed(1);
  controls.coordY.value = Number(source.y).toFixed(1);
  metrics.status.textContent = `${source.name} 좌표를 입력칸에 불러왔습니다. 값을 고친 뒤 좌표지점 등록을 누르면 새 위치로 추가됩니다.`;
  focusPanel("#sourceNameInput", "낙석지점 수정 준비");
}

function setActiveTool(tool) {
  if (tool && !terrainPreview) {
    activeTool = null;
    [controls.toolPoint, controls.toolRange, controls.toolMeasure].forEach((button) => button.classList.remove("is-active"));
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 도구를 선택하세요";
    syncCommandButtonState();
    return;
  }
  activeTool = tool;
  [controls.toolPoint, controls.toolRange, controls.toolMeasure].forEach((button) => button.classList.remove("is-active"));
  if (tool === "point") {
    controls.toolPoint.classList.add("is-active");
    metrics.toolHint.textContent = "점 선택: 지형 위를 클릭해 낙석 발생지를 추가합니다.";
    metrics.status.textContent = "낙석지점 지정: 3D 지형 위 암반 위치를 클릭하세요";
  }
  if (tool === "range") {
    controls.toolRange.classList.add("is-active");
    metrics.toolHint.textContent = "범위 선택: 다각형 꼭짓점을 차례로 클릭한 뒤 범위 완료를 누르세요.";
    metrics.status.textContent = "낙석범위 지정: 암반 노출 범위를 면적으로 선택하세요";
  }
  if (tool === "measure") {
    controls.toolMeasure.classList.add("is-active");
    measurePoints = [];
    metrics.toolHint.textContent = "거리 측정: 지도에서 두 지점을 클릭하면 실제 평면거리가 표시됩니다.";
    metrics.status.textContent = "사용자 지정 거리 측정: 두 지점을 클릭하세요";
  }
  if (tool === "surface") {
    surfaceDraft = [];
    metrics.toolHint.textContent = `${labels.surface[controls.surfacePreset.value]} 지면범위: 3D 지형 위에서 범위 꼭짓점을 선택한 뒤 현재 범위 저장을 누르세요.`;
    metrics.status.textContent = `${labels.surface[controls.surfacePreset.value]} 범위 지정: 지면종류 영역을 선택하세요`;
  }
  if (tool === "area") {
    areaMeasureDraft = [];
    metrics.toolHint.textContent = "사용자 지정 면적: 범위 꼭짓점을 선택한 뒤 현재 범위 저장을 누르세요.";
    metrics.status.textContent = "사용자 지정 면적 측정: 면적 꼭짓점을 선택하세요";
  }
  syncCommandButtonState();
}

function handleCanvasMouseDown(event) {
  if (!terrainPreview) return;
  if (event.button !== 0 && event.button !== 2) return;
  dragState = {
    startClientX: event.clientX,
    startClientY: event.clientY,
    startCenter: { ...viewCenter },
    start3d: { ...terrain3d },
    pan: event.button === 2 || event.shiftKey,
    moved: false,
  };
}

function handleCanvasMouseMove(event) {
  if (!dragState) return;
  const rect = canvas.getBoundingClientRect();
  const ratioX = canvas.width / rect.width;
  const ratioY = canvas.height / rect.height;
  const dx = (event.clientX - dragState.startClientX) * ratioX;
  const dy = (event.clientY - dragState.startClientY) * ratioY;
  if (Math.hypot(dx, dy) < 4 && !dragState.moved) return;
  dragState.moved = true;
  if (dragState.pan) {
    terrain3d.offsetX = dragState.start3d.offsetX + dx;
    terrain3d.offsetY = dragState.start3d.offsetY + dy;
  } else {
    terrain3d.yaw = dragState.start3d.yaw + dx / canvas.width * Math.PI * 1.6;
    terrain3d.pitch = clamp(dragState.start3d.pitch + dy / canvas.height * 1.1, 0.42, 1.35);
  }
  draw();
  metrics.status.textContent = dragState.pan ? "3D 지형 화면 이동 중" : "3D 지형 회전 중";
}

function handleCanvasMouseUp() {
  if (dragState?.moved) {
    suppressNextClick = true;
    window.setTimeout(() => {
      suppressNextClick = false;
    }, 0);
  }
  dragState = null;
}

function handleCanvasWheel(event) {
  if (!terrainPreview) return;
  event.preventDefault();
  const factor = Math.exp(-event.deltaY * 0.0015);
  terrain3d.zoom = clamp(terrain3d.zoom * factor, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  terrainState.zoomState.view1ZoomPercent = Math.round(terrain3d.zoom * 100);
  draw();
  metrics.status.textContent = `3D 지형 배율 ${Math.round(terrain3d.zoom * 100)}% · ${terrainLodForZoom().name} 표시`;
}

function planScreenToWorld(clientX, clientY) {
  const rect = planCanvas.getBoundingClientRect();
  const ratioX = planCanvas.width / rect.width;
  const ratioY = planCanvas.height / rect.height;
  const sx = (clientX - rect.left) * ratioX;
  const sy = (clientY - rect.top) * ratioY;
  const map = planMapTransform(planCanvas.width, planCanvas.height);
  return {
    x: (sx - map.x0) / map.scale + map.view.minX,
    y: (sy - map.y0) / map.scale + map.view.minY,
  };
}

function handlePlanMouseDown(event) {
  if (!terrainPreview) return;
  const startWorld = planScreenToWorld(event.clientX, event.clientY);
  planDragState = {
    clientX: event.clientX,
    clientY: event.clientY,
    centerX: planView.centerX,
    centerY: planView.centerY,
    startWorld,
    moved: false,
  };
}

function handlePlanMouseMove(event) {
  if (!planDragState) return;
  const start = planScreenToWorld(planDragState.clientX, planDragState.clientY);
  const current = planScreenToWorld(event.clientX, event.clientY);
  if (Math.hypot(event.clientX - planDragState.clientX, event.clientY - planDragState.clientY) > 3) planDragState.moved = true;
  planView.centerX = planDragState.centerX + (start.x - current.x);
  planView.centerY = planDragState.centerY + (start.y - current.y);
  constrainPlanView();
  drawPlan();
}

function handlePlanMouseUp() {
  planDragState = null;
}

function handlePlanWheel(event) {
  if (!terrainPreview) return;
  event.preventDefault();
  const before = planScreenToWorld(event.clientX, event.clientY);
  const factor = Math.exp(-event.deltaY * 0.0015);
  planView.scale = clamp(planView.scale * factor, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  terrainState.zoomState.view2ZoomPercent = Math.round(planView.scale * 100);
  constrainPlanView();
  const after = planScreenToWorld(event.clientX, event.clientY);
  planView.centerX += before.x - after.x;
  planView.centerY += before.y - after.y;
  constrainPlanView();
  drawPlan();
  metrics.status.textContent = `평면도 배율 ${Math.round(planView.scale * 100)}%`;
}

function handleSectionWheel(event) {
  if (!terrainPreview) return;
  event.preventDefault();
  const rect = sectionCanvas.getBoundingClientRect();
  const cursor = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
  const oldScale = sectionView.scale;
  const oldOffset = sectionView.offset;
  const oldPoint = oldOffset + cursor / oldScale;
  const factor = Math.exp(-event.deltaY * 0.0015);
  sectionView.scale = clamp(sectionView.scale * factor, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  terrainState.zoomState.view3ZoomPercent = Math.round(sectionView.scale * 100);
  sectionView.offset = oldPoint - cursor / sectionView.scale;
  constrainSectionView();
  drawSection();
  metrics.status.textContent = `단면도 배율 ${Math.round(sectionView.scale * 100)}%`;
}

function handleSectionMouseDown(event) {
  if (!terrainPreview) return;
  sectionDragState = {
    clientX: event.clientX,
    offset: sectionView.offset,
  };
}

function handleSectionMouseMove(event) {
  if (!sectionDragState) return;
  const rect = sectionCanvas.getBoundingClientRect();
  const dxRatio = (event.clientX - sectionDragState.clientX) / Math.max(1, rect.width);
  sectionView.offset = sectionDragState.offset - dxRatio / sectionView.scale;
  constrainSectionView();
  drawSection();
}

function handleSectionMouseUp() {
  sectionDragState = null;
}

function handleCanvasClick(event) {
  if (suppressNextClick) return;
  if (!terrainPreview) {
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 낙석지점을 선택하세요";
    return;
  }
  if (!isClientInsideTerrain(event.clientX, event.clientY)) {
    metrics.status.textContent = "표시된 3D 지형 영역 안에서 낙석지점을 선택하세요";
    return;
  }
  const point = screenToWorld(event.clientX, event.clientY);
  if (activeTool === "point") {
    addPointSource(`P${sourceLocations.length + 1}`, point.x, point.y);
  } else if (activeTool === "range") {
    rangeDraft.push(point);
    metrics.status.textContent = `범위 꼭짓점 ${rangeDraft.length}개 선택`;
    draw();
  } else if (activeTool === "measure") {
    measurePoints.push(point);
    if (measurePoints.length === 2) {
      const distance = distanceBetween(measurePoints[0], measurePoints[1]);
      measureLine = { a: measurePoints[0], b: measurePoints[1], distance };
      recordMeasurement("두 점 사이 거리", distance, "m");
      metrics.measureText.textContent = `평면거리 ${numberFormat(distance)}m, 추정 사면거리 ${numberFormat(distance * 1.12)}m`;
      showResultPanel("사용자 지정 거리 측정", measurementResultsHtml());
      measurePoints = [];
      draw();
    } else {
      metrics.measureText.textContent = "첫 지점 선택됨. 두 번째 지점을 클릭하세요.";
    }
  } else if (activeTool === "surface") {
    surfaceDraft.push(point);
    metrics.status.textContent = `지면종류 범위 꼭짓점 ${surfaceDraft.length}개 선택`;
    draw();
  } else if (activeTool === "area") {
    areaMeasureDraft.push(point);
    metrics.status.textContent = `면적 측정 꼭짓점 ${areaMeasureDraft.length}개 선택`;
    draw();
  } else {
    metrics.status.textContent = "상단의 낙석점, 범위, 거리 도구 중 하나를 먼저 선택하세요";
  }
}

function handleTerrainFileChange() {
  const file = controls.terrainFile.files[0];
  if (!file) return;
  const extension = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  if (!supportedTerrainExtensions.has(extension)) {
    controls.terrainFile.value = "";
    metrics.terrainInfo.textContent = "지원되지 않는 파일 형식입니다. GeoTIFF, ASC, XYZ/CSV, OBJ/PLY/STL/GLB/GLTF, LAS 형식을 선택하세요.";
    metrics.status.textContent = "지형 파일 형식 확인 필요";
    return;
  }
  updateProgress(0, "3D 지형 파일 선택 완료");
  loadTerrainFromFile(file);
}

async function loadTerrainFromFile(file) {
  updateProgress(5, "파일 크기 및 형식 확인 중");
  await nextFrame();
  updateProgress(10, "원본 데이터 구조 분석 중");
  const data = new FormData();
  data.append("file", file);
  try {
    const response = await fetch("/api/terrain-preview-upload", {
      method: "POST",
      body: data,
    });
    const preview = await response.json();
    if (!response.ok || !preview.ok) throw new Error(preview.error || "DEM 읽기 실패");
    await applyTerrainPreview(preview);
  } catch (error) {
    metrics.terrainInfo.textContent = `DEM 파일을 화면에 불러오지 못했습니다. ${error.message}`;
    updateProgress(0, `오류: 지형 파일을 불러오지 못했습니다. ${error.message}`);
  }
}

async function loadTerrainFromPath(pathOverride) {
  const path = String(pathOverride || "").trim();
  if (!path) {
    metrics.terrainInfo.textContent = "DEM 파일 경로를 입력하세요.";
    metrics.status.textContent = "파일 경로 필요";
    return;
  }
  updateProgress(5, "파일 크기 및 형식 확인 중");
  await nextFrame();
  updateProgress(10, "원본 데이터 구조 분석 중");
  try {
    const response = await fetch("/api/terrain-preview-path", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path, maxDim: terrainDisplayMaxDim() }),
    });
    const preview = await response.json();
    if (!response.ok || !preview.ok) throw new Error(preview.error || "DEM 경로 읽기 실패");
    await applyTerrainPreview(preview);
  } catch (error) {
    metrics.terrainInfo.textContent = `DEM 경로를 읽지 못했습니다. ${error.message}`;
    updateProgress(0, `오류: 지형 경로를 읽지 못했습니다. ${error.message}`);
  }
}

async function loadTerrainFromNativeDialog() {
  updateProgress(0, "3D 지형 파일 선택 완료");
  try {
    updateProgress(5, "파일 크기 및 형식 확인 중");
    const response = await fetch("/api/select-terrain-file", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maxDim: terrainDisplayMaxDim() }),
    });
    const preview = await response.json();
    if (preview.cancelled) {
      metrics.status.textContent = "파일 선택이 취소되었습니다";
      return;
    }
    if (!response.ok || !preview.ok) throw new Error(preview.error || "지형 파일 선택 실패");
    updateProgress(10, "원본 데이터 구조 분석 중");
    await applyTerrainPreview(preview);
  } catch (error) {
    metrics.terrainInfo.textContent = `선택창 방식으로 파일을 읽지 못했습니다. ${error.message}`;
    metrics.status.textContent = "브라우저 파일 선택으로 다시 시도합니다";
    controls.terrainFile.click();
  }
}

function terrainDisplayMaxDim() {
  const mode = controls.resolutionMode.value;
  if (mode === "original") return 1800;
  if (mode === "high") return 1600;
  if (mode === "split") return 1400;
  if (mode === "tile") return 1600;
  return 900;
}

function loadTerrainUnified() {
  loadTerrainFromNativeDialog();
}

async function applyTerrainPreview(preview) {
  updateProgress(20, "좌표 및 표고값 추출 중");
  await nextFrame();
  const parsedRows = preview.values.map((row) => row.map((value) => (Number.isFinite(Number(value)) ? Number(value) : NaN)));
  updateProgress(30, "좌표계 및 지형 범위 계산 중");
  await nextFrame();
  const masks = createTerrainMasks(parsedRows);
  updateProgress(40, "대용량 데이터 경량화 준비 중");
  await nextFrame();
  updateProgress(50, "분석용 DEM/Height Grid 생성 중");
  const rows = fillMissingTerrainValues(parsedRows, Number(preview.minElevation ?? 0));
  await nextFrame();
  updateProgress(60, "빈 공간 및 결측 영역 보간 중");
  terrainPreview = {
    ...preview,
    values: rows,
    ...masks,
    rowValleyX: buildPreviewValleyLine(rows, preview.bounds),
  };
  world.minX = preview.bounds.minX;
  world.maxX = preview.bounds.maxX;
  world.minY = preview.bounds.minY;
  world.maxY = preview.bounds.maxY;
  terrainState = {
    fileName: preview.name,
    sourceFilePath: preview.path || "",
    sourceFileType: String(preview.name || "").split(".").pop()?.toLowerCase() || "",
    fileSize: Number(preview.sourceFileSize || 0),
    loaded: true,
    coordinateInfo: preview.coordinateInfo || null,
    demAnalysis: preview.demAnalysis || { values: parsedRows },
    demPreview: preview.demPreview || { values: rows },
    visualMeshLOD: preview.conversion?.lod || null,
    contourData: preview.contourLevels || [],
    validAnalysisMask: masks.validAnalysisMask,
    filledAreaMask: masks.filledAreaMask,
    cache: preview.cache || null,
    zoomState: {
      view1ZoomPercent: 100,
      view2ZoomPercent: 100,
      view3ZoomPercent: 100,
      minZoomPercent: ZOOM_MIN_PERCENT,
      maxZoomPercent: ZOOM_MAX_PERCENT,
    },
    createdAt: new Date(),
  };
  currentProjectName = String(preview.name || "낙석궤적_프로젝트").replace(/\.[^.]+$/, "") || "낙석궤적_프로젝트";
  currentProjectHandle = null;
  const spanX = world.maxX - world.minX;
  const spanY = world.maxY - world.minY;
  sourceLocations = [];
  surfaceAreas = [];
  allRows = [];
  filteredRows = [];
  analysisData = emptyAnalysisData();
  selectedSectionSourceId = "all";
  rangeDraft = [];
  surfaceDraft = [];
  areaMeasureDraft = [];
  measureArea = null;
  measureLine = null;
  measurePoints = [];
  selectedSectionSourceId = "all";
  controls.coordX.value = (world.minX + spanX * 0.5).toFixed(1);
  controls.coordY.value = (world.minY + spanY * 0.08).toFixed(1);
  terrainCache = null;
  terrainColorCache = null;
  terrainContourCache = null;
  viewScale = 1;
  viewCenter = {
    x: (world.minX + world.maxX) / 2,
    y: (world.minY + world.maxY) / 2,
  };
  terrain3d = defaultTerrain3d();
  planView = defaultPlanView();
  sectionView = { scale: 1, offset: 0 };
  updateProgress(70, "화면표시용 LOD 지형메쉬 생성 중");
  await nextFrame();
  setCheckboxValue(controls.contours, true);
  setCheckboxValue(controls.slope, false);
  setCheckboxValue(controls.valley, false);
  setCheckboxValue(controls.surfaceOverlay, true);
  setCheckboxValue(controls.sectionLine, true);
  updateSourceList();
  updateSurfaceList();
  renderSectionTabs();
  fillSourceFilter();
  updateMetrics();
  setActiveTool(null);
  metrics.toolHint.classList.add("is-loaded");
  metrics.toolHint.textContent = "3D 지형 불러오기 완료: 상단의 낙석점 또는 범위 도구를 선택한 뒤 암반 위치를 지정하세요.";
  const modeText = preview.cache?.reused ? "캐시 재사용" : preview.optimizationRequired ? "자동 최적화 DEM/LOD" : "DEM/LOD 표시";
  metrics.terrainInfo.textContent = `${preview.name} 불러오기 완료 · 원본 ${preview.originalWidth.toLocaleString("ko-KR")}×${preview.originalHeight.toLocaleString("ko-KR")} · 표시 ${preview.displayWidth}×${preview.displayHeight} · 해상도 ${numberFormat(preview.cellSizeX, 3)}m · 고도 ${numberFormat(preview.minElevation)}~${numberFormat(preview.maxElevation)}m · ${modeText}`;
  metrics.status.textContent = preview.cache?.message || "DEM 지형 표시 완료";
  currentAnalysisTitle = "";
  markProjectDirty();
  syncCommandButtonState();
  updateProgress(80, "등고선 및 해발고도 라벨 생성 중");
  draw();
  await nextFrame();
  updateProgress(90, "1번창·2번창·3번창 표시 데이터 연결 중");
  drawSection();
  drawPlan();
  await nextFrame();
  updateProgress(100, "3D 지형 불러오기 완료");
}

function buildPreviewValleyLine(rows, bounds) {
  if (!rows.length) return [];
  const spanX = bounds.maxX - bounds.minX;
  return rows.map((row) => {
    let bestIndex = 0;
    let bestValue = Infinity;
    row.forEach((value, index) => {
      if (Number.isFinite(value) && value < bestValue) {
        bestValue = value;
        bestIndex = index;
      }
    });
    return bounds.minX + (bestIndex / Math.max(1, row.length - 1)) * spanX;
  });
}

function handleTerrainFileAccepted(file) {
  terrainState = {
    fileName: file.name,
    fileSize: file.size,
    loaded: true,
  };
  const sizeMb = file.size / (1024 * 1024);
  metrics.terrainInfo.textContent = `${file.name} 선택됨 · ${numberFormat(sizeMb, 2)}MB · ${controls.resolutionMode.options[controls.resolutionMode.selectedIndex].textContent}`;
  metrics.status.textContent = "지형 파일 선택 완료";
  terrainCache = null;
  terrainColorCache = null;
  terrainContourCache = null;
  runSyntheticAnalysis({ silent: true });
}

function handleResolutionChange() {
  const fileText = terrainState.loaded ? terrainState.fileName : "3D 지형 미불러옴";
  metrics.terrainInfo.textContent = `${fileText} · ${controls.resolutionMode.options[controls.resolutionMode.selectedIndex].textContent}`;
}

function applySurfacePreset() {
  const preset = surfacePresets[controls.surfacePreset.value] || surfacePresets.rock;
  controls.friction.value = preset.friction;
  controls.rolling.value = preset.rolling;
  controls.restitution.value = preset.restitution;
  controls.roughness.value = preset.roughness;
  runSyntheticAnalysis({ silent: true });
}

function hexToRgba(hex, alpha = 0.36) {
  const clean = String(hex || "").trim();
  const match = /^#?([0-9a-f]{6})$/i.exec(clean);
  if (!match) return null;
  const value = parseInt(match[1], 16);
  const r = (value >> 16) & 255;
  const g = (value >> 8) & 255;
  const b = value & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

function surfaceColorSettings() {
  const surface = controls.surfacePreset.value;
  const next = window.prompt(`${labels.surface[surface]} 색상을 #RRGGBB 형식으로 입력하세요.`, "");
  if (!next) {
    metrics.status.textContent = "지면종류 색상 설정을 취소했습니다";
    return;
  }
  const rgba = hexToRgba(next, surface === "tree" ? 0.38 : 0.34);
  if (!rgba) {
    metrics.status.textContent = "색상 형식은 #808080 처럼 입력하세요";
    return;
  }
  surfacePresets[surface].color = rgba;
  draw();
  metrics.status.textContent = `${labels.surface[surface]} 표시 색상을 변경했습니다`;
}

function exportPng() {
  draw();
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, "rockfall_plan.png");
  }, "image/png");
}

function excelValue(value) {
  if (value === undefined || value === null || Number.isNaN(value)) return "";
  if (typeof value === "boolean") return value ? "예" : "아니오";
  return value;
}

function xmlEscape(value) {
  return String(excelValue(value)).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[char]);
}

function worksheetXml(name, rows) {
  return `<Worksheet ss:Name="${xmlEscape(name).slice(0, 31)}"><Table>${rows
    .map((row) => `<Row>${row.map((cell) => {
      const value = excelValue(cell);
      const type = typeof value === "number" && Number.isFinite(value) ? "Number" : "String";
      return `<Cell><Data ss:Type="${type}">${xmlEscape(value)}</Data></Cell>`;
    }).join("")}</Row>`)
    .join("")}</Table><AutoFilter x:Range="R2C1:R2C${Math.max(1, rows[1]?.length || rows[0]?.length || 1)}" xmlns="urn:schemas-microsoft-com:office:excel"/></Worksheet>`;
}

function excelDateStamp() {
  const now = new Date();
  const pad = (value) => String(value).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
}

function exportExcel(scope = "all") {
  if (!allRows.length) {
    metrics.status.textContent = "엑셀로 출력할 분석결과가 없습니다. 낙석 실행 후 다시 시도하세요.";
    return;
  }
  const data = analysisData.individualRows.length ? analysisData : buildAnalysisData(allRows);
  const overall = data.summaries.overall;
  const summaryRows = [
    ["전체 분석 요약"],
    ["항목", "값", "단위"],
    ["전체 낙석지점 수", data.sourceRecords.length, "개"],
    ["전체 낙석범위 수", data.rangeRecords.length, "개"],
    ["전체 발생 낙석 수", overall.count, "개"],
    ["전체 정지 낙석 수", overall.stoppedCount, "개"],
    ["전체 최초 정지거리", overall.firstStopDistance, "m"],
    ["전체 평균 정지거리", overall.meanStopDistance, "m"],
    ["전체 최대 정지거리", overall.maxStopDistance, "m"],
    ["전체 정지점 분포거리", overall.stopSpreadDistance, "m"],
    ["전체 정지점 분포면적", overall.stopArea, "m²"],
    ["전체 평균 이동거리", overall.meanMoveDistance, "m"],
    ["전체 최대 이동거리", overall.maxMoveDistance, "m"],
    ["전체 평균 고도차", overall.meanElevationDrop, "m"],
    ["전체 최대 고도차", overall.maxElevationDrop, "m"],
    ["전체 평균 경사도", overall.meanSlope, "deg"],
    ["전체 최대 경사도", overall.maxSlope, "deg"],
    ["주요 이동 방향", overall.dominantDirection, ""],
    ["주요 정지 원인", overall.majorStopReason, ""],
  ];
  const pointRows = [
    ["낙석지점별 분석결과"],
    ["낙석지점 ID", "낙석지점 이름", "시작 좌표 X", "시작 좌표 Y", "시작 좌표 Z", "발생 낙석 수", "정지 낙석 수", "최초 정지거리", "평균 정지거리", "최대 정지거리", "정지점 분포거리", "정지점 분포면적", "평균 이동거리", "최대 이동거리", "평균 고도차", "최대 고도차", "평균 경사도", "최대 경사도", "주요 이동 방향", "주요 정지 원인", "적용 지면종류", "암석 형태", "암석 가로", "암석 세로", "암석 높이", "암석 중량"],
    ...data.summaries.byPoint.map((row) => [row.id, row.name, row.x, row.y, row.z, row.count, row.stoppedCount, row.firstStopDistance, row.meanStopDistance, row.maxStopDistance, row.stopSpreadDistance, row.stopArea, row.meanMoveDistance, row.maxMoveDistance, row.meanElevationDrop, row.maxElevationDrop, row.meanSlope, row.maxSlope, row.dominantDirection, row.majorStopReason, row.majorSurface, row.majorShape, controls.rockWidth.value, controls.rockLength.value, controls.rockHeight.value, controls.rockWeight.value]),
  ];
  const rangeRows = [
    ["낙석범위별 분석결과"],
    ["낙석범위 ID", "낙석범위 이름", "중심 좌표 X", "중심 좌표 Y", "중심 좌표 Z", "낙석범위 면적", "자동 생성 시작점 수", "발생 낙석 수", "정지 낙석 수", "최초 정지거리", "평균 정지거리", "최대 정지거리", "정지점 분포거리", "정지점 분포면적", "평균 이동거리", "최대 이동거리", "평균 고도차", "최대 고도차", "주요 이동 방향", "주요 정지 원인", "적용 지면종류", "암석 형태", "암석 가로", "암석 세로", "암석 높이", "암석 중량"],
    ...data.summaries.byRange.map((row) => [row.id, row.name, row.x, row.y, row.z, row.area || 0, row.pointCount || 0, row.count, row.stoppedCount, row.firstStopDistance, row.meanStopDistance, row.maxStopDistance, row.stopSpreadDistance, row.stopArea, row.meanMoveDistance, row.maxMoveDistance, row.meanElevationDrop, row.maxElevationDrop, row.dominantDirection, row.majorStopReason, row.majorSurface, row.majorShape, controls.rockWidth.value, controls.rockLength.value, controls.rockHeight.value, controls.rockWeight.value]),
  ];
  const individualRows = [
    ["개별 낙석 결과"],
    ["낙석 ID", "낙석지점 ID", "낙석범위 ID", "시작 좌표 X", "시작 좌표 Y", "시작 좌표 Z", "정지 좌표 X", "정지 좌표 Y", "정지 좌표 Z", "시작 고도", "정지 고도", "고도차", "총 이동거리", "평면거리", "단면선 투영거리", "단면선 좌우 이격거리", "정지점 고도", "정지 원인", "통과 지면종류", "암석 형태", "암석 가로", "암석 세로", "암석 높이", "암석 중량", "채움색 HEX", "채움색 이름", "도형 형태"],
    ...data.individualRows.map((row) => [
      row.rock_id, 
      row.source_type === "point" ? row.source_id : "", 
      row.source_type === "range" ? row.range_id : "", 
      row.start_x, row.start_y, row.start_z, 
      row.final_x, row.final_y, row.final_z, 
      row.start_z, row.stop_z, row.elevation_drop_m, 
      row.total_distance_m, row.planar_distance_m, 
      row.section_projection_m, row.section_lateral_offset_m, 
      row.final_z, row.stop_reason_label, 
      labels.surface[row.surface_type] || row.surface_type, 
      labels.shape[row.rock_shape] || row.rock_shape, 
      row.width_m, row.length_m, row.height_m, row.mass_t,
      labels.sizeColor[row.rock_size_class],
      labels.sizeColorName[row.rock_size_class],
      labels.shapeSymbol[row.rock_shape]
    ]),
  ];
  const planRows = [
    ["평면도 정지분포 면적 결과"],
    ["분석 구분", "낙석지점 ID", "낙석범위 ID", "최종 정지점 수", "외곽선 산출 방식", "정지점 분포면적", "외곽선 둘레 길이", "최소 X", "최대 X", "최소 Y", "최대 Y", "비고"],
    ...data.summaries.planAreas.map((row) => {
      const xs = (row.hull || []).map((point) => point[0]);
      const ys = (row.hull || []).map((point) => point[1]);
      return [row.analysisType, row.sourceId, row.rangeId, (row.hull || []).length, row.method, row.area, row.perimeter, xs.length ? Math.min(...xs) : "", xs.length ? Math.max(...xs) : "", ys.length ? Math.min(...ys) : "", ys.length ? Math.max(...ys) : "", row.method === "Convex Hull" ? "기본 외곽선" : "점 또는 선형 분포"];
    }),
  ];
  const sectionRows = [
    ["단면도 정지분포 거리 결과"],
    ["분석 구분", "낙석지점 ID", "낙석범위 ID", "단면선 시작 좌표 X", "단면선 시작 좌표 Y", "단면선 시작 좌표 Z", "단면선 끝 좌표 X", "단면선 끝 좌표 Y", "단면선 끝 좌표 Z", "최초 정지거리", "평균 정지거리", "최대 정지거리", "정지점 분포거리", "단면선 총 길이", "시작점 고도", "최저 정지점 고도", "최대 고도차", "비고"],
    ...data.summaries.sectionDistances.map((row) => {
      const line = row.line;
      const sourceRows = data.individualRows.filter((item) => item.source_id === (row.sourceId || row.rangeId));
      const minStopZ = sourceRows.length ? Math.min(...sourceRows.map((item) => item.final_z)) : "";
      return [row.analysisType, row.sourceId, row.rangeId, line?.start.x, line?.start.y, line?.start.z, line?.end.x, line?.end.y, line?.end.z, row.firstStopDistance, row.meanStopDistance, row.maxStopDistance, row.stopSpreadDistance, line?.totalLength, line?.start.z, minStopZ, row.maxElevationDrop, row.firstStopDistance < 0 ? "상향 또는 역방향 이동 포함" : ""];
    }),
  ];
  const surfaceRows = [
    ["지면종류별 분석결과"],
    ["지면종류", "해당 구간을 통과한 낙석 수", "평균 이동거리", "평균 정지거리", "평균 속도 변화", "평균 고도차", "정지 발생 횟수", "정지 비율", "비고"],
    ...data.summaries.bySurface.map((row) => [row.surfaceLabel, row.count, row.meanMoveDistance, row.meanStopDistance, "", row.meanElevationDrop, row.stoppedCount, row.count ? row.stoppedCount / row.count : 0, ""]),
  ];
  const sizeRows = [
    ["암석크기별 분석결과"],
    ["암석 크기", "낙석 수", "최종 정지점 수", "평균 이동거리", "최대 이동거리", "최초 정지거리", "평균 정지거리", "최대 정지거리", "정지점 분포거리", "정지점 분포면적", "외곽선 둘레 길이", "평균 고도차", "최대 고도차", "주요 정지 원인", "통과한 주요 지면종류", "사용 색상 HEX"],
    ...data.summaries.bySize.map((row) => [row.sizeLabel, row.count, row.stoppedCount, row.meanMoveDistance, row.maxMoveDistance, row.firstStopDistance, row.meanStopDistance, row.maxStopDistance, row.stopSpreadDistance, row.stopArea, row.stopPerimeter, row.meanElevationDrop, row.maxElevationDrop, row.majorStopReason, row.majorSurface, row.color]),
  ];  const shapeRows = [
    ["암석형태별 분석결과"],
    ["암석 형태", "발생 낙석 수", "평균 이동거리", "평균 정지거리", "최대 정지거리", "평균 튐 높이", "평균 고도차", "주요 정지 원인", "비고"],
    ...data.summaries.byShape.map((row) => [row.shapeLabel, row.count, row.meanMoveDistance, row.meanStopDistance, row.maxStopDistance, "", row.meanElevationDrop, row.majorStopReason, ""]),
  ];
  const sizeShapeRows = [
    ["크기·형태 복합분석"],
    ["암석 크기", "암석 형태", "낙석 수", "최종 정지점 수", "평균 이동거리", "최대 이동거리", "최초 정지거리", "평균 정지거리", "최대 정지거리", "정지점 분포거리", "정지점 분포면적", "외곽선 둘레 길이", "평균 고도차", "최대 고도차", "주요 정지 원인", "사용 채움색", "사용 도형"],
    ...data.summaries.bySizeShape.map((row) => [row.sizeLabel, row.shapeLabel, row.count, row.stoppedCount, row.meanMoveDistance, row.maxMoveDistance, row.firstStopDistance, row.meanStopDistance, row.maxStopDistance, row.stopSpreadDistance, row.stopArea, row.stopPerimeter, row.meanElevationDrop, row.maxElevationDrop, row.majorStopReason, row.color, row.symbol]),
  ];  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:o="urn:schemas-microsoft-com:office:office"
 xmlns:x="urn:schemas-microsoft-com:office:excel"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Center"/><Font ss:FontName="맑은 고딕" ss:Size="10"/></Style>
 </Styles>
 ${[
    worksheetXml("전체 분석 요약", summaryRows),
    worksheetXml("낙석지점별 분석결과", pointRows),
    worksheetXml("낙석범위별 분석결과", rangeRows),
    worksheetXml("개별 낙석 결과", individualRows),
    worksheetXml("평면도 면적 결과", planRows),
    worksheetXml("단면도 거리 결과", sectionRows),
    worksheetXml("지면종류별 분석결과", surfaceRows),
    worksheetXml("암석크기별 분석결과", sizeRows),
    worksheetXml("암석형태별 분석결과", shapeRows),
    worksheetXml("크기형태 복합분석", sizeShapeRows),
  ].join("")}
</Workbook>`;
  const projectName = terrainState.fileName.replace(/\.[^.]+$/, "") || "프로젝트";
  downloadBlob(new Blob([workbook], { type: "application/vnd.ms-excel;charset=utf-8" }), `낙석궤적_분석결과_${projectName}_${excelDateStamp()}.xls`);
  metrics.status.textContent = "엑셀 분석결과를 출력했습니다";
}

function exportSvg() {
  const svg = buildSvg();
  downloadBlob(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "rockfall_plan.svg");
}

function exportHeaders() {
  return [
    "scenario",
    "source",
    "source_type",
    "rock_size_class",
    "rock_shape",
    "width_m",
    "length_m",
    "height_m",
    "density_t_m3",
    "mass_t",
    "surface_type",
    "friction",
    "roughness",
    "start_x",
    "start_y",
    "final_x",
    "final_y",
    "final_z",
    "planar_distance_m",
    "surface_distance_m",
    "stop_reason",
    "passed_valley",
    "stopped_in_valley",
    "final_slope_deg",
    "final_valley_concentration",
  ];
}

function buildSvg() {
  const width = 1280;
  const height = 820;
  const hull = convexHull(filteredRows.map((row) => [row.final_x, row.final_y]));
  const hullPoints = hull.map(([x, y]) => {
    const p = project(x, y, width, height);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  });
  const pathStride = Math.max(1, Math.ceil(filteredRows.length / 800));
  const pathLines = filteredRows
    .filter((_, index) => index % pathStride === 0)
    .map((row) => {
      const a = project(row.start_x, row.start_y, width, height);
      const b = project(row.final_x, row.final_y, width, height);
      const color = row.rock_size_class === "large" || row.rock_size_class === "extra_large" ? "#ff35c8" : "#20e7ff";
      return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${color}" stroke-opacity="0.35" stroke-width="1.4" />`;
    })
    .join("");
  const stops = filteredRows
    .filter((_, index) => index % pathStride === 0)
    .map((row) => {
      const p = project(row.final_x, row.final_y, width, height);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3" fill="#ff35c8" />`;
    })
    .join("");
  const sources = sourceLocations
    .map((source) => {
      const p = project(source.x, source.y, width, height);
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="9" fill="#ffc247" /><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" font-size="12" text-anchor="middle" fill="#061018" font-weight="700">${escapeHtml(source.name.slice(0, 4))}</text>`;
    })
    .join("");
  const surfacePolygons = surfaceAreas
    .map((area) => {
      const preset = surfacePresets[area.surface] || surfacePresets.rock;
      const points = area.vertices.map((point) => {
        const p = project(point.x, point.y, width, height);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      });
      return points.length >= 3 ? `<polygon points="${points.join(" ")}" fill="${preset.color}" stroke="#ffffff" stroke-opacity="0.48" stroke-width="1.2" />` : "";
    })
    .join("");
  const valleySvg = controls.valley.checked
    ? `<path d="M ${Array.from({ length: 80 }, (_, i) => {
        const y = world.minY + (i / 79) * (world.maxY - world.minY);
        const p = project(valleyCenterX(y), y, width, height);
        return `${i === 0 ? "" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }).join(" ")}" fill="none" stroke="#5ed9ff" stroke-width="3" />`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" fill="#09111f" />
  <text x="28" y="36" fill="#f7fbff" font-size="22" font-weight="700">낙석 이동경로 및 정지분포 평면도</text>
  <text x="28" y="64" fill="#a9b9d0" font-size="14">축척 막대 50m · 좌표 단위 m · ${escapeHtml(terrainState.fileName)}</text>
  ${surfacePolygons}
  ${valleySvg}
  ${hullPoints.length > 2 ? `<polygon points="${hullPoints.join(" ")}" fill="#ff35c8" fill-opacity="0.16" stroke="#ff35c8" stroke-width="2" />` : ""}
  ${pathLines}
  ${stops}
  ${sources}
  <line x1="28" y1="${height - 38}" x2="128" y2="${height - 38}" stroke="#f7fbff" stroke-width="8" />
  <text x="28" y="${height - 50}" fill="#f7fbff" font-size="13">0m</text>
  <text x="106" y="${height - 50}" fill="#f7fbff" font-size="13">50m</text>
</svg>`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" })[char]);
}

function loop() {
  if (!animationOn) return;
  animationTick += 0.006;
  draw();
  frameHandle = requestAnimationFrame(loop);
}

function closeMenus() {
  document.querySelectorAll(".menu-item.is-open").forEach((item) => item.classList.remove("is-open"));
}

function bindMenuBar() {
  document.querySelectorAll(".menu-trigger").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.stopPropagation();
      const item = button.closest(".menu-item");
      const submenu = item.querySelector(".submenu");
      const wasOpen = item.classList.contains("is-open");
      closeMenus();
      if (submenu && !wasOpen) item.classList.add("is-open");
      setMenuPanelForMenu(button.textContent.trim());
    });
  });
  document.addEventListener("click", closeMenus);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeMenus();
  });
}

function setSelectValue(select, value) {
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
}

function setCheckboxValue(checkbox, value) {
  checkbox.checked = value;
  checkbox.dispatchEvent(new Event("change", { bubbles: true }));
}

function toggleCheckbox(checkbox, label) {
  if (!terrainPreview) {
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 표시 항목을 선택하세요";
    syncCommandButtonState();
    return;
  }
  setCheckboxValue(checkbox, !checkbox.checked);
  metrics.status.textContent = `${label} ${checkbox.checked ? "켜짐" : "꺼짐"}`;
  syncCommandButtonState();
}

function toggleTerrainContours() {
  if (!terrainPreview) {
    metrics.status.textContent = "먼저 3D 지형데이터를 불러온 뒤 등고선을 선택하세요";
    syncCommandButtonState();
    return;
  }
  setCheckboxValue(controls.contours, !controls.contours.checked);
  if (controls.contours.checked && controls.renderMode.value === "color") controls.renderMode.value = "combined";
  if (!controls.contours.checked && controls.renderMode.value === "contour") controls.renderMode.value = "color";
  terrainColorCache = null;
  draw();
  metrics.status.textContent = `등고선 ${controls.contours.checked ? "켜짐" : "꺼짐"}`;
  syncCommandButtonState();
}

function zoomView(factor) {
  terrain3d.zoom = clamp(terrain3d.zoom * factor, ZOOM_MIN_PERCENT / 100, ZOOM_MAX_PERCENT / 100);
  terrainState.zoomState.view1ZoomPercent = Math.round(terrain3d.zoom * 100);
  draw();
  metrics.status.textContent = `3D 지형 배율 ${Math.round(terrain3d.zoom * 100)}% · ${terrainLodForZoom().name} 표시`;
}

function fitView() {
  viewScale = 1;
  viewCenter = {
    x: (world.minX + world.maxX) / 2,
    y: (world.minY + world.maxY) / 2,
  };
  terrain3d = defaultTerrain3d();
  planView = defaultPlanView();
  sectionView = { scale: 1, offset: 0 };
  if (terrainState.zoomState) {
    terrainState.zoomState.view1ZoomPercent = 100;
    terrainState.zoomState.view2ZoomPercent = 100;
    terrainState.zoomState.view3ZoomPercent = 100;
  }
  draw();
  metrics.status.textContent = "전체 지형 보기";
}

function resetProject() {
  terrainPreview = null;
  terrainState = {
    fileName: "새 분석",
    fileSize: 0,
    loaded: false,
    coordinateInfo: null,
    demAnalysis: null,
    demPreview: null,
    visualMeshLOD: null,
    contourData: [],
    validAnalysisMask: null,
    filledAreaMask: null,
    cache: null,
    zoomState: {
      view1ZoomPercent: 100,
      view2ZoomPercent: 100,
      view3ZoomPercent: 100,
      minZoomPercent: ZOOM_MIN_PERCENT,
      maxZoomPercent: ZOOM_MAX_PERCENT,
    },
  };
  currentProjectHandle = null;
  currentProjectName = "새 프로젝트";
  currentAnalysisTitle = "";
  world.minX = 20;
  world.maxX = 110;
  world.minY = 0;
  world.maxY = 95;
  viewCenter = {
    x: (world.minX + world.maxX) / 2,
    y: (world.minY + world.maxY) / 2,
  };
  terrain3d = defaultTerrain3d();
  planView = defaultPlanView();
  sectionView = { scale: 1, offset: 0 };
  sourceLocations = [];
  surfaceAreas = [];
  allRows = [];
  filteredRows = [];
  analysisData = emptyAnalysisData();
  rangeDraft = [];
  surfaceDraft = [];
  areaMeasureDraft = [];
  measureArea = null;
  measureLine = null;
  measurePoints = [];
  viewScale = 1;
  controls.source.value = "all";
  controls.size.value = "all";
  controls.shape.value = "all";
  terrainCache = null;
  terrainColorCache = null;
  terrainContourCache = null;
  activeTool = null;
  [controls.toolPoint, controls.toolRange, controls.toolMeasure].forEach((button) => button.classList.remove("is-active"));
  setCheckboxValue(controls.contours, false);
  setCheckboxValue(controls.slope, false);
  setCheckboxValue(controls.valley, false);
  setCheckboxValue(controls.paths, true);
  setCheckboxValue(controls.surfaceOverlay, true);
  setCheckboxValue(controls.sectionLine, true);
  setSelectValue(controls.renderMode, "combined");
  setSelectValue(controls.planRenderMode, "combined");
  updateSourceList();
  updateSurfaceList();
  fillSourceFilter();
  updateMetrics();
  hideResultPanel();
  metrics.toolHint.classList.remove("is-loaded");
  metrics.toolHint.innerHTML = "<h2>3D분석지형</h2>";
  metrics.terrainInfo.textContent = "아직 3D 지형데이터를 불러오지 않았습니다.";
  updateProgress(0, "");
  draw();
  setMenuPanelForMenu("파일");
  syncCommandButtonState();
  metrics.status.textContent = "새 분석을 시작했습니다";
  markProjectDirty();
}

function focusPanel(selector, message) {
  const target = document.querySelector(selector);
  if (target) target.scrollIntoView({ block: "nearest", inline: "nearest" });
  metrics.status.textContent = message;
}

function toggleAnimation() {
  controls.play.click();
}

function projectSnapshot() {
  return {
    version: 1,
    savedAt: new Date().toISOString(),
    terrain: terrainState,
    terrainPreview,
    world: { ...world },
    sources: sourceLocations,
    surfaceAreas,
    rock: {
      shape: controls.rockShape.value,
      width: controls.rockWidth.value,
      length: controls.rockLength.value,
      height: controls.rockHeight.value,
      weight: controls.rockWeight.value,
    },
    display: {
      terrainRenderMode: controls.renderMode.value,
      planRenderMode: controls.planRenderMode.value,
      contours: controls.contours.checked,
      valley: controls.valley.checked,
      paths: controls.paths.checked,
      sectionLine: controls.sectionLine.checked,
      surfaceOverlay: controls.surfaceOverlay.checked,
      terrain3d,
      planView,
      sectionView,
      displayOptions,
    },
    analysis: {
      rows: allRows,
      analysisData,
      currentResultView,
      pendingResultAction: pendingResultView?.action || "showOverallResult",
    },
  };
}

function projectBlob() {
  return new Blob([JSON.stringify(projectSnapshot(), null, 2)], { type: "application/json;charset=utf-8" });
}

async function writeProjectHandle(handle) {
  const writable = await handle.createWritable();
  await writable.write(projectBlob());
  await writable.close();
}

async function saveProject() {
  try {
    if (currentProjectHandle) {
      const overwrite = window.confirm("현재 프로젝트 파일에 덮어쓰시겠습니까?");
      if (!overwrite) return;
      await writeProjectHandle(currentProjectHandle);
      clearProjectDirty();
      metrics.status.textContent = "프로젝트를 저장했습니다";
      return;
    }
    await saveProjectAs();
  } catch (error) {
    metrics.status.textContent = `프로젝트 저장 실패: ${error.message}`;
  }
}

async function saveProjectAs() {
  const suggestedName = `${currentProjectName.replace(/[\\/:*?"<>|]/g, "_") || "낙석궤적_프로젝트"}.rock3d`;
  try {
    if (window.showSaveFilePicker) {
      currentProjectHandle = await window.showSaveFilePicker({
        suggestedName,
        types: [
          {
            description: "낙석궤적 3D 프로젝트",
            accept: { "application/json": [".json"], "application/octet-stream": [".rock3d", ".rproj"] },
          },
        ],
      });
      await writeProjectHandle(currentProjectHandle);
      currentProjectName = currentProjectHandle.name.replace(/\.(rock3d|rproj|json)$/i, "") || currentProjectName;
      clearProjectDirty();
      metrics.status.textContent = "다른 이름으로 프로젝트를 저장했습니다";
      return;
    }
    downloadBlob(projectBlob(), suggestedName);
    clearProjectDirty();
    metrics.status.textContent = "프로젝트 파일을 다운로드 방식으로 저장했습니다";
  } catch (error) {
    if (error.name === "AbortError") {
      metrics.status.textContent = "프로젝트 저장이 취소되었습니다";
      return;
    }
    metrics.status.textContent = `프로젝트 저장 실패: ${error.message}`;
  }
}

async function restoreProjectData(data, fileName = "프로젝트", fileHandle = null) {
  if (data.terrainPreview?.values?.length && data.terrainPreview?.bounds) {
    await applyTerrainPreview(data.terrainPreview);
  } else if (data.world) {
    Object.assign(world, data.world);
  }
  currentProjectHandle = fileHandle;
  currentProjectName = fileName.replace(/\.(rock3d|rproj|json)$/i, "") || "프로젝트";
  sourceLocations = Array.isArray(data.sources) ? data.sources : [];
  surfaceAreas = Array.isArray(data.surfaceAreas) ? data.surfaceAreas : [];
  if (data.terrain) terrainState = { ...terrainState, ...data.terrain };
  if (data.rock) {
    controls.rockShape.value = data.rock.shape || controls.rockShape.value;
    controls.rockWidth.value = data.rock.width || controls.rockWidth.value;
    controls.rockLength.value = data.rock.length || controls.rockLength.value;
    controls.rockHeight.value = data.rock.height || controls.rockHeight.value;
    controls.rockWeight.value = data.rock.weight || controls.rockWeight.value;
  }
  if (data.display) {
    controls.renderMode.value = data.display.terrainRenderMode || controls.renderMode.value;
    controls.planRenderMode.value = data.display.planRenderMode || controls.planRenderMode.value;
    controls.contours.checked = Boolean(data.display.contours);
    controls.valley.checked = Boolean(data.display.valley);
    controls.paths.checked = data.display.paths !== false;
    controls.sectionLine.checked = data.display.sectionLine !== false;
    controls.surfaceOverlay.checked = data.display.surfaceOverlay !== false;
    if (data.display.terrain3d) terrain3d = { ...defaultTerrain3d(), ...data.display.terrain3d };
    if (data.display.planView) planView = { ...defaultPlanView(), ...data.display.planView };
    if (data.display.sectionView) sectionView = { scale: 1, offset: 0, ...data.display.sectionView };
    if (data.display.displayOptions) Object.assign(displayOptions, data.display.displayOptions);
  }
  if (data.analysis?.rows?.length) {
    allRows = data.analysis.rows;
    analysisData = data.analysis.analysisData || buildAnalysisData(allRows);
    currentResultView = data.analysis.currentResultView || "overall";
    pendingResultView = Object.values(resultViewDefaults).find((item) => item.action === data.analysis.pendingResultAction) || resultViewDefaults[currentResultView] || resultViewDefaults.overall;
  } else {
    allRows = [];
    analysisData = emptyAnalysisData();
  }
  selectedSectionSourceId = "all";
  updateSourceList();
  updateSurfaceList();
  fillSourceFilter();
  applyFilters();
  renderResultView(currentResultView);
  renderSectionTabs();
  updateMetrics();
  draw();
  clearProjectDirty();
  metrics.status.textContent = "프로젝트를 열었습니다";
}

function openProjectWithFile(file, fileHandle = null) {
  const reader = new FileReader();
  reader.addEventListener("load", async () => {
    try {
      await restoreProjectData(JSON.parse(String(reader.result || "{}")), file.name, fileHandle);
    } catch (error) {
      metrics.status.textContent = `프로젝트 파일을 읽지 못했습니다. ${error.message}`;
    }
  });
  reader.readAsText(file);
}

async function openProject() {
  if (projectDirty && !window.confirm("저장되지 않은 변경사항이 있습니다. 저장하지 않고 다른 프로젝트를 여시겠습니까?")) return;
  if (window.showOpenFilePicker) {
    try {
      const [handle] = await window.showOpenFilePicker({
        types: [
          {
            description: "낙석궤적 3D 프로젝트",
            accept: { "application/json": [".json"], "application/octet-stream": [".rock3d", ".rproj"] },
          },
        ],
        multiple: false,
      });
      openProjectWithFile(await handle.getFile(), handle);
      return;
    } catch (error) {
      if (error.name === "AbortError") {
        metrics.status.textContent = "프로젝트 열기가 취소되었습니다";
        return;
      }
      metrics.status.textContent = `프로젝트 열기 오류: ${error.message}`;
    }
  }
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".rock3d,.rproj,.json";
  input.addEventListener("change", () => {
    const file = input.files?.[0];
    if (!file) return;
    openProjectWithFile(file);
  });
  input.click();
}

function exportResults() {
  showResultPanel("결과 내보내기", "Excel 표, PNG 이미지, SVG 벡터 도면, PDF 인쇄용 화면을 순서대로 내보낼 수 있습니다.");
  exportExcel();
}

function exitApp() {
  if (projectDirty && !window.confirm("저장되지 않은 변경사항이 있습니다. 종료하시겠습니까?")) return;
  metrics.status.textContent = "프로그램 종료 요청 중입니다";
  fetch("/api/shutdown", { method: "POST" }).catch(() => {});
  window.setTimeout(() => {
    window.close();
    metrics.status.textContent = "브라우저 창을 닫으면 종료됩니다";
  }, 250);
}

function setWorkspaceLayout(layout) {
  const classes = ["layout-terrain", "layout-plan", "layout-section", "layout-results", "layout-terrain-plan", "layout-terrain-section", "layout-plan-section", "layout-all"];
  workspaceEl.classList.remove(...classes);
  if (layout && layout !== "default") workspaceEl.classList.add(`layout-${layout}`);
  if (layout === "results") {
    showResultPanel(metrics.resultTitle.textContent || "분석결과");
    renderResultView(currentResultView);
  } else {
    hideResultPanel();
  }
  window.setTimeout(draw, 0);
}

function resetWindowSizes() {
  workspaceEl.style.removeProperty("--terrain-col");
  workspaceEl.style.removeProperty("--result-col");
  workspaceEl.style.removeProperty("--side-col");
  document.querySelector(".result-pane")?.style.removeProperty("--plan-row");
  document.querySelector(".result-pane")?.style.removeProperty("--section-row");
  setWorkspaceLayout("default");
  metrics.status.textContent = "창 배치와 크기를 기본값으로 복원했습니다";
}

let splitterDrag = null;

function beginSplitterDrag(kind, event) {
  if (event.button !== undefined && event.button !== 0) return;
  const resultPane = document.querySelector(".result-pane");
  splitterDrag = {
    kind,
    resultPane,
  };
  document.body.classList.add("is-resizing");
  document.body.style.cursor = kind === "result" ? "row-resize" : "col-resize";
  event.preventDefault();
}

function handleSplitterDrag(event) {
  if (!splitterDrag) return;
  const workspaceRect = workspaceEl.getBoundingClientRect();
  if (splitterDrag.kind === "main") {
    const sideWidth = parseFloat(getComputedStyle(workspaceEl).getPropertyValue("--side-col")) || 290;
    const maxTerrain = Math.max(300, workspaceRect.width - sideWidth - 330);
    const terrainWidth = clamp(event.clientX - workspaceRect.left, 300, maxTerrain);
    workspaceEl.style.setProperty("--terrain-col", `${terrainWidth}px`);
  }
  if (splitterDrag.kind === "side") {
    const sideWidth = clamp(workspaceRect.right - event.clientX, 230, Math.min(560, workspaceRect.width * 0.45));
    workspaceEl.style.setProperty("--side-col", `${sideWidth}px`);
  }
  if (splitterDrag.kind === "result" && splitterDrag.resultPane) {
    const rect = splitterDrag.resultPane.getBoundingClientRect();
    const planHeight = clamp(event.clientY - rect.top - 10, 160, Math.max(170, rect.height - 190));
    splitterDrag.resultPane.style.setProperty("--plan-row", `${planHeight}px`);
    splitterDrag.resultPane.style.setProperty("--section-row", "minmax(160px, 1fr)");
  }
  draw();
}

function endSplitterDrag() {
  if (!splitterDrag) return;
  splitterDrag = null;
  document.body.classList.remove("is-resizing");
  document.body.style.cursor = "";
  draw();
}

function bindSplitters() {
  metrics.mainSplitter?.addEventListener("pointerdown", (event) => beginSplitterDrag("main", event));
  metrics.sideSplitter?.addEventListener("pointerdown", (event) => beginSplitterDrag("side", event));
  metrics.resultSplitter?.addEventListener("pointerdown", (event) => beginSplitterDrag("result", event));
  window.addEventListener("pointermove", handleSplitterDrag);
  window.addEventListener("pointerup", endSplitterDrag);
}

function setTerrainZoomPercent(percent) {
  const applied = clampZoomPercent(percent);
  terrain3d.zoom = applied / 100;
  terrainState.zoomState.view1ZoomPercent = applied;
  draw();
  const lod = terrainLodForZoom(applied);
  metrics.status.textContent = `1번 3D 지형창 확대율 ${applied}% · ${lod.name} 표시`;
  return applied;
}

function setPlanZoomPercent(percent) {
  const applied = clampZoomPercent(percent);
  planView.scale = applied / 100;
  terrainState.zoomState.view2ZoomPercent = applied;
  constrainPlanView();
  drawPlan();
  metrics.status.textContent = `2번 평면도 확대율 ${applied}%`;
  return applied;
}

function setSectionZoomPercent(percent) {
  const applied = clampZoomPercent(percent);
  sectionView.scale = applied / 100;
  terrainState.zoomState.view3ZoomPercent = applied;
  constrainSectionView();
  drawSection();
  metrics.status.textContent = `3번 단면도 확대율 ${applied}%`;
  return applied;
}

function setAllZoomPercent(percent) {
  const applied = setTerrainZoomPercent(percent);
  setPlanZoomPercent(applied);
  setSectionZoomPercent(applied);
  metrics.status.textContent = `1번·2번·3번 창 확대율 ${applied}%`;
  return applied;
}

function applyZoomForView(view, percent) {
  if (!terrainPreview) {
    metrics.status.textContent = "3D 지형을 먼저 불러와 주세요.";
    return 100;
  }
  if (view === "terrain") return setTerrainZoomPercent(percent);
  if (view === "plan") return setPlanZoomPercent(percent);
  return setSectionZoomPercent(percent);
}

function fitZoomForView(view) {
  if (!terrainPreview) {
    metrics.status.textContent = "3D 지형을 먼저 불러와 주세요.";
    return;
  }
  if (view === "terrain") {
    terrain3d = defaultTerrain3d();
    terrainState.zoomState.view1ZoomPercent = 100;
    draw();
  } else if (view === "plan") {
    planView = defaultPlanView();
    terrainState.zoomState.view2ZoomPercent = 100;
    drawPlan();
  } else {
    sectionView = { scale: 1, offset: 0 };
    terrainState.zoomState.view3ZoomPercent = 100;
    drawSection();
  }
  metrics.status.textContent = `${view === "terrain" ? "1번 3D 지형창" : view === "plan" ? "2번 평면도" : "3번 단면도"} 화면 맞춤 완료`;
}

function showTerrainView() {
  setWorkspaceLayout("terrain");
}

function showPlanView() {
  setWorkspaceLayout("plan");
}

function showSectionView() {
  setWorkspaceLayout("section");
}

function toggleStopPoints() {
  displayOptions.stopPoints = !displayOptions.stopPoints;
  draw();
  metrics.status.textContent = `최종 정지점 ${displayOptions.stopPoints ? "표시" : "숨김"}`;
}

function toggleStopHull() {
  displayOptions.stopHull = !displayOptions.stopHull;
  draw();
  metrics.status.textContent = `정지점 외곽선 ${displayOptions.stopHull ? "표시" : "숨김"}`;
}

function toggleNorthIndicator() {
  displayOptions.north = !displayOptions.north;
  draw();
  metrics.status.textContent = `방위표 ${displayOptions.north ? "표시" : "숨김"}`;
}

function toggleScaleBar() {
  displayOptions.scaleBar = !displayOptions.scaleBar;
  draw();
  metrics.status.textContent = `스케일바 ${displayOptions.scaleBar ? "표시" : "숨김"}`;
}

function clearMeasurements() {
  measurePoints = [];
  areaMeasureDraft = [];
  measureLine = null;
  measureArea = null;
  analysisData.measurementResults = [];
  analysisData.summaries.measurementResults = [];
  metrics.measureText.textContent = "측정값을 초기화했습니다.";
  draw();
  metrics.status.textContent = "측정 초기화 완료";
}

function refreshResults() {
  runSyntheticAnalysis({ silent: true });
  renderResultView(currentResultView);
  metrics.status.textContent = "분석결과를 새로고침했습니다";
}

function clearResults() {
  allRows = [];
  filteredRows = [];
  analysisData = emptyAnalysisData();
  lastAnalysisResults = null;
  currentAnalysisTitle = "";
  fillSourceFilter();
  updateMetrics();
  renderResultView("overall");
  draw();
  metrics.status.textContent = "분석결과를 초기화했습니다";
}

function selectedPanelValue(selector) {
  return document.querySelector(selector)?.value || "";
}

function deleteSelectedSourceFromPanel() {
  const id = selectedPanelValue("#panelEditSource");
  const target = sourceLocations.find((source) => source.id === id);
  if (!target) {
    metrics.status.textContent = "삭제할 낙석지점을 선택하세요";
    return;
  }
  deleteSourceByName(target.name);
  setMenuPanelForMenu("선택수정");
}

function applySourceEditFromPanel() {
  const id = selectedPanelValue("#panelEditSource");
  const target = sourceLocations.find((source) => source.id === id);
  if (!target) {
    metrics.status.textContent = "수정할 낙석지점을 선택하세요";
    return;
  }
  const nextName = selectedPanelValue("#panelEditName").trim();
  if (nextName) target.name = uniqueSourceName(nextName);
  updateSourceList();
  runSyntheticAnalysis({ silent: true });
  setMenuPanelForMenu("선택수정");
  markProjectDirty();
  metrics.status.textContent = `${target.name} 낙석지점을 수정했습니다`;
}

function deleteSelectedRange() {
  const id = selectedPanelValue("#panelEditRange") || sourceLocations.find((source) => source.name === controls.source.value && source.type === "range")?.id;
  const target = sourceLocations.find((source) => source.id === id && source.type === "range");
  if (!target) {
    metrics.status.textContent = "삭제할 낙석범위를 선택하세요";
    return;
  }
  deleteSourceByName(target.name);
  setMenuPanelForMenu("선택수정");
}

function editSelectedRange() {
  setMenuPanelForMenu("선택수정");
  metrics.status.textContent = "수정할 낙석범위를 선택한 뒤 이름을 적용하세요";
}

function applyRangeEditFromPanel() {
  const id = selectedPanelValue("#panelEditRange");
  const target = sourceLocations.find((source) => source.id === id && source.type === "range");
  if (!target) {
    metrics.status.textContent = "수정할 낙석범위를 선택하세요";
    return;
  }
  const nextName = selectedPanelValue("#panelEditName").trim();
  if (nextName) target.name = uniqueSourceName(nextName);
  target.pointCount = Math.max(1, Math.round(Number(controls.rangePointCount.value || target.pointCount || 20)));
  target.spacing = Math.max(0.5, Number(controls.rangeSpacing.value || target.spacing || 5));
  updateSourceList();
  runSyntheticAnalysis({ silent: true });
  setMenuPanelForMenu("선택수정");
  markProjectDirty();
  metrics.status.textContent = `${target.name} 낙석범위를 수정했습니다`;
}

function deleteSelectedSurfaceArea() {
  const index = Number(selectedPanelValue("#panelEditSurface"));
  if (!Number.isInteger(index) || !surfaceAreas[index]) {
    metrics.status.textContent = "삭제할 지면종류 범위를 선택하세요";
    return;
  }
  const name = surfaceAreas[index].name;
  surfaceAreas.splice(index, 1);
  updateSurfaceList();
  runSyntheticAnalysis({ silent: true });
  setMenuPanelForMenu("선택수정");
  markProjectDirty();
  metrics.status.textContent = `${name} 지면종류 범위를 삭제했습니다`;
}

function editSelectedSurfaceArea() {
  setMenuPanelForMenu("선택수정");
  metrics.status.textContent = "수정할 지면종류 범위를 선택한 뒤 지면종류 메뉴에서 색상과 종류를 다시 적용하세요";
}

function applySurfaceEditFromPanel() {
  const index = Number(selectedPanelValue("#panelEditSurface"));
  if (!Number.isInteger(index) || !surfaceAreas[index]) {
    metrics.status.textContent = "수정할 지면종류 범위를 선택하세요";
    return;
  }
  const nextName = selectedPanelValue("#panelEditName").trim();
  if (nextName) surfaceAreas[index].name = nextName;
  surfaceAreas[index].surface = controls.surfacePreset.value;
  applyPendingSurfaceColor();
  updateSurfaceList();
  runSyntheticAnalysis({ silent: true });
  setMenuPanelForMenu("선택수정");
  markProjectDirty();
  metrics.status.textContent = "지면종류 범위를 수정했습니다";
}

function currentMeasurementText() {
  return metrics.measureText.textContent || metrics.selection.textContent || "";
}

function copyMeasurement() {
  const text = currentMeasurementText();
  if (!text) {
    metrics.status.textContent = "복사할 측정값이 없습니다";
    return;
  }
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => (metrics.status.textContent = "측정값을 복사했습니다"),
      () => (metrics.status.textContent = "측정값 복사를 지원하지 않는 환경입니다"),
    );
  } else {
    metrics.status.textContent = "측정값 복사를 지원하지 않는 환경입니다";
  }
}

function saveMeasurement() {
  const text = currentMeasurementText();
  if (!text) {
    metrics.status.textContent = "저장할 측정값이 없습니다";
    return;
  }
  downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), `낙석_측정값_${excelDateStamp()}.txt`);
  metrics.status.textContent = "측정값을 저장했습니다";
}

function canvasForOutput(target) {
  if (target === "results") return resultCanvasForOutput();
  if (target === "plan") return planCanvas;
  if (target === "section") return sectionCanvas;
  return canvas;
}

function resultCanvasForOutput() {
  renderResultView(currentResultView);
  const output = document.createElement("canvas");
  output.width = 1400;
  output.height = 900;
  const out = output.getContext("2d");
  out.fillStyle = "#ffffff";
  out.fillRect(0, 0, output.width, output.height);
  out.fillStyle = "#111827";
  out.font = "bold 34px Malgun Gothic, Segoe UI";
  out.fillText(metrics.resultTitle.textContent || "분석결과", 48, 64);
  out.font = "20px Malgun Gothic, Segoe UI";
  const lines = [
    `발생 낙석 수: ${metrics.count.textContent}`,
    `평균 정지거리: ${metrics.mean.textContent}`,
    `최대 정지거리: ${metrics.max.textContent}`,
    `정지점 분포면적: ${metrics.area.textContent}`,
    `선택 결과: ${metrics.selection.textContent}`,
  ];
  lines.forEach((line, index) => out.fillText(line, 48, 120 + index * 34));
  const text = (metrics.resultTable.innerText || "").split("\n").slice(0, 24);
  out.font = "16px Malgun Gothic, Segoe UI";
  text.forEach((line, index) => out.fillText(line.slice(0, 120), 48, 330 + index * 24));
  return output;
}

function canvasToTiffBlob(sourceCanvas, dpi = 600) {
  const width = sourceCanvas.width;
  const height = sourceCanvas.height;
  const tmp = document.createElement("canvas");
  tmp.width = width;
  tmp.height = height;
  const tmpCtx = tmp.getContext("2d");
  tmpCtx.drawImage(sourceCanvas, 0, 0);
  const image = tmpCtx.getImageData(0, 0, width, height).data;
  const software = "Rockfall Trajectory 3D Analysis V1\0";
  const entryCount = 14;
  const ifdOffset = 8;
  const ifdSize = 2 + entryCount * 12 + 4;
  let auxOffset = ifdOffset + ifdSize;
  const align = (value) => (value + 1) & ~1;
  const bitsOffset = auxOffset;
  auxOffset = align(bitsOffset + 6);
  const xResOffset = auxOffset;
  auxOffset += 8;
  const yResOffset = auxOffset;
  auxOffset += 8;
  const softwareOffset = auxOffset;
  auxOffset = align(softwareOffset + software.length);
  const pixelOffset = auxOffset;
  const pixelBytes = width * height * 3;
  const buffer = new ArrayBuffer(pixelOffset + pixelBytes);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  bytes[0] = 0x49;
  bytes[1] = 0x49;
  view.setUint16(2, 42, true);
  view.setUint32(4, ifdOffset, true);
  view.setUint16(ifdOffset, entryCount, true);
  let entryOffset = ifdOffset + 2;
  const writeEntry = (tag, type, count, value, inlineType = "long") => {
    view.setUint16(entryOffset, tag, true);
    view.setUint16(entryOffset + 2, type, true);
    view.setUint32(entryOffset + 4, count, true);
    if (inlineType === "short") {
      view.setUint16(entryOffset + 8, value, true);
      view.setUint16(entryOffset + 10, 0, true);
    } else {
      view.setUint32(entryOffset + 8, value, true);
    }
    entryOffset += 12;
  };
  writeEntry(256, 4, 1, width);
  writeEntry(257, 4, 1, height);
  writeEntry(258, 3, 3, bitsOffset);
  writeEntry(259, 3, 1, 1, "short");
  writeEntry(262, 3, 1, 2, "short");
  writeEntry(273, 4, 1, pixelOffset);
  writeEntry(277, 3, 1, 3, "short");
  writeEntry(278, 4, 1, height);
  writeEntry(279, 4, 1, pixelBytes);
  writeEntry(282, 5, 1, xResOffset);
  writeEntry(283, 5, 1, yResOffset);
  writeEntry(284, 3, 1, 1, "short");
  writeEntry(296, 3, 1, 2, "short");
  writeEntry(305, 2, software.length, softwareOffset);
  view.setUint32(entryOffset, 0, true);
  view.setUint16(bitsOffset, 8, true);
  view.setUint16(bitsOffset + 2, 8, true);
  view.setUint16(bitsOffset + 4, 8, true);
  view.setUint32(xResOffset, dpi, true);
  view.setUint32(xResOffset + 4, 1, true);
  view.setUint32(yResOffset, dpi, true);
  view.setUint32(yResOffset + 4, 1, true);
  for (let index = 0; index < software.length; index += 1) bytes[softwareOffset + index] = software.charCodeAt(index);
  let pixelIndex = pixelOffset;
  for (let index = 0; index < image.length; index += 4) {
    bytes[pixelIndex++] = image[index];
    bytes[pixelIndex++] = image[index + 1];
    bytes[pixelIndex++] = image[index + 2];
  }
  return new Blob([buffer], { type: "image/tiff" });
}

function currentSelectionBounds() {
  const selectedSource = getSourceForSection();
  if (selectedSource?.vertices?.length) {
    const xs = selectedSource.vertices.map((point) => point.x);
    const ys = selectedSource.vertices.map((point) => point.y);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  }
  if (selectedSource) {
    const pad = Math.max((world.maxX - world.minX) * 0.08, (world.maxY - world.minY) * 0.08);
    return { minX: selectedSource.x - pad, maxX: selectedSource.x + pad, minY: selectedSource.y - pad, maxY: selectedSource.y + pad };
  }
  return null;
}

function prepareOutputExtent(target, extent) {
  const saved = {
    terrain3d: { ...terrain3d },
    planView: { ...planView },
    sectionView: { ...sectionView },
  };
  if (extent === "full") {
    terrain3d = defaultTerrain3d();
    planView = defaultPlanView();
    sectionView = { scale: 1, offset: 0 };
  } else if (extent === "selection") {
    const bounds = currentSelectionBounds();
    if (!bounds) {
      metrics.status.textContent = "선택 영역 출력은 낙석지점 또는 낙석범위를 먼저 선택해 주세요.";
      return null;
    }
    const spanX = Math.max(bounds.maxX - bounds.minX, 1);
    const spanY = Math.max(bounds.maxY - bounds.minY, 1);
    const zoom = clamp(Math.min((world.maxX - world.minX) / spanX, (world.maxY - world.minY) / spanY) * 0.72, 1, ZOOM_MAX_PERCENT / 100);
    planView = { scale: zoom, centerX: (bounds.minX + bounds.maxX) / 2, centerY: (bounds.minY + bounds.maxY) / 2 };
    terrain3d.zoom = zoom;
    if (target === "section") sectionView = { scale: Math.min(zoom, ZOOM_MAX_PERCENT / 100), offset: 0 };
  }
  return saved;
}

function restoreOutputExtent(saved) {
  if (!saved) return;
  terrain3d = saved.terrain3d;
  planView = saved.planView;
  sectionView = saved.sectionView;
  draw();
  drawPlan();
  drawSection();
}

function exportHighResImage() {
  const target = selectedPanelValue("#panelOutputTarget") || "terrain";
  const extent = selectedPanelValue("#panelOutputExtent") || "current";
  const format = selectedPanelValue("#panelImageFormat") || "png";
  const dpi = Number(selectedPanelValue("#panelDpi") || 600);
  const saved = prepareOutputExtent(target, extent);
  if (extent === "selection" && !saved) return;
  if (target === "plan") drawPlan();
  else if (target === "section") drawSection();
  else draw();
  const sourceCanvas = canvasForOutput(target);
  const scale = clamp(dpi / 300, 1, 4);
  const output = document.createElement("canvas");
  output.width = Math.round(sourceCanvas.width * scale);
  output.height = Math.round(sourceCanvas.height * scale);
  const outCtx = output.getContext("2d");
  outCtx.imageSmoothingEnabled = true;
  outCtx.drawImage(sourceCanvas, 0, 0, output.width, output.height);
  restoreOutputExtent(saved);
  if (format === "tiff") {
    downloadBlob(canvasToTiffBlob(output, dpi), `낙석도면_${target}_${dpi}dpi.tiff`);
    metrics.status.textContent = `${extent === "full" ? "전체 지형" : extent === "selection" ? "선택 영역" : "현재 확대 화면"} TIFF 이미지로 출력했습니다`;
    return;
  }
  const mime = format === "jpg" ? "image/jpeg" : "image/png";
  output.toBlob((blob) => {
    if (!blob) return;
    downloadBlob(blob, `낙석도면_${target}_${dpi}dpi.${format}`);
    metrics.status.textContent = `${extent === "full" ? "전체 지형" : extent === "selection" ? "선택 영역" : "현재 확대 화면"} 이미지로 출력했습니다`;
  }, mime, 0.94);
}

function buildDxf() {
  const lines = ["0", "SECTION", "2", "ENTITIES"];
  filteredRows.slice(0, 2000).forEach((row) => {
    const start = localToOriginalCoordinate({ x: row.start_x, y: row.start_y, z: row.start_z });
    const end = localToOriginalCoordinate({ x: row.final_x, y: row.final_y, z: row.final_z });
    lines.push("0", "LINE", "8", "ROCKFALL_PATH", "10", String(start.x), "20", String(start.y), "30", String(start.z || 0), "11", String(end.x), "21", String(end.y), "31", String(end.z || 0));
  });
  convexHull(filteredRows.map((row) => [row.final_x, row.final_y])).forEach((point, index, hull) => {
    const next = hull[(index + 1) % hull.length];
    if (!next) return;
    const start = localToOriginalCoordinate({ x: point[0], y: point[1] });
    const end = localToOriginalCoordinate({ x: next[0], y: next[1] });
    lines.push("0", "LINE", "8", "STOP_HULL", "10", String(start.x), "20", String(start.y), "30", "0", "11", String(end.x), "21", String(end.y), "31", "0");
  });
  sourceLocations.forEach((source) => {
    const point = localToOriginalCoordinate({ x: source.x, y: source.y, z: elevationAt(source.x, source.y) });
    lines.push("0", "POINT", "8", "SOURCE", "10", String(point.x), "20", String(point.y), "30", String(point.z || 0));
  });
  lines.push("0", "ENDSEC", "0", "EOF");
  return lines.join("\n");
}

function buildGeoJson() {
  const features = [];
  filteredRows.slice(0, 5000).forEach((row) => {
    const start = localToOriginalCoordinate({ x: row.start_x, y: row.start_y, z: row.start_z });
    const end = localToOriginalCoordinate({ x: row.final_x, y: row.final_y, z: row.final_z });
    features.push({
      type: "Feature",
      properties: {
        type: "trajectory",
        rock_id: row.rock_id,
        source_id: row.source_id,
        range_id: row.range_id,
        rock_size: labels.size[row.rock_size_class] || row.rock_size_class,
        rock_shape: labels.shape[row.rock_shape] || row.rock_shape,
        distance_3d_m: row.total_distance_m,
        planar_distance_m: row.planar_distance_m,
        section_projection_m: row.section_projection_m,
        color: labels.sizeColor[row.rock_size_class],
        symbol: labels.shapeSymbol[row.rock_shape],
      },
      geometry: { type: "LineString", coordinates: [[start.x, start.y, start.z], [end.x, end.y, end.z]] },
    });
    features.push({
      type: "Feature",
      properties: { type: "stop_point", rock_id: row.rock_id, source_id: row.source_id, rock_size: labels.size[row.rock_size_class] || row.rock_size_class, rock_shape: labels.shape[row.rock_shape] || row.rock_shape },
      geometry: { type: "Point", coordinates: [end.x, end.y, end.z] },
    });
  });
  analysisData.summaries.planAreas.forEach((area) => {
    if (!area.hull?.length) return;
    const ring = area.hull.map((point) => {
      const original = localToOriginalCoordinate({ x: point[0], y: point[1] });
      return [original.x, original.y];
    });
    if (ring.length >= 3) ring.push(ring[0]);
    features.push({
      type: "Feature",
      properties: { type: "stop_boundary", source_id: area.sourceId, range_id: area.rangeId, area_m2: area.area, perimeter_m: area.perimeter, method: area.method },
      geometry: ring.length >= 4 ? { type: "Polygon", coordinates: [ring] } : { type: "LineString", coordinates: ring },
    });
  });
  surfaceAreas.forEach((area) => {
    const ring = (area.vertices || []).map((point) => {
      const original = localToOriginalCoordinate(point);
      return [original.x, original.y];
    });
    if (ring.length >= 3) ring.push(ring[0]);
    if (ring.length < 2) return;
    features.push({
      type: "Feature",
      properties: { type: "ground_region", id: area.id, ground_type: labels.surface[area.surface] || area.surface, area_m2: area.area, color: area.color },
      geometry: ring.length >= 4 ? { type: "Polygon", coordinates: [ring] } : { type: "LineString", coordinates: ring },
    });
  });
  return JSON.stringify({ type: "FeatureCollection", name: currentProjectName, coordinateSystem: terrainState.coordinateInfo?.coordinateSystem || "unknown", features }, null, 2);
}
function exportVectorFile() {
  const format = selectedPanelValue("#panelVectorFormat") || "geojson";
  if (format === "geojson") {
    downloadBlob(new Blob([buildGeoJson()], { type: "application/geo+json;charset=utf-8" }), `낙석궤적_${excelDateStamp()}.geojson`);
    metrics.status.textContent = "GeoJSON 파일이 저장되었습니다.";
    return;
  }
  if (format === "svg") {
    exportSvg();
    return;
  }
  if (format === "dxf") {
    downloadBlob(new Blob([buildDxf()], { type: "application/dxf;charset=utf-8" }), `낙석궤적_${excelDateStamp()}.dxf`);
    metrics.status.textContent = "DXF 벡터파일을 출력했습니다";
    return;
  }
  metrics.status.textContent = "선택한 벡터 형식은 현재 지원하지 않습니다. GeoJSON, DXF, SVG 중 하나를 선택해 주세요.";
}

function exportIndividualDrawing() {
  if (!filteredRows.length) {
    metrics.status.textContent = "도면화할 개별 낙석 결과가 없습니다";
    return;
  }
  exportHighResImage();
}

const helpSections = [
  ["소프트웨어 개요", "낙석궤적 3D 분석 소프트웨어 Version 1은 3D 지형자료에서 낙석지점, 낙석범위, 지면종류, 암석 조건을 지정하고 낙석궤적과 정지분포를 확인하는 도구입니다."],
  ["파일 메뉴", "3D 지형자료 불러오기, 프로젝트 열기, 프로젝트 저장, 다른 이름으로 저장, 종료를 실행합니다. 출력 기능은 분석결과 메뉴에서 실행합니다."],
  ["지면종류 메뉴", "암반, 토사, 나무, 초지 중 하나를 선택하고 3D 지형 위에 폴리곤 또는 자유선 방식으로 범위를 지정합니다."],
  ["낙석지점 메뉴", "점 낙석지점, 면 형태 낙석범위, 좌표지점을 지정합니다. 지점과 범위가 만들어지면 자동 단면선과 단면도 버튼이 생성됩니다."],
  ["암석 메뉴", "판석형, 타원형, 육면체형, 불규칙형과 가로, 세로, 높이, 중량을 설정합니다."],
  ["분석결과 메뉴", "전체, 낙석지점별, 낙석범위별, 개별 낙석, 평면도 면적, 단면도 거리, 지면종류별, 암석형태별 결과를 확인하고 출력합니다."],
  ["도구 메뉴", "낙석거리, 낙석범위 면적, 사용자 지정 거리와 면적을 측정합니다."],
  ["보기 메뉴", "3D 지형, 평면도, 단면도, 낙석궤적, 최종 정지점, 정지점 외곽선, 단면선을 표시하고 25%부터 2400%까지 확대합니다."],
  ["창 메뉴", "기본 창 구성, 개별 창 보기, 4번 분석결과 전체 화면, 조합 창 보기를 전환합니다."],
  ["저작권", "Copyright 2026. 윤호필(YUN HO PIL). All rights reserved. Copyright 2026. YUN HO PIL. All rights reserved."],
];

function openHelpPdf() {
  window.open(encodeURI("../docs/낙석궤적3D분석_사용방법_V1.pdf"), "_blank");
  metrics.status.textContent = "사용방법 PDF를 열었습니다";
}

function searchHelpPdf() {
  const html = `
    <label>검색어
      <input type="text" id="panelHelpSearch" placeholder="예: 낙석범위, 단면도, 엑셀 출력" />
    </label>
    <button type="button" class="wide-button" data-action="runHelpSearch">검색</button>
    <div id="panelHelpResults" class="scroll-list"></div>
  `;
  setMenuPanel("도움말 PDF 검색", html);
}

function runHelpSearch() {
  const query = String(selectedPanelValue("#panelHelpSearch")).trim();
  const results = document.querySelector("#panelHelpResults");
  if (!results) return;
  const matches = helpSections.filter(([title, body]) => `${title} ${body}`.includes(query));
  results.innerHTML = matches.length
    ? matches.map(([title, body]) => `<button type="button" class="wide-button" data-action="openHelpPdf"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(body.slice(0, 70))}</span></button>`).join("")
    : "<p>검색 결과가 없습니다.</p>";
  bindMenuPanelInputs();
  results.querySelectorAll("[data-action]").forEach((button) => button.addEventListener("click", () => runCommand(button.dataset.action)));
}

function showHelpByMenu() {
  setMenuPanel(
    "메뉴별 사용방법",
    `<div class="scroll-list">${helpSections
      .filter(([title]) => title !== "저작권" && title !== "소프트웨어 개요")
      .map(([title, body]) => `<div class="panel-note"><strong>${escapeHtml(title)}</strong><br />${escapeHtml(body)}</div>`)
      .join("")}</div>`,
  );
}

function showVersionInfo() {
  setMenuPanel(
    "버전 정보",
    `<div class="panel-note">
      소프트웨어명: 낙석궤적 3D 분석 소프트웨어<br />
      버전: Version 1<br />
      저작권자: 윤호필(YUN HO PIL)<br />
      제작연도: 2026
    </div>`,
  );
}

function showCopyrightInfo() {
  setMenuPanel(
    "저작권 정보",
    `<div class="panel-note">
      Copyright 2026. 윤호필(YUN HO PIL). All rights reserved.<br />
      Copyright 2026. YUN HO PIL. All rights reserved.
    </div>`,
  );
}

function runCommand(action) {
  const actions = {
    loadTerrainUnified,
    openProject,
    saveProject: () => saveProject(),
    saveProjectAs: () => saveProjectAs(),
    exportResults,
    exitApp,
    newProject: resetProject,
    exportPng,
    exportSvg,
    exportExcel,
    exportHighResImage,
    exportVectorFile,
    exportIndividualDrawing,
    printPdf: () => window.print(),
    clearSources: clearAllSources,
    finishRange: finishRangeSelection,
    fitView,
    selectSurfaceType: () => setMenuPanelForMenu("지면종류"),
    surfaceAreaTool: startSurfaceDrawing,
    startSurfaceDrawing,
    surfaceColorSettings: () => setMenuPanelForMenu("지면종류"),
    toggleSurfaceOverlay: () => toggleCheckbox(controls.surfaceOverlay, "지면종류 표시"),
    clearSurfaceAreas,
    toggleContours: toggleTerrainContours,
    toggleSlope: () => toggleCheckbox(controls.slope, "경사도 색상"),
    toggleValley: () => toggleCheckbox(controls.valley, "곡부 중심선"),
    togglePaths: () => toggleCheckbox(controls.paths, "낙석 궤적"),
    toggleStopPoints,
    toggleStopHull,
    toggleNorthIndicator,
    toggleScaleBar,
    selectPoint: () => setActiveTool("point"),
    selectRange: () => setActiveTool("range"),
    addCoordinate: () => addPointSource(controls.sourceName.value, controls.coordX.value, controls.coordY.value),
    addCoordinateFromPanel,
    toggleSectionLine: () => toggleCheckbox(controls.sectionLine, "단면선"),
    deleteSelectedSource,
    deleteSelectedSourceFromPanel,
    editSelectedSource,
    deleteSelectedRange,
    editSelectedRange,
    applySourceEditFromPanel,
    applyRangeEditFromPanel,
    deleteSelectedSurfaceArea,
    editSelectedSurfaceArea,
    applySurfaceEditFromPanel,
    cancelSelection,
    focusRockShape: () => focusPanel("#rockShapeInput", "암석 형태를 선택하세요"),
    focusRockSize: () => focusPanel("#rockShapeSection", "가로, 세로, 높이, 중량을 입력하세요"),
    applyRockSettingsFromPanel,
    applyAnalysisCombinations,
    runAnalysis: () => runAnalysisWithProgress(),
    showSavedAnalysisResults,
    refreshResults,
    clearResults,
    showOverallResult: () => selectPendingResultView("overall"),
    showPointResults: () => selectPendingResultView("point"),
    showRangeResults: () => selectPendingResultView("range"),
    showIndividualResults: () => selectPendingResultView("individual"),
    showPlanAreaResults: () => selectPendingResultView("planArea"),
    showSectionDistanceResults: () => selectPendingResultView("sectionDistance"),
    showSurfaceResults: () => selectPendingResultView("surface"),
    showShapeResults: () => selectPendingResultView("shape"),
    showSizeResults: () => selectPendingResultView("size"),
    showSizeShapeResults: () => selectPendingResultView("sizeShape"),
    showTrajectoryResult: () => selectPendingResultView("trajectory"),
    showRangeResult: () => {
      selectPendingResultView({ ...resultViewDefaults.planArea, resultKind: "낙석범위", label: "낙석범위 보기" });
    },
    showDistanceResult: () => {
      if (!allRows.length) runSyntheticAnalysis({ silent: true });
      displayResultView("sectionDistance", "낙석거리 측정", { paths: true, stopPoints: true, stopHull: false, sectionLine: true });
      updateProgress(100, "낙석거리 측정 결과 표시:");
    },
    showElevationResult: () => selectPendingResultView("elevation"),
    showRangeArea: () => {
      displayResultView("planArea", "낙석범위 면적", { paths: true, stopPoints: true, stopHull: true, sectionLine: true });
      showResultPanel("낙석범위 면적 측정", `분석 정지범위 면적은 ${metrics.area.textContent}입니다.`);
    },
    measureDistance: () => setActiveTool("measure"),
    measureAreaTool: () => setActiveTool("area"),
    copyMeasurement,
    saveMeasurement,
    clearMeasurements,
    playAnimation: toggleAnimation,
    focusTerrain: () => focusPanel(".terrain-pane", "3D 지형창"),
    focusResults: () => focusPanel(".result-pane", "결과 표시창"),
    focusSettings: () => focusPanel(".side-panel", "설정 패널"),
    showTerrainView,
    showPlanView,
    showSectionView,
    layoutDefault: () => setWorkspaceLayout("default"),
    layoutTerrainOnly: () => setWorkspaceLayout("terrain"),
    layoutPlanOnly: () => setWorkspaceLayout("plan"),
    layoutSectionOnly: () => setWorkspaceLayout("section"),
    layoutResultsFull: () => setWorkspaceLayout("results"),
    layoutTerrainPlan: () => setWorkspaceLayout("terrain-plan"),
    layoutTerrainSection: () => setWorkspaceLayout("terrain-section"),
    layoutPlanSection: () => setWorkspaceLayout("plan-section"),
    layoutAll: () => setWorkspaceLayout("all"),
    layoutReset: resetWindowSizes,
    zoomTerrain100: () => setTerrainZoomPercent(100),
    zoomTerrain200: () => setTerrainZoomPercent(200),
    zoomTerrain400: () => setTerrainZoomPercent(400),
    zoomTerrain800: () => setTerrainZoomPercent(800),
    zoomTerrain1200: () => setTerrainZoomPercent(1200),
    zoomPlan100: () => setPlanZoomPercent(100),
    zoomPlan200: () => setPlanZoomPercent(200),
    zoomPlan400: () => setPlanZoomPercent(400),
    zoomPlan800: () => setPlanZoomPercent(800),
    zoomPlan1200: () => setPlanZoomPercent(1200),
    zoomSection100: () => setSectionZoomPercent(100),
    zoomSection200: () => setSectionZoomPercent(200),
    zoomSection400: () => setSectionZoomPercent(400),
    zoomSection800: () => setSectionZoomPercent(800),
    zoomSection1200: () => setSectionZoomPercent(1200),
    zoomAll100: () => setAllZoomPercent(100),
    zoomAll200: () => setAllZoomPercent(200),
    zoomAll400: () => setAllZoomPercent(400),
    zoomAll800: () => setAllZoomPercent(800),
    zoomAll1200: () => setAllZoomPercent(1200),
    openHelpPdf,
    searchHelpPdf,
    runHelpSearch,
    showHelpByMenu,
    showVersionInfo,
    showCopyrightInfo,
    help: () => {
      openHelpPdf();
    },
  };
  const command = actions[action];
  if (!command) {
    metrics.status.textContent = "선택한 버튼에 연결된 기능을 찾지 못했습니다. 최신 화면으로 새로고침 후 다시 시도해 주세요.";
    updateProgress(0, "오류: 버튼 기능 미연결");
    return;
  }
  command();
  closeMenus();
  syncCommandButtonState();
}

function bindCommandButtons() {
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      runCommand(button.dataset.action);
    });
  });
}

function syncCommandButtonState() {
  const terrainLoaded = Boolean(terrainPreview);
  const terrainActions = new Set([
    "toggleContours",
    "toggleSlope",
    "toggleValley",
    "togglePaths",
    "toggleSurfaceOverlay",
    "toggleSectionLine",
    "toggleStopPoints",
    "toggleStopHull",
    "toggleNorthIndicator",
    "toggleScaleBar",
    "surfaceAreaTool",
    "startSurfaceDrawing",
    "clearSurfaceAreas",
    "selectPoint",
    "selectRange",
    "addCoordinate",
    "addCoordinateFromPanel",
    "measureDistance",
    "measureAreaTool",
    "copyMeasurement",
    "saveMeasurement",
    "clearMeasurements",
    "runAnalysis",
    "applyAnalysisCombinations",
    "showSizeResults",
    "showSizeShapeResults",
    "finishRange",
    "deleteSelectedSource",
    "deleteSelectedSourceFromPanel",
    "editSelectedSource",
    "deleteSelectedRange",
    "editSelectedRange",
    "deleteSelectedSurfaceArea",
    "editSelectedSurfaceArea",
    "applySourceEditFromPanel",
    "applyRangeEditFromPanel",
    "applySurfaceEditFromPanel",
    "showTrajectoryResult",
    "showRangeResult",
    "showDistanceResult",
    "showElevationResult",
    "showRangeArea",
    "showOverallResult",
    "showPointResults",
    "showRangeResults",
    "showIndividualResults",
    "showPlanAreaResults",
    "showSectionDistanceResults",
    "showSurfaceResults",
    "showShapeResults",
    "exportHighResImage",
    "exportVectorFile",
    "exportIndividualDrawing",
    "zoomTerrain100",
    "zoomTerrain200",
    "zoomTerrain400",
    "zoomTerrain800",
    "zoomTerrain1200",
    "zoomPlan100",
    "zoomPlan200",
    "zoomPlan400",
    "zoomPlan800",
    "zoomPlan1200",
    "zoomSection100",
    "zoomSection200",
    "zoomSection400",
    "zoomSection800",
    "zoomSection1200",
  ]);
  document.querySelectorAll("[data-action]").forEach((button) => {
    if (!terrainActions.has(button.dataset.action)) return;
    button.disabled = analysisRunning || !terrainLoaded;
  });
  controls.coordAdd.disabled = !terrainLoaded;
  controls.finishRange.disabled = !terrainLoaded;
  controls.runAnalysis.disabled = analysisRunning || !terrainLoaded;
  document.querySelectorAll('[data-action="toggleContours"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.contours.checked));
  document.querySelectorAll('[data-action="toggleSlope"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.slope.checked));
  document.querySelectorAll('[data-action="toggleValley"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.valley.checked));
  document.querySelectorAll('[data-action="togglePaths"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.paths.checked));
  document.querySelectorAll('[data-action="toggleSurfaceOverlay"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.surfaceOverlay.checked));
  document.querySelectorAll('[data-action="toggleSectionLine"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && controls.sectionLine.checked));
  document.querySelectorAll('[data-action="toggleStopPoints"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && displayOptions.stopPoints));
  document.querySelectorAll('[data-action="toggleStopHull"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && displayOptions.stopHull));
  document.querySelectorAll('[data-action="toggleNorthIndicator"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && displayOptions.north));
  document.querySelectorAll('[data-action="toggleScaleBar"]').forEach((button) => button.classList.toggle("is-on", terrainLoaded && displayOptions.scaleBar));
  const actionToTool = { selectPoint: "point", selectRange: "range", measureDistance: "measure", surfaceAreaTool: "surface", startSurfaceDrawing: "surface" };
  [controls.toolPoint, controls.toolRange, controls.toolMeasure].forEach((button) => {
    button.classList.toggle("is-active", terrainLoaded && activeTool === actionToTool[button.dataset.action]);
  });
}

function bindEvents() {
  bindMenuBar();
  bindSplitters();
  bindCommandButtons();
  controls.source.addEventListener("change", () => {
    const target = sourceLocations.find((source) => source.name === controls.source.value);
    selectedSectionSourceId = target?.id || "all";
    renderSectionTabs();
    applyFilters();
  });
  [controls.size, controls.shape].forEach((control) => control.addEventListener("change", applyFilters));
  document.querySelectorAll(".rock-size-check, .rock-shape-check").forEach((box) => {
    box.addEventListener("change", () => {
      syncRockSelectionsFromUi();
      buildAnalysisCombinations();
      metrics.status.textContent = `암석 조건 선택 변경 · ${analysisCombinations.length}개 분석조합`;
      markProjectDirty();
    });
  });
  [controls.contours, controls.slope, controls.valley, controls.paths, controls.surfaceOverlay, controls.sectionLine].forEach((control) =>
    control.addEventListener("change", () => {
      terrainColorCache = null;
      draw();
      syncCommandButtonState();
    }),
  );
  controls.renderMode.addEventListener("change", () => {
    terrainColorCache = null;
    draw();
    metrics.status.textContent = `${controls.renderMode.options[controls.renderMode.selectedIndex].textContent} 보기`;
  });
  controls.planRenderMode.addEventListener("change", () => {
    drawPlan();
    metrics.status.textContent = `${controls.planRenderMode.options[controls.planRenderMode.selectedIndex].textContent} 평면도 보기`;
  });
  controls.surfaceDrawMode.addEventListener("change", () => {
    surfaceDraft = [];
    rangeDraft = [];
    metrics.status.textContent = `${controls.surfaceDrawMode.options[controls.surfaceDrawMode.selectedIndex].textContent} 범위 지정 방식`;
    draw();
  });
  [controls.terrainType, controls.rockWidth, controls.rockLength, controls.rockHeight, controls.rockWeight, controls.density, controls.rockShape, controls.rockBatch, controls.iterationPreset, controls.valleyEffect, controls.rangeSpacing, controls.rangePointCount].forEach((control) => {
    control.addEventListener("change", () => runSyntheticAnalysis({ silent: true }));
  });
  [controls.friction, controls.rolling, controls.restitution, controls.roughness].forEach((control) => {
    control.addEventListener("change", () => runSyntheticAnalysis({ silent: true }));
  });
  controls.surfacePreset.addEventListener("change", applySurfacePreset);
  controls.terrainFile.addEventListener("change", handleTerrainFileChange);
  controls.resolutionMode.addEventListener("change", handleResolutionChange);
  controls.finishRange.addEventListener("click", finishRangeSelection);
  controls.coordAdd.addEventListener("click", () => addPointSource(controls.sourceName.value, controls.coordX.value, controls.coordY.value));
  metrics.sourceList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-source]");
    if (!button) return;
    deleteSourceByName(button.dataset.deleteSource);
  });
  metrics.surfaceList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete-surface]");
    if (!button) return;
    const index = Number(button.dataset.deleteSurface);
    if (!Number.isInteger(index)) return;
    surfaceAreas.splice(index, 1);
    updateSurfaceList();
    runSyntheticAnalysis({ silent: true });
    markProjectDirty();
    metrics.status.textContent = "지면종류 범위를 삭제했습니다";
  });
  metrics.sectionTabs?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-section-source]");
    if (!button) return;
    selectSectionSource(button.dataset.sectionSource);
  });
  controls.runAnalysis.addEventListener("click", () => runAnalysisWithProgress());
  controls.exportPng.addEventListener("click", exportPng);
  controls.exportSvg.addEventListener("click", exportSvg);
  controls.exportExcel.addEventListener("click", exportExcel);
  controls.exportPdf.addEventListener("click", () => window.print());
  controls.play.addEventListener("click", () => {
    animationOn = !animationOn;
    controls.play.textContent = animationOn ? "일시정지" : "재생";
    if (animationOn) loop();
    else if (frameHandle) cancelAnimationFrame(frameHandle);
    draw();
  });
  controls.speed.addEventListener("input", draw);
  canvas.addEventListener("mousedown", handleCanvasMouseDown);
  window.addEventListener("mousemove", handleCanvasMouseMove);
  window.addEventListener("mouseup", handleCanvasMouseUp);
  canvas.addEventListener("wheel", handleCanvasWheel, { passive: false });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("click", handleCanvasClick);
  canvas.addEventListener("dblclick", (event) => {
    event.preventDefault();
    if (activeTool === "range" || activeTool === "surface" || activeTool === "area") finishRangeSelection();
  });
  planCanvas.addEventListener("mousedown", handlePlanMouseDown);
  window.addEventListener("mousemove", handlePlanMouseMove);
  window.addEventListener("mouseup", handlePlanMouseUp);
  planCanvas.addEventListener("wheel", handlePlanWheel, { passive: false });
  sectionCanvas.addEventListener("mousedown", handleSectionMouseDown);
  window.addEventListener("mousemove", handleSectionMouseMove);
  window.addEventListener("mouseup", handleSectionMouseUp);
  sectionCanvas.addEventListener("wheel", handleSectionWheel, { passive: false });
  window.addEventListener("resize", draw);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (rangeDraft.length || surfaceDraft.length || areaMeasureDraft.length || activeTool)) {
      event.preventDefault();
      cancelSelection();
    }
    if (event.key === "Backspace" && (rangeDraft.length || surfaceDraft.length || areaMeasureDraft.length)) {
      event.preventDefault();
      if (activeTool === "surface") surfaceDraft.pop();
      else if (activeTool === "area") areaMeasureDraft.pop();
      else rangeDraft.pop();
      draw();
      metrics.status.textContent = "마지막 선택점을 삭제했습니다";
    }
  });
  document.querySelectorAll(".tab").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((tab) => tab.classList.remove("is-active"));
      button.classList.add("is-active");
    });
  });
}

function init() {
  updateSourceList();
  updateSurfaceList();
  bindEvents();
  activeTool = null;
  [controls.toolPoint, controls.toolRange, controls.toolMeasure].forEach((button) => button.classList.remove("is-active"));
  setCheckboxValue(controls.contours, false);
  setCheckboxValue(controls.slope, false);
  setCheckboxValue(controls.valley, false);
  setCheckboxValue(controls.paths, true);
  setCheckboxValue(controls.surfaceOverlay, true);
  setCheckboxValue(controls.sectionLine, true);
  allRows = [];
  filteredRows = [];
  analysisData = emptyAnalysisData();
  fillSourceFilter();
  updateMetrics();
  hideResultPanel();
  draw();
  setMenuPanelForMenu("파일");
  syncCommandButtonState();
  metrics.status.textContent = "새 분석 대기 중";
}

init();
































