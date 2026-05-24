from __future__ import annotations

import csv
import base64
import hashlib
import http.server
import json
import logging
import math
import os
import socket
import socketserver
import struct
import sys
import tempfile
import threading
import time
import traceback
import webbrowser
from pathlib import Path
from typing import Any
from urllib.parse import urlparse


APP_NAME_KO = "낙석궤적 3D 분석"
APP_NAME_EN = "3D Rockfall Trajectory Analysis"
VERSION = "Version 01 terrain LOD and zoom optimized 2026-05-24"

MAX_UPLOAD_BYTES = int(os.environ.get("ROCKFALL_MAX_UPLOAD_BYTES", str(512 * 1024 * 1024)))
DEFAULT_PREVIEW_DIM = int(os.environ.get("ROCKFALL_PREVIEW_DIM", "1000"))
DEFAULT_ANALYSIS_DIM = int(os.environ.get("ROCKFALL_ANALYSIS_DIM", "512"))
POINT_SAMPLE_LIMIT = int(os.environ.get("ROCKFALL_POINT_SAMPLE_LIMIT", "2000000"))
AUTO_OPTIMIZE_BYTES = int(os.environ.get("ROCKFALL_AUTO_OPTIMIZE_BYTES", str(100 * 1024 * 1024)))
LOD_TARGET_DIMS = (128, 512, 1024)
CACHE_SCHEMA_VERSION = "terrain-dem-lod-v1-20260524"

TERRAIN_FILE_TYPES = [
    (
        "3D 지형 데이터",
        "*.tif *.tiff *.geotiff *.dem *.dtm *.dsm *.asc *.obj *.ply *.stl *.glb *.gltf *.las *.laz *.xyz *.csv *.txt *.dxf *.shp *.gpkg *.xlsx *.xls",
    ),
    ("GeoTIFF DEM / Raster", "*.tif *.tiff *.geotiff *.dem *.dtm *.dsm *.asc"),
    ("3D mesh", "*.obj *.ply *.stl *.glb *.gltf"),
    ("Point cloud / XYZ", "*.xyz *.csv *.txt *.las *.laz"),
    ("GIS vector", "*.shp *.gpkg *.dxf"),
    ("Excel", "*.xlsx *.xls"),
    ("All files", "*.*"),
]

SUPPORTED_EXTENSIONS = {
    ".tif", ".tiff", ".geotiff", ".dem", ".dtm", ".dsm", ".asc",
    ".obj", ".ply", ".stl", ".glb", ".gltf", ".las", ".xyz", ".csv", ".txt", ".xlsx", ".xls",
}
LIMITED_EXTENSIONS = {
    ".laz", ".dxf", ".shp", ".gpkg",
}


# -----------------------------------------------------------------------------
# Path, logging, server setup
# -----------------------------------------------------------------------------


def app_root_from_script() -> Path:
    script_path = Path(__file__).resolve()
    candidates = [
        script_path.parents[1],  # backend
        script_path.parents[2] if len(script_path.parents) > 2 else script_path.parents[1],  # portable root
        Path.cwd(),
    ]
    for candidate in candidates:
        if (candidate / "ui").exists():
            return candidate
    return candidates[1]


ROOT = app_root_from_script()
LOG_DIR = ROOT / "logs"
EXPORT_DIR = ROOT / "export"
DATA_DIR = ROOT / "data"
CONFIG_DIR = ROOT / "config"
TEMP_DIR = ROOT / "temp"
CACHE_TERRAIN_DIR = ROOT / "cache" / "terrain"
for folder in (LOG_DIR, EXPORT_DIR, DATA_DIR, CONFIG_DIR, TEMP_DIR, CACHE_TERRAIN_DIR):
    folder.mkdir(parents=True, exist_ok=True)

logging.basicConfig(
    filename=str(LOG_DIR / "backend_server.log"),
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    encoding="utf-8",
)


def log_exception(context: str, exc: BaseException) -> None:
    logging.exception("%s: %s", context, exc)
    with (LOG_DIR / "backend_error.log").open("a", encoding="utf-8") as handle:
        handle.write(f"\n[{time.strftime('%Y-%m-%d %H:%M:%S')}] {context}\n")
        handle.write("".join(traceback.format_exception(type(exc), exc, exc.__traceback__)))
        handle.write("\n")


def find_port(start: int = 8766) -> int:
    preferred = [8766, 8770, 8000, 8080, 9000, 8888]
    for port in preferred + list(range(start, start + 100)):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError("사용 가능한 네트워크 포트를 찾을 수 없습니다. 방화벽 또는 기존 실행 중인 서버를 확인해 주세요.")


# -----------------------------------------------------------------------------
# Numeric helpers
# -----------------------------------------------------------------------------


def import_numpy():
    try:
        import numpy as np
        return np
    except Exception as exc:
        raise RuntimeError("NumPy를 불러오지 못했습니다. backend/python/Lib/site-packages/numpy 설치 상태를 확인하세요.") from exc


def _nan_safe_downsample(array: Any, max_dim: int):
    np = import_numpy()
    arr = np.asarray(array, dtype=float)
    if arr.ndim != 2:
        raise ValueError("DEM 배열은 2차원이어야 합니다.")
    scale = max(1, int(math.ceil(max(arr.shape) / max(1, max_dim))))
    if scale <= 1:
        return arr, 1
    h, w = arr.shape
    h2 = h // scale
    w2 = w // scale
    if h2 < 1 or w2 < 1:
        return arr, 1
    cropped = arr[: h2 * scale, : w2 * scale]
    with np.errstate(invalid="ignore"):
        small = np.nanmean(cropped.reshape(h2, scale, w2, scale), axis=(1, 3))
    return small, scale


def _round_grid(array: Any, digits: int = 3) -> list[list[float | None]]:
    np = import_numpy()
    arr = np.asarray(array, dtype=float)
    arr = np.where(np.isfinite(arr), np.round(arr, digits), np.nan)
    return [[None if not np.isfinite(v) else float(v) for v in row] for row in arr.tolist()]


def _normalize_0_1(array: Any):
    np = import_numpy()
    arr = np.asarray(array, dtype=float)
    finite = np.isfinite(arr)
    out = np.zeros_like(arr, dtype=float)
    if not np.any(finite):
        return out
    lo = float(np.nanpercentile(arr, 2))
    hi = float(np.nanpercentile(arr, 98))
    if math.isclose(lo, hi):
        out[finite] = 0.0
        return out
    out = (arr - lo) / (hi - lo)
    out = np.clip(out, 0.0, 1.0)
    out[~finite] = np.nan
    return out


def compute_terrain_metrics(array: Any, cell_x: float, cell_y: float, max_dim: int = DEFAULT_ANALYSIS_DIM) -> dict[str, Any]:
    """Fast preview-grade terrain metrics for UI display and pre-validation.

    This is not a full engineering rockfall physics model. It gives the UI the
    slope/aspect/curvature/valley grids required by Version 01 until the full
    GIS engine is added.
    """
    np = import_numpy()
    arr, scale = _nan_safe_downsample(array, max_dim=max_dim)
    finite = np.isfinite(arr)
    if not np.any(finite):
        raise ValueError("경사면 분석에 사용할 수 있는 고도값이 없습니다.")

    fill_value = float(np.nanmedian(arr[finite]))
    z = np.where(finite, arr, fill_value)
    dx = max(float(cell_x) * scale, 1e-9)
    dy = max(float(cell_y) * scale, 1e-9)

    gy, gx = np.gradient(z, dy, dx)
    slope_rad = np.arctan(np.hypot(gx, gy))
    slope_deg = np.degrees(slope_rad)
    # Aspect: compass degrees, 0=N, 90=E. Negative gradient is downhill.
    aspect = (np.degrees(np.arctan2(-gx, gy)) + 360.0) % 360.0

    gyy, gyx = np.gradient(gy, dy, dx)
    gxy, gxx = np.gradient(gx, dy, dx)
    laplacian = gxx + gyy
    plan_curvature = -laplacian
    profile_curvature = gxx * gx * gx + 2 * gxy * gx * gy + gyy * gy * gy
    denom = (gx * gx + gy * gy + 1e-12)
    profile_curvature = profile_curvature / denom

    # Roughness as local gradient magnitude variation.
    roughness = np.hypot(gx, gy)
    # Valley concentration: concavity + relative low terrain + local flow proxy.
    concavity = _normalize_0_1(-plan_curvature)
    low_position = 1.0 - _normalize_0_1(z)
    slope_norm = _normalize_0_1(slope_deg)
    valley_index = np.clip(0.50 * concavity + 0.35 * low_position + 0.15 * slope_norm, 0.0, 1.0)

    for grid in (slope_deg, aspect, plan_curvature, profile_curvature, roughness, valley_index):
        grid[~finite] = np.nan

    slope_classes = [
        ("평탄부", 0, 5),
        ("완경사", 5, 15),
        ("중경사", 15, 25),
        ("급경사", 25, 35),
        ("매우 급경사", 35, 45),
        ("극급경사", 45, 90),
    ]
    slope_class_stats = []
    total = max(1, int(np.count_nonzero(np.isfinite(slope_deg))))
    for label, lo, hi in slope_classes:
        mask = np.isfinite(slope_deg) & (slope_deg >= lo) & (slope_deg < hi)
        slope_class_stats.append({"label": label, "min": lo, "max": hi, "count": int(mask.sum()), "ratio": float(mask.sum() / total)})

    return {
        "ok": True,
        "analysisDownsampleFactor": int(scale),
        "analysisWidth": int(arr.shape[1]),
        "analysisHeight": int(arr.shape[0]),
        "slopeMin": float(np.nanmin(slope_deg)),
        "slopeMax": float(np.nanmax(slope_deg)),
        "slopeMean": float(np.nanmean(slope_deg)),
        "aspectMean": float(np.nanmean(aspect)),
        "roughnessMean": float(np.nanmean(roughness)),
        "valleyIndexMean": float(np.nanmean(valley_index)),
        "slopeClassStats": slope_class_stats,
        "slopeValues": _round_grid(slope_deg, 2),
        "aspectValues": _round_grid(aspect, 1),
        "planCurvatureValues": _round_grid(plan_curvature, 6),
        "profileCurvatureValues": _round_grid(profile_curvature, 6),
        "valleyIndexValues": _round_grid(valley_index, 3),
    }


# -----------------------------------------------------------------------------
# Terrain conversion cache and lightweight display artifacts
# -----------------------------------------------------------------------------


def _terrain_cache_key(path: Path, max_dim: int) -> str:
    stat = path.stat()
    token = "|".join(
        [
            str(path.resolve()),
            str(stat.st_size),
            str(stat.st_mtime_ns),
            str(max_dim),
            CACHE_SCHEMA_VERSION,
            str(AUTO_OPTIMIZE_BYTES),
            ",".join(str(value) for value in LOD_TARGET_DIMS),
            str(POINT_SAMPLE_LIMIT),
        ]
    )
    digest = hashlib.sha1(token.encode("utf-8", errors="ignore")).hexdigest()[:16]
    return f"terrain_{digest}"


def _terrain_cache_folder(path: Path, max_dim: int) -> Path:
    return CACHE_TERRAIN_DIR / _terrain_cache_key(path, max_dim)


def _read_terrain_cache(path: Path, max_dim: int) -> dict[str, object] | None:
    folder = _terrain_cache_folder(path, max_dim)
    preview_file = folder / "terrain_preview.json"
    manifest_file = folder / "terrain_manifest.json"
    if not preview_file.exists() or not manifest_file.exists():
        return None
    try:
        payload = json.loads(preview_file.read_text(encoding="utf-8"))
        manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
        payload["cache"] = {
            "reused": True,
            "directory": str(folder),
            "manifest": str(manifest_file),
            "message": "이전에 변환한 지형 캐시가 있습니다. 빠른 불러오기를 사용합니다.",
        }
        payload["conversion"] = manifest.get("conversion", payload.get("conversion", {}))
        return payload
    except Exception as exc:
        log_exception("terrain cache read failed", exc)
        return None


def _fill_display_array(array: Any):
    np = import_numpy()
    arr = np.asarray(array, dtype=float).copy()
    finite = np.isfinite(arr)
    if np.all(finite):
        return arr
    fallback = float(np.nanmedian(arr)) if np.any(finite) else 0.0
    for _ in range(5):
        if np.all(np.isfinite(arr)):
            break
        padded = np.pad(arr, 1, constant_values=np.nan)
        neighbors = [
            padded[:-2, 1:-1], padded[2:, 1:-1],
            padded[1:-1, :-2], padded[1:-1, 2:],
            padded[:-2, :-2], padded[:-2, 2:],
            padded[2:, :-2], padded[2:, 2:],
        ]
        with np.errstate(invalid="ignore"):
            mean = np.nanmean(np.stack(neighbors), axis=0)
        missing = ~np.isfinite(arr) & np.isfinite(mean)
        arr[missing] = mean[missing]
    arr[~np.isfinite(arr)] = fallback
    return arr


def _write_preview_images(folder: Path, display_array: Any) -> None:
    try:
        np = import_numpy()
        from PIL import Image

        arr = _fill_display_array(display_array)
        normalized = _normalize_0_1(arr)
        gray = np.uint8(np.clip(normalized, 0.0, 1.0) * 255)
        Image.fromarray(gray, mode="L").save(folder / "elevation_color.png")
        gy, gx = np.gradient(arr)
        shade = np.uint8(np.clip(0.55 + (-gx + gy) / max(float(np.nanstd(arr)), 1.0) * 0.18, 0.0, 1.0) * 255)
        Image.fromarray(shade, mode="L").save(folder / "hillshade.png")
    except Exception as exc:
        log_exception("terrain preview image cache failed", exc)


def _persist_terrain_cache(path: Path, max_dim: int, payload: dict[str, object]) -> dict[str, object]:
    if not payload.get("ok"):
        return payload
    try:
        np = import_numpy()
        folder = _terrain_cache_folder(path, max_dim)
        folder.mkdir(parents=True, exist_ok=True)
        array = np.asarray([[np.nan if value is None else float(value) for value in row] for row in payload["values"]], dtype=np.float32)
        display_array = _fill_display_array(array).astype(np.float32)
        with (folder / "dem_analysis.bin").open("wb") as handle:
            np.save(handle, array, allow_pickle=False)
        with (folder / "dem_preview.bin").open("wb") as handle:
            np.save(handle, display_array, allow_pickle=False)
        lod_files: dict[str, object] = {}
        for index, target_dim in enumerate(LOD_TARGET_DIMS):
            lod, stride = _nan_safe_downsample(display_array, min(target_dim, max_dim))
            lod_path = folder / f"mesh_lod_{index}.json"
            lod_path.write_text(
                json.dumps(
                    {
                        "level": index,
                        "targetDimension": target_dim,
                        "width": int(lod.shape[1]),
                        "height": int(lod.shape[0]),
                        "samplingFactor": int(stride),
                        "values": _round_grid(lod, 3),
                    },
                    ensure_ascii=False,
                    separators=(",", ":"),
                ),
                encoding="utf-8",
            )
            lod_files[f"lod{index}"] = {
                "file": str(lod_path),
                "width": int(lod.shape[1]),
                "height": int(lod.shape[0]),
                "samplingFactor": int(stride),
            }
        (folder / "contours.json").write_text(
            json.dumps({"levels": payload.get("contourLevels", []), "source": payload.get("name")}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
        (folder / "section_cache.json").write_text(json.dumps({"sections": []}, ensure_ascii=False), encoding="utf-8")
        _write_preview_images(folder, display_array)
        optimized = bool(path.stat().st_size >= AUTO_OPTIMIZE_BYTES or int(payload.get("originalWidth", 0)) * int(payload.get("originalHeight", 0)) >= 200000)
        conversion = {
            "mode": "automatic_optimization" if optimized else "standard_dem_lod",
            "sourcePreserved": True,
            "analysisDem": "dem_analysis.bin",
            "previewDem": "dem_preview.bin",
            "lod": lod_files,
            "analysisUsesReducedGrid": int(payload.get("downsampleFactor", 1)) > 1,
        }
        payload["conversion"] = conversion
        payload["cache"] = {
            "reused": False,
            "directory": str(folder),
            "manifest": str(folder / "terrain_manifest.json"),
            "message": "대용량 지형 데이터를 자동 최적화하여 불러왔습니다." if optimized else "지형 표시 캐시를 생성했습니다.",
        }
        manifest = {
            "cacheSchemaVersion": CACHE_SCHEMA_VERSION,
            "sourceFile": str(path),
            "sourceName": path.name,
            "sourceFileSize": path.stat().st_size,
            "sourceModifiedNs": path.stat().st_mtime_ns,
            "createdAt": time.strftime("%Y-%m-%d %H:%M:%S"),
            "maxDimension": max_dim,
            "conversionSettings": {
                "autoOptimizeBytes": AUTO_OPTIMIZE_BYTES,
                "lodTargetDimensions": list(LOD_TARGET_DIMS),
                "pointSampleLimit": POINT_SAMPLE_LIMIT,
            },
            "coordinateInfo": {
                "bounds": payload.get("geoBounds"),
                "renderBounds": payload.get("bounds"),
                "crs": payload.get("crs"),
            },
            "conversion": conversion,
        }
        (folder / "terrain_manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
        (folder / "terrain_preview.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    except Exception as exc:
        log_exception("terrain cache write failed", exc)
        payload["cache"] = {"reused": False, "error": str(exc)}
    return payload


# -----------------------------------------------------------------------------
# Terrain readers
# -----------------------------------------------------------------------------


def terrain_preview_from_path(path: str | Path, max_dim: int = DEFAULT_PREVIEW_DIM, include_analysis: bool = True) -> dict[str, object]:
    path = Path(str(path).strip().strip('"'))
    if not path.exists():
        raise FileNotFoundError(f"파일을 찾을 수 없습니다: {path}")
    if not path.is_file():
        raise ValueError(f"파일 경로가 아닙니다: {path}")
    cached = _read_terrain_cache(path, max_dim)
    if cached is not None:
        return cached
    return _persist_terrain_cache(path, max_dim, _terrain_preview_from_path(path, max_dim=max_dim, include_analysis=include_analysis))


def terrain_preview_from_file_dialog(max_dim: int = DEFAULT_PREVIEW_DIM, include_analysis: bool = True) -> dict[str, object]:
    try:
        import tkinter as tk
        from tkinter import filedialog
    except Exception as exc:
        raise RuntimeError(f"Windows 파일 선택창을 열 수 없습니다: {exc}") from exc

    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    try:
        filename = filedialog.askopenfilename(title="3D 지형자료 불러오기", filetypes=TERRAIN_FILE_TYPES)
    finally:
        root.destroy()

    if not filename:
        return {"ok": False, "cancelled": True, "error": "파일 선택이 취소되었습니다."}
    return terrain_preview_from_path(filename, max_dim=max_dim, include_analysis=include_analysis)


def terrain_preview_from_bytes(data: bytes, filename: str, max_dim: int = DEFAULT_PREVIEW_DIM, include_analysis: bool = True) -> dict[str, object]:
    suffix = Path(filename).suffix or ".tif"
    with tempfile.NamedTemporaryFile(suffix=suffix, dir=str(TEMP_DIR), delete=False) as handle:
        handle.write(data)
        temp_path = Path(handle.name)
    try:
        preview = _terrain_preview_from_path(temp_path, max_dim=max_dim, include_analysis=include_analysis)
        preview["name"] = Path(filename).name
        preview["originalName"] = filename
        return preview
    finally:
        try:
            temp_path.unlink()
        except OSError:
            pass


def _terrain_preview_from_path(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    ext = path.suffix.lower()
    if ext in LIMITED_EXTENSIONS:
        return _unsupported_payload(path, ext)
    if ext not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"지원하지 않는 확장자입니다: {ext or '(확장자 없음)'}")

    readers = []
    if ext in {".tif", ".tiff", ".geotiff", ".dem", ".dtm", ".dsm"}:
        readers = [_preview_with_rasterio, _preview_with_pillow]
    elif ext == ".asc":
        readers = [_preview_esri_ascii]
    elif ext in {".xyz", ".csv", ".txt"}:
        readers = [_preview_xyz_csv]
    elif ext in {".xlsx", ".xls"}:
        readers = [_preview_excel]
    elif ext == ".obj":
        readers = [_preview_obj]
    elif ext == ".ply":
        readers = [_preview_ply]
    elif ext == ".stl":
        readers = [_preview_stl]
    elif ext in {".gltf", ".glb"}:
        readers = [_preview_gltf]
    elif ext == ".las":
        readers = [_preview_las]
    else:
        readers = [_preview_with_rasterio, _preview_with_pillow]

    errors: list[str] = []
    for reader in readers:
        try:
            return reader(path, max_dim=max_dim, include_analysis=include_analysis)
        except Exception as exc:
            errors.append(f"{reader.__name__}: {exc}")
    raise RuntimeError("3D 지형자료를 읽지 못했습니다. " + " | ".join(errors))


def _preview_with_rasterio(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    np = import_numpy()
    import rasterio
    from rasterio.enums import Resampling

    with rasterio.open(path) as dataset:
        scale = max(1, math.ceil(max(dataset.width, dataset.height) / max_dim))
        out_width = max(1, dataset.width // scale)
        out_height = max(1, dataset.height // scale)
        array = dataset.read(1, out_shape=(out_height, out_width), resampling=Resampling.average).astype(float)
        nodata = dataset.nodata
        if nodata is not None:
            array[array == nodata] = np.nan
        transform = dataset.transform
        cell_x = abs(float(transform.a)) if transform else 1.0
        cell_y = abs(float(transform.e)) if transform else 1.0
        crs_text = dataset.crs.to_string() if dataset.crs else None
        bounds_geo = dataset.bounds
        return _preview_payload(
            path=path,
            array=array,
            original_width=dataset.width,
            original_height=dataset.height,
            cell_x=cell_x,
            cell_y=cell_y,
            origin_x=float(transform.c) if transform else 0.0,
            origin_y=float(transform.f) if transform else 0.0,
            crs_text=crs_text,
            nodata=nodata,
            reader="rasterio",
            scale=scale,
            include_analysis=include_analysis,
            geo_bounds={"minX": float(bounds_geo.left), "maxX": float(bounds_geo.right), "minY": float(bounds_geo.bottom), "maxY": float(bounds_geo.top)},
        )


def _preview_with_pillow(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    np = import_numpy()
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None
    image = Image.open(path)
    original_width, original_height = image.size
    scale = max(1, math.ceil(max(original_width, original_height) / max_dim))
    image_small = image.reduce(scale)
    array = np.asarray(image_small, dtype=float)
    if array.ndim == 3:
        array = array[:, :, 0]

    tags = getattr(image, "tag_v2", {})
    pixel_scale = tags.get(33550)
    tiepoint = tags.get(33922)
    nodata_tag = tags.get(42113)
    crs_text = tags.get(34737)
    nodata = _parse_nodata(nodata_tag)
    if nodata is not None:
        array[array == nodata] = np.nan

    cell_x = abs(float(pixel_scale[0])) if pixel_scale else 1.0
    cell_y = abs(float(pixel_scale[1])) if pixel_scale else 1.0
    origin_x = float(tiepoint[3]) if tiepoint and len(tiepoint) >= 6 else 0.0
    origin_y = float(tiepoint[4]) if tiepoint and len(tiepoint) >= 6 else 0.0
    return _preview_payload(
        path=path,
        array=array,
        original_width=original_width,
        original_height=original_height,
        cell_x=cell_x,
        cell_y=cell_y,
        origin_x=origin_x,
        origin_y=origin_y,
        crs_text=str(crs_text) if crs_text else None,
        nodata=nodata,
        reader="pillow_preview_no_rasterio",
        scale=scale,
        include_analysis=include_analysis,
    )


def _preview_esri_ascii(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    np = import_numpy()
    header: dict[str, float] = {}
    header_lines = 0
    with path.open("r", encoding="utf-8", errors="ignore") as handle:
        for _ in range(6):
            line = handle.readline()
            header_lines += 1
            parts = line.split()
            if len(parts) >= 2:
                header[parts[0].lower()] = float(parts[1])
    ncols = int(header.get("ncols", 0))
    nrows = int(header.get("nrows", 0))
    nodata = header.get("nodata_value")
    if ncols <= 0 or nrows <= 0:
        raise ValueError("ASC 헤더에서 ncols/nrows를 확인할 수 없습니다.")
    array = np.loadtxt(path, skiprows=header_lines, dtype=float)
    if array.shape != (nrows, ncols):
        array = array.reshape((nrows, ncols))
    if nodata is not None:
        array[array == nodata] = np.nan
    cell = float(header.get("cellsize", 1.0))
    origin_x = float(header.get("xllcorner", header.get("xllcenter", 0.0)))
    origin_y = float(header.get("yllcorner", header.get("yllcenter", 0.0)))
    small, scale = _nan_safe_downsample(array, max_dim=max_dim)
    return _preview_payload(
        path=path,
        array=small,
        original_width=ncols,
        original_height=nrows,
        cell_x=cell,
        cell_y=cell,
        origin_x=origin_x,
        origin_y=origin_y,
        crs_text=None,
        nodata=nodata,
        reader="esri_ascii_grid",
        scale=scale,
        include_analysis=include_analysis,
    )


def _preview_xyz_csv(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    ext = path.suffix.lower()
    delimiter = "," if ext == ".csv" else None
    points: list[tuple[float, float, float]] = []
    with path.open("r", encoding="utf-8", errors="ignore", newline="") as handle:
        sample = handle.read(4096)
        handle.seek(0)
        has_header = any(c.isalpha() for c in sample.splitlines()[0]) if sample.splitlines() else False
        if delimiter:
            reader = csv.reader(handle)
            header = next(reader, None) if has_header else None
            indices = _xyz_column_indices(header) if header else (0, 1, 2)
            for row in reader:
                if len(points) >= POINT_SAMPLE_LIMIT:
                    break
                try:
                    points.append((float(row[indices[0]]), float(row[indices[1]]), float(row[indices[2]])))
                except Exception:
                    continue
        else:
            if has_header:
                handle.readline()
            for line in handle:
                if len(points) >= POINT_SAMPLE_LIMIT:
                    break
                parts = line.replace(",", " ").split()
                if len(parts) < 3:
                    continue
                try:
                    points.append((float(parts[0]), float(parts[1]), float(parts[2])))
                except Exception:
                    continue
    if not points:
        raise ValueError("XYZ/CSV 파일에서 X,Y,Z 숫자 좌표를 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="xyz_csv_point_rasterizer")


def _preview_excel(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    try:
        import pandas as pd
    except Exception as exc:
        raise RuntimeError("Excel 좌표 파일을 읽으려면 pandas/openpyxl이 필요합니다.") from exc
    df = pd.read_excel(path)
    header = [str(c) for c in df.columns]
    ix, iy, iz = _xyz_column_indices(header)
    points = []
    for row in df.itertuples(index=False):
        if len(points) >= POINT_SAMPLE_LIMIT:
            break
        try:
            points.append((float(row[ix]), float(row[iy]), float(row[iz])))
        except Exception:
            continue
    if not points:
        raise ValueError("Excel 파일에서 X,Y,Z 좌표를 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="excel_point_rasterizer")


def _preview_obj(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    points: list[tuple[float, float, float]] = []
    with path.open("r", encoding="utf-8", errors="ignore") as handle:
        for line in handle:
            if len(points) >= POINT_SAMPLE_LIMIT:
                break
            if not line.startswith("v "):
                continue
            parts = line.split()
            if len(parts) >= 4:
                try:
                    points.append((float(parts[1]), float(parts[2]), float(parts[3])))
                except Exception:
                    pass
    if not points:
        raise ValueError("OBJ 파일에서 vertex(v x y z)를 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="obj_vertex_rasterizer")


def _preview_ply(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    points: list[tuple[float, float, float]] = []
    with path.open("r", encoding="utf-8", errors="ignore") as handle:
        first = handle.readline().strip().lower()
        if first != "ply":
            raise ValueError("PLY 헤더가 아닙니다.")
        vertex_count = None
        is_ascii = False
        for line in handle:
            low = line.strip().lower()
            if low.startswith("format ascii"):
                is_ascii = True
            if low.startswith("element vertex"):
                vertex_count = int(low.split()[-1])
            if low == "end_header":
                break
        if not is_ascii:
            raise ValueError("현재 backend는 ASCII PLY 미리보기만 지원합니다.")
        if not vertex_count:
            raise ValueError("PLY vertex 개수를 확인하지 못했습니다.")
        for i, line in enumerate(handle):
            if i >= vertex_count or len(points) >= POINT_SAMPLE_LIMIT:
                break
            parts = line.split()
            if len(parts) >= 3:
                try:
                    points.append((float(parts[0]), float(parts[1]), float(parts[2])))
                except Exception:
                    pass
    if not points:
        raise ValueError("PLY 파일에서 X,Y,Z vertex를 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="ply_vertex_rasterizer")


def _preview_stl(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    points: list[tuple[float, float, float]] = []
    data = path.read_bytes()
    is_ascii = data[:80].lstrip().lower().startswith(b"solid") and b"vertex" in data[:4096].lower()
    if is_ascii:
        for line in data.decode("utf-8", errors="ignore").splitlines():
            parts = line.strip().split()
            if len(points) >= POINT_SAMPLE_LIMIT:
                break
            if len(parts) == 4 and parts[0].lower() == "vertex":
                try:
                    points.append((float(parts[1]), float(parts[2]), float(parts[3])))
                except ValueError:
                    continue
    elif len(data) >= 84:
        triangle_count = struct.unpack_from("<I", data, 80)[0]
        step = max(1, int(math.ceil(triangle_count * 3 / POINT_SAMPLE_LIMIT)))
        for index in range(0, triangle_count, step):
            offset = 84 + index * 50 + 12
            if offset + 36 > len(data):
                break
            for vertex in range(3):
                try:
                    points.append(struct.unpack_from("<fff", data, offset + vertex * 12))
                except struct.error:
                    break
    if not points:
        raise ValueError("STL 파일에서 삼각형 정점 좌표를 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="stl_vertex_dem_converter")


def _gltf_buffers(document: dict[str, Any], path: Path, binary_chunk: bytes | None) -> list[bytes]:
    buffers: list[bytes] = []
    for index, descriptor in enumerate(document.get("buffers", [])):
        uri = descriptor.get("uri")
        if uri and uri.startswith("data:"):
            buffers.append(base64.b64decode(uri.split(",", 1)[1]))
        elif uri:
            buffers.append((path.parent / uri).read_bytes())
        elif index == 0 and binary_chunk is not None:
            buffers.append(binary_chunk)
        else:
            buffers.append(b"")
    return buffers


def _gltf_position_points(document: dict[str, Any], buffers: list[bytes]) -> list[tuple[float, float, float]]:
    points: list[tuple[float, float, float]] = []
    accessors = document.get("accessors", [])
    views = document.get("bufferViews", [])
    for mesh in document.get("meshes", []):
        for primitive in mesh.get("primitives", []):
            accessor_index = primitive.get("attributes", {}).get("POSITION")
            if accessor_index is None or accessor_index >= len(accessors):
                continue
            accessor = accessors[accessor_index]
            if accessor.get("componentType") != 5126 or accessor.get("type") != "VEC3":
                continue
            view = views[accessor["bufferView"]]
            buffer = buffers[view.get("buffer", 0)]
            offset = int(view.get("byteOffset", 0)) + int(accessor.get("byteOffset", 0))
            stride = int(view.get("byteStride", 12))
            count = int(accessor.get("count", 0))
            sample_step = max(1, int(math.ceil(count / max(1, POINT_SAMPLE_LIMIT - len(points)))))
            for index in range(0, count, sample_step):
                start = offset + index * stride
                if start + 12 > len(buffer) or len(points) >= POINT_SAMPLE_LIMIT:
                    break
                points.append(struct.unpack_from("<fff", buffer, start))
    return points


def _preview_gltf(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    binary_chunk = None
    if path.suffix.lower() == ".glb":
        data = path.read_bytes()
        if len(data) < 20 or data[:4] != b"glTF":
            raise ValueError("유효한 GLB 2.0 헤더가 아닙니다.")
        _, version, _ = struct.unpack_from("<4sII", data, 0)
        if version != 2:
            raise ValueError("GLB 2.0 형식만 지원합니다.")
        document: dict[str, Any] | None = None
        offset = 12
        while offset + 8 <= len(data):
            length, kind = struct.unpack_from("<II", data, offset)
            chunk = data[offset + 8 : offset + 8 + length]
            if kind == 0x4E4F534A:
                document = json.loads(chunk.rstrip(b"\x00 ").decode("utf-8"))
            elif kind == 0x004E4942:
                binary_chunk = chunk
            offset += 8 + length
        if document is None:
            raise ValueError("GLB JSON 장면 정보를 찾지 못했습니다.")
    else:
        document = json.loads(path.read_text(encoding="utf-8"))
    points = _gltf_position_points(document, _gltf_buffers(document, path, binary_chunk))
    if not points:
        raise ValueError("GLTF/GLB에서 POSITION 정점 배열을 찾지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="gltf_vertex_dem_converter")


def _preview_las(path: Path, max_dim: int, include_analysis: bool) -> dict[str, object]:
    points: list[tuple[float, float, float]] = []
    with path.open("rb") as handle:
        header = handle.read(375)
        if len(header) < 227 or header[:4] != b"LASF":
            raise ValueError("유효한 LAS 파일 헤더가 아닙니다.")
        point_offset = struct.unpack_from("<I", header, 96)[0]
        record_length = struct.unpack_from("<H", header, 105)[0]
        point_count = struct.unpack_from("<I", header, 107)[0]
        if point_count == 0 and len(header) >= 255:
            point_count = int(struct.unpack_from("<Q", header, 247)[0])
        scales = struct.unpack_from("<ddd", header, 131)
        offsets = struct.unpack_from("<ddd", header, 155)
        if record_length < 12 or point_count <= 0:
            raise ValueError("LAS 점 레코드 정보를 확인하지 못했습니다.")
        sample_step = max(1, int(math.ceil(point_count / POINT_SAMPLE_LIMIT)))
        for index in range(0, point_count, sample_step):
            handle.seek(point_offset + index * record_length)
            record = handle.read(12)
            if len(record) < 12:
                break
            xi, yi, zi = struct.unpack("<iii", record)
            points.append((xi * scales[0] + offsets[0], yi * scales[1] + offsets[1], zi * scales[2] + offsets[2]))
    if not points:
        raise ValueError("LAS에서 표고 좌표를 추출하지 못했습니다.")
    return _rasterize_points_payload(path, points, max_dim=max_dim, include_analysis=include_analysis, reader="las_point_dem_converter")


def _xyz_column_indices(header: list[str] | None) -> tuple[int, int, int]:
    if not header:
        return (0, 1, 2)
    lowered = [h.strip().lower() for h in header]
    aliases = {
        "x": ["x", "easting", "lon", "longitude", "좌표x", "x좌표"],
        "y": ["y", "northing", "lat", "latitude", "좌표y", "y좌표"],
        "z": ["z", "elev", "elevation", "height", "altitude", "고도", "표고"],
    }
    result = []
    for key in ("x", "y", "z"):
        idx = next((i for i, name in enumerate(lowered) if name in aliases[key]), None)
        if idx is None:
            idx = {"x": 0, "y": 1, "z": 2}[key]
        result.append(idx)
    return tuple(result)  # type: ignore[return-value]


def _rasterize_points_payload(path: Path, points: list[tuple[float, float, float]], max_dim: int, include_analysis: bool, reader: str) -> dict[str, object]:
    np = import_numpy()
    pts = np.asarray(points, dtype=float)
    x, y, z = pts[:, 0], pts[:, 1], pts[:, 2]
    finite = np.isfinite(x) & np.isfinite(y) & np.isfinite(z)
    x, y, z = x[finite], y[finite], z[finite]
    if len(z) < 3:
        raise ValueError("지형 미리보기를 만들 수 있는 유효 좌표가 부족합니다.")
    min_x, max_x = float(np.nanmin(x)), float(np.nanmax(x))
    min_y, max_y = float(np.nanmin(y)), float(np.nanmax(y))
    width = max(max_x - min_x, 1e-9)
    height = max(max_y - min_y, 1e-9)
    cols = max(2, min(max_dim, int(math.sqrt(len(z)))))
    rows = max(2, int(round(cols * height / max(width, 1e-9))))
    rows = min(max_dim, max(2, rows))
    xi = np.clip(((x - min_x) / width * (cols - 1)).astype(int), 0, cols - 1)
    yi = np.clip(((max_y - y) / height * (rows - 1)).astype(int), 0, rows - 1)
    accum = np.zeros((rows, cols), dtype=float)
    counts = np.zeros((rows, cols), dtype=int)
    np.add.at(accum, (yi, xi), z)
    np.add.at(counts, (yi, xi), 1)
    array = np.full((rows, cols), np.nan, dtype=float)
    mask = counts > 0
    array[mask] = accum[mask] / counts[mask]
    cell_x = width / max(cols - 1, 1)
    cell_y = height / max(rows - 1, 1)
    return _preview_payload(
        path=path,
        array=array,
        original_width=cols,
        original_height=rows,
        cell_x=cell_x,
        cell_y=cell_y,
        origin_x=min_x,
        origin_y=max_y,
        crs_text=None,
        nodata=None,
        reader=reader,
        scale=1,
        include_analysis=include_analysis,
        geo_bounds={"minX": min_x, "maxX": max_x, "minY": min_y, "maxY": max_y},
        extra={"sourcePointCount": int(len(z)), "pointSampleLimit": POINT_SAMPLE_LIMIT, "convertedToDem": True},
    )


def _unsupported_payload(path: Path, ext: str) -> dict[str, object]:
    if ext == ".laz":
        advice = "LAZ는 압축 해제 라이브러리가 포함된 환경에서 LAS 또는 GeoTIFF로 변환한 후 불러와 주세요."
    else:
        advice = "GeoTIFF/ASC/OBJ/PLY/STL/GLB/GLTF/LAS/XYZ/CSV 형식으로 변환해 주세요."
    return {
        "ok": False,
        "name": path.name,
        "path": str(path),
        "extension": ext,
        "error": (
            f"{ext} 형식은 현재 내장 지형 변환 엔진에서 직접 처리할 수 없습니다. {advice}"
        ),
    }


def _parse_nodata(value: object) -> float | None:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _preview_payload(
    *,
    path: Path,
    array: Any,
    original_width: int,
    original_height: int,
    cell_x: float,
    cell_y: float,
    origin_x: float,
    origin_y: float,
    crs_text: str | None,
    nodata: float | None,
    reader: str,
    scale: int,
    include_analysis: bool,
    geo_bounds: dict[str, float] | None = None,
    extra: dict[str, Any] | None = None,
) -> dict[str, object]:
    np = import_numpy()
    arr = np.asarray(array, dtype=float)
    finite = np.isfinite(arr)
    if not np.any(finite):
        raise ValueError("표시 가능한 고도값이 없습니다.")

    min_elevation = float(np.nanmin(arr))
    max_elevation = float(np.nanmax(arr))
    width_m = float(original_width * cell_x)
    height_m = float(original_height * cell_y)
    nodata_ratio = 1.0 - float(np.count_nonzero(finite)) / float(arr.size)
    bounds = {"minX": 0.0, "maxX": width_m, "minY": 0.0, "maxY": height_m}
    if geo_bounds is None:
        geo_bounds = {
            "minX": float(origin_x),
            "maxX": float(origin_x + width_m),
            "minY": float(origin_y - height_m),
            "maxY": float(origin_y),
        }

    contour_levels = _suggest_contour_levels(min_elevation, max_elevation)
    warnings = _validation_warnings(crs_text=crs_text, cell_x=cell_x, cell_y=cell_y, nodata_ratio=nodata_ratio, width_m=width_m, height_m=height_m)

    source_size = path.stat().st_size if path.exists() else 0
    auto_optimize = bool(source_size >= AUTO_OPTIMIZE_BYTES or original_width * original_height >= 200000)
    payload: dict[str, object] = {
        "ok": True,
        "appName": APP_NAME_KO,
        "version": VERSION,
        "name": path.name,
        "path": str(path),
        "sourceFileSize": int(source_size),
        "optimizationRequired": auto_optimize,
        "reader": reader,
        "originalWidth": int(original_width),
        "originalHeight": int(original_height),
        "displayWidth": int(arr.shape[1]),
        "displayHeight": int(arr.shape[0]),
        "downsampleFactor": int(scale),
        "cellSizeX": float(cell_x),
        "cellSizeY": float(cell_y),
        "originX": float(origin_x),
        "originY": float(origin_y),
        "crs": crs_text,
        "nodata": nodata,
        "nodataRatio": float(nodata_ratio),
        "minElevation": min_elevation,
        "maxElevation": max_elevation,
        "elevationRange": float(max_elevation - min_elevation),
        "bounds": bounds,
        "geoBounds": geo_bounds,
        "coordinateInfo": {
            "originalMinX": geo_bounds["minX"],
            "originalMaxX": geo_bounds["maxX"],
            "originalMinY": geo_bounds["minY"],
            "originalMaxY": geo_bounds["maxY"],
            "originalMinZ": min_elevation,
            "originalMaxZ": max_elevation,
            "originX": (geo_bounds["minX"] + geo_bounds["maxX"]) / 2.0,
            "originY": (geo_bounds["minY"] + geo_bounds["maxY"]) / 2.0,
            "originZ": min_elevation,
            "scaleXY": 1.0,
            "scaleZ": 1.0,
            "coordinateSystem": crs_text or "unknown",
        },
        "demAnalysis": {
            "width": int(arr.shape[1]),
            "height": int(arr.shape[0]),
            "cellSizeX": float(cell_x * max(1, scale)),
            "cellSizeY": float(cell_y * max(1, scale)),
            "validCellCount": int(np.count_nonzero(finite)),
            "invalidCellCount": int(arr.size - np.count_nonzero(finite)),
        },
        "demPreview": {"width": int(arr.shape[1]), "height": int(arr.shape[0]), "lodEnabled": True},
        "validAnalysisMask": {"validCellCount": int(np.count_nonzero(finite)), "totalCellCount": int(arr.size)},
        "filledAreaMask": {"visualFillCellCount": int(arr.size - np.count_nonzero(finite)), "analysisExcluded": True},
        "contourLevels": contour_levels,
        "warnings": warnings,
        "values": _round_grid(arr, 3),
    }
    if extra:
        payload.update(extra)
    if include_analysis:
        try:
            payload["terrainAnalysis"] = compute_terrain_metrics(arr, cell_x=cell_x * max(1, scale), cell_y=cell_y * max(1, scale), max_dim=DEFAULT_ANALYSIS_DIM)
        except Exception as exc:
            log_exception("terrain metric calculation failed", exc)
            payload["terrainAnalysis"] = {"ok": False, "error": str(exc)}
    return payload


def _suggest_contour_levels(min_elevation: float, max_elevation: float) -> list[float]:
    span = max_elevation - min_elevation
    if span <= 0:
        return [round(min_elevation, 2)]
    if span <= 20:
        interval = 2.0
    elif span <= 50:
        interval = 5.0
    elif span <= 200:
        interval = 10.0
    else:
        interval = 20.0
    start = math.ceil(min_elevation / interval) * interval
    levels = []
    value = start
    while value <= max_elevation and len(levels) < 200:
        levels.append(round(value, 3))
        value += interval
    return levels


def _validation_warnings(*, crs_text: str | None, cell_x: float, cell_y: float, nodata_ratio: float, width_m: float, height_m: float) -> list[str]:
    warnings: list[str] = []
    if not crs_text:
        warnings.append("좌표계 정보가 없습니다. 거리·면적·스케일 결과는 사용자가 EPSG 또는 실제 단위를 확인해야 합니다.")
    elif "4326" in crs_text or "longlat" in crs_text.lower() or "degree" in crs_text.lower():
        warnings.append("위경도 좌표계로 보입니다. 낙석거리·면적 분석 전 미터 단위 투영좌표계로 변환하는 것이 필요합니다.")
    if cell_x <= 0 or cell_y <= 0:
        warnings.append("셀 크기를 확인할 수 없습니다.")
    if max(cell_x, cell_y) / max(min(cell_x, cell_y), 1e-9) > 2.0:
        warnings.append("X/Y 셀 크기 차이가 큽니다. 스케일 왜곡 가능성이 있습니다.")
    if nodata_ratio > 0.10:
        warnings.append(f"NoData 비율이 {nodata_ratio:.1%}입니다. 분석경로에 영향을 줄 수 있습니다.")
    if width_m <= 0 or height_m <= 0:
        warnings.append("지형 범위의 실제 크기를 계산하지 못했습니다.")
    return warnings


# -----------------------------------------------------------------------------
# Project and API helpers
# -----------------------------------------------------------------------------


def init_project_structure(project_name: str = "Rockfall3D_Project") -> dict[str, object]:
    safe_name = "".join(ch if ch.isalnum() or ch in "-_" else "_" for ch in project_name).strip("_") or "Rockfall3D_Project"
    project_root = DATA_DIR / safe_name
    folders = [
        "input", "terrain", "terrain_display", "contours", "slope_analysis", "valley_analysis",
        "rock_sources", "simulation", "animation", "results", "maps", "sections", "reports", "qgis", "logs", "settings",
    ]
    for name in folders:
        (project_root / name).mkdir(parents=True, exist_ok=True)
    settings = {
        "projectName": safe_name,
        "appName": APP_NAME_KO,
        "version": VERSION,
        "createdAt": time.strftime("%Y-%m-%d %H:%M:%S"),
        "terrainDisplay": {"analysisUsesOriginalResolution": True, "previewMaxDim": DEFAULT_PREVIEW_DIM},
        "groundTypes": ["암반", "토사", "나무", "초지"],
        "rockShapes": ["판석형", "타원형", "육면체형", "불규칙형"],
        "slopeClasses": [
            {"label": "평탄부", "min": 0, "max": 5},
            {"label": "완경사", "min": 5, "max": 15},
            {"label": "중경사", "min": 15, "max": 25},
            {"label": "급경사", "min": 25, "max": 35},
            {"label": "매우 급경사", "min": 35, "max": 45},
            {"label": "극급경사", "min": 45, "max": 90},
        ],
    }
    settings_path = project_root / "settings" / "project_settings.json"
    settings_path.write_text(json.dumps(settings, ensure_ascii=False, indent=2), encoding="utf-8")
    return {"ok": True, "projectRoot": str(project_root), "folders": folders, "settingsPath": str(settings_path)}


def health_payload(port: int | None = None) -> dict[str, object]:
    site_packages = ROOT / "backend" / "python" / "Lib" / "site-packages"
    if not site_packages.exists():
        site_packages = Path(sys.prefix) / "Lib" / "site-packages"
    packages = {}
    for package_name in ["numpy", "PIL", "pandas", "openpyxl", "rasterio", "geopandas", "shapely", "pyproj", "pyvista", "vtk"]:
        try:
            __import__(package_name)
            packages[package_name] = True
        except Exception:
            packages[package_name] = False
    return {
        "ok": True,
        "appName": APP_NAME_KO,
        "appNameEn": APP_NAME_EN,
        "version": VERSION,
        "root": str(ROOT),
        "uiExists": (ROOT / "ui" / "index.html").exists(),
        "logs": str(LOG_DIR),
        "data": str(DATA_DIR),
        "cacheTerrain": str(CACHE_TERRAIN_DIR),
        "export": str(EXPORT_DIR),
        "python": sys.version,
        "port": port,
        "supportedExtensions": sorted(SUPPORTED_EXTENSIONS),
        "limitedExtensions": sorted(LIMITED_EXTENSIONS),
        "packages": packages,
    }


class UiServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


class RockfallRequestHandler(http.server.SimpleHTTPRequestHandler):
    server_version = "Rockfall3DBackend/1.0"

    def __init__(self, *args, directory: str | None = None, server_port: int | None = None, **kwargs):
        self.server_port = server_port
        super().__init__(*args, directory=directory or str(ROOT), **kwargs)

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path in {"/api/health", "/api/status"}:
            self._send_json(health_payload(self.server_port))
            return
        if parsed.path == "/":
            self.send_response(302)
            self.send_header("Location", "/ui/index.html")
            self.end_headers()
            return
        return super().do_GET()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        try:
            if parsed.path == "/api/terrain-preview-path":
                payload = self._read_json()
                preview = terrain_preview_from_path(
                    payload.get("path", ""),
                    int(payload.get("maxDim", DEFAULT_PREVIEW_DIM)),
                    bool(payload.get("includeAnalysis", True)),
                )
                self._send_json(preview)
                return
            if parsed.path == "/api/select-terrain-file":
                payload = self._read_json()
                preview = terrain_preview_from_file_dialog(
                    int(payload.get("maxDim", DEFAULT_PREVIEW_DIM)),
                    bool(payload.get("includeAnalysis", True)),
                )
                self._send_json(preview)
                return
            if parsed.path == "/api/terrain-preview-upload":
                length = int(self.headers.get("Content-Length", "0"))
                if length > MAX_UPLOAD_BYTES:
                    raise ValueError(f"대용량 지형자료는 파일 경로 입력으로 불러오세요. 브라우저 업로드 제한은 {MAX_UPLOAD_BYTES // (1024 * 1024)}MB입니다.")
                body = self.rfile.read(length)
                filename, data = _extract_multipart_file(body, self.headers.get("Content-Type", ""))
                preview = terrain_preview_from_bytes(data, filename, DEFAULT_PREVIEW_DIM, include_analysis=True)
                self._send_json(preview)
                return
            if parsed.path == "/api/init-project":
                payload = self._read_json()
                self._send_json(init_project_structure(str(payload.get("projectName", "Rockfall3D_Project"))))
                return
            if parsed.path == "/api/shutdown":
                self._send_json({"ok": True, "message": "서버를 종료합니다."})
                threading.Thread(target=self.server.shutdown, daemon=True).start()
                return
            self.send_error(404, "Unknown API endpoint")
        except Exception as exc:
            log_exception(f"API error {parsed.path}", exc)
            self._send_json({"ok": False, "error": str(exc), "log": str(LOG_DIR / "backend_error.log")}, status=400)

    def _read_json(self) -> dict[str, object]:
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length)
        return json.loads(body.decode("utf-8")) if body else {}

    def _send_json(self, payload: dict[str, object], status: int = 200) -> None:
        data = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, format: str, *args) -> None:
        logging.info("HTTP " + format, *args)


def _extract_multipart_file(body: bytes, content_type: str) -> tuple[str, bytes]:
    boundary_marker = "boundary="
    if boundary_marker not in content_type:
        raise ValueError("multipart boundary가 없습니다.")
    boundary = content_type.split(boundary_marker, 1)[1].strip().strip('"')
    delimiter = ("--" + boundary).encode()
    for part in body.split(delimiter):
        if b"Content-Disposition" not in part:
            continue
        header, _, payload = part.partition(b"\r\n\r\n")
        if not payload:
            continue
        filename = "terrain.tif"
        header_text = header.decode("utf-8", errors="ignore")
        for token in header_text.split(";"):
            token = token.strip()
            if token.startswith("filename="):
                filename = Path(token.split("=", 1)[1].strip('"')).name or filename
                break
        payload = payload.rstrip(b"\r\n-")
        return filename, payload
    raise ValueError("업로드 파일을 찾지 못했습니다.")


# -----------------------------------------------------------------------------
# Main
# -----------------------------------------------------------------------------


def main() -> None:
    start_time = time.perf_counter()
    port = find_port()
    url = f"http://127.0.0.1:{port}/ui/index.html"
    logging.info("Starting %s at %s; root=%s", APP_NAME_EN, url, ROOT)

    def handler_factory(*args, **kwargs):
        return RockfallRequestHandler(*args, directory=str(ROOT), server_port=port, **kwargs)

    with UiServer(("127.0.0.1", port), handler_factory) as server:
        print("\n======================================================")
        print(f" [{APP_NAME_KO}] 소프트웨어가 준비되었습니다.")
        print(f" 분석 화면 주소: {url}")
        print(f" 실행 폴더: {ROOT}")
        print("======================================================\n")
        print("브라우저가 자동으로 열리지 않으면 위 주소를 복사해서 붙여넣으세요.")
        print("서버를 종료하려면 이 창을 닫거나 Ctrl+C를 누르세요.\n")
        print(f"[상태] 서버 준비 완료: {time.perf_counter() - start_time:.2f}초")

        try:
            if os.environ.get("ROCKFALL_NO_BROWSER") != "1":
                print("[상태] 브라우저를 실행합니다...")
                webbrowser.open(url, new=2)
        except Exception as exc:
            log_exception("browser open failed", exc)
            print(f"[알림] 브라우저 자동 실행 실패: {exc}")

        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n프로그램을 종료합니다.")
        finally:
            logging.info("Server stopped")


if __name__ == "__main__":
    main()
