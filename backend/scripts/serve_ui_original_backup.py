from __future__ import annotations

import http.server
import io
import json
import math
import os
import socket
import socketserver
import sys
import tempfile
import threading
import webbrowser
from pathlib import Path
from urllib.parse import urlparse


MAX_UPLOAD_BYTES = 250 * 1024 * 1024
DEFAULT_PREVIEW_DIM = 1600


TERRAIN_FILE_TYPES = [
    ("3D 지형 데이터", "*.tif *.tiff *.geotiff *.dem *.dtm *.dsm *.obj *.ply *.stl *.las *.laz *.xyz *.csv *.txt *.asc *.dxf *.shp *.gpkg *.xlsx *.xls"),
    ("GeoTIFF DEM", "*.tif *.tiff *.geotiff"),
    ("3D mesh", "*.obj *.ply *.stl"),
    ("Point cloud", "*.las *.laz *.xyz *.csv *.txt"),
    ("GIS vector", "*.shp *.gpkg *.dxf"),
    ("Excel", "*.xlsx *.xls"),
    ("All files", "*.*"),
]


def find_port(start: int = 8766) -> int:
    for port in [8766, 8000, 8080, 9000, 8888]: # 흔히 쓰이는 포트 우선 시도
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    for port in range(start, start + 100):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
            try:
                sock.bind(("127.0.0.1", port))
                return port
            except OSError:
                continue
    raise RuntimeError("사용 가능한 네트워크 포트를 찾을 수 없습니다. 방화벽 설정을 확인해 주세요.")


def terrain_preview_from_path(path: str | Path, max_dim: int = DEFAULT_PREVIEW_DIM) -> dict[str, object]:
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(f"파일을 찾을 수 없습니다: {path}")
    if not path.is_file():
        raise ValueError(f"파일 경로가 아닙니다: {path}")
    return _terrain_preview_from_bytes_or_path(path, max_dim=max_dim)


def terrain_preview_from_file_dialog(max_dim: int = DEFAULT_PREVIEW_DIM) -> dict[str, object]:
    try:
        import tkinter as tk
        from tkinter import filedialog
    except Exception as exc:
        raise RuntimeError(f"Windows 파일 선택창을 열 수 없습니다: {exc}") from exc

    root = tk.Tk()
    root.withdraw()
    root.attributes("-topmost", True)
    try:
        filename = filedialog.askopenfilename(
            title="3D 지형 데이터 불러오기",
            filetypes=TERRAIN_FILE_TYPES,
        )
    finally:
        root.destroy()

    if not filename:
        return {"ok": False, "cancelled": True, "error": "파일 선택이 취소되었습니다."}
    return terrain_preview_from_path(filename, max_dim=max_dim)


def terrain_preview_from_bytes(data: bytes, filename: str, max_dim: int = DEFAULT_PREVIEW_DIM) -> dict[str, object]:
    with tempfile.NamedTemporaryFile(suffix=Path(filename).suffix or ".tif", delete=False) as handle:
        handle.write(data)
        temp_path = Path(handle.name)
    try:
        preview = _terrain_preview_from_bytes_or_path(temp_path, max_dim=max_dim)
        preview["name"] = filename
        return preview
    finally:
        try:
            temp_path.unlink()
        except OSError:
            pass


def _terrain_preview_from_bytes_or_path(path: Path, max_dim: int) -> dict[str, object]:
    try:
        return _preview_with_rasterio(path, max_dim=max_dim)
    except Exception as rasterio_error:
        try:
            return _preview_with_pillow(path, max_dim=max_dim, fallback_error=rasterio_error)
        except Exception as pillow_error:
            raise RuntimeError(
                f"DEM을 읽지 못했습니다. rasterio 오류: {rasterio_error}; Pillow 오류: {pillow_error}"
            ) from pillow_error


def _preview_with_rasterio(path: Path, max_dim: int) -> dict[str, object]:
    import numpy as np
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
        cell_x = abs(float(transform.a))
        cell_y = abs(float(transform.e))
        crs_text = dataset.crs.to_string() if dataset.crs else None
        origin_x = float(transform.c)
        origin_y = float(transform.f)
        return _preview_payload(
            path=path,
            array=array,
            original_width=dataset.width,
            original_height=dataset.height,
            cell_x=cell_x,
            cell_y=cell_y,
            origin_x=origin_x,
            origin_y=origin_y,
            crs_text=crs_text,
            nodata=nodata,
            reader="rasterio",
            scale=scale,
        )


def _preview_with_pillow(path: Path, max_dim: int, fallback_error: Exception | None = None) -> dict[str, object]:
    import numpy as np
    from PIL import Image

    Image.MAX_IMAGE_PIXELS = None
    image = Image.open(path)
    original_width, original_height = image.size
    scale = max(1, math.ceil(max(original_width, original_height) / max_dim))
    image_small = image.reduce(scale)
    array = np.asarray(image_small, dtype=float)
    if array.ndim == 3:
        array = array[:, :, 0]

    tags = image.tag_v2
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
    reader = "pillow_preview"
    if fallback_error:
        reader += "_no_rasterio"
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
        reader=reader,
        scale=scale,
    )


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
    array,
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
) -> dict[str, object]:
    import numpy as np

    finite = np.isfinite(array)
    if not np.any(finite):
        raise ValueError("표시 가능한 고도값이 없습니다.")
    min_elevation = float(np.nanmin(array))
    max_elevation = float(np.nanmax(array))
    values = [
        [None if not np.isfinite(value) else round(float(value), 3) for value in row]
        for row in array.tolist()
    ]
    width_m = float(original_width * cell_x)
    height_m = float(original_height * cell_y)
    nodata_ratio = 1.0 - float(np.count_nonzero(finite)) / float(array.size)
    return {
        "ok": True,
        "name": path.name,
        "path": str(path),
        "reader": reader,
        "originalWidth": int(original_width),
        "originalHeight": int(original_height),
        "displayWidth": int(array.shape[1]),
        "displayHeight": int(array.shape[0]),
        "downsampleFactor": int(scale),
        "cellSizeX": float(cell_x),
        "cellSizeY": float(cell_y),
        "originX": float(origin_x),
        "originY": float(origin_y),
        "crs": crs_text,
        "nodata": nodata,
        "nodataRatio": nodata_ratio,
        "minElevation": min_elevation,
        "maxElevation": max_elevation,
        "bounds": {
            "minX": 0.0,
            "maxX": width_m,
            "minY": 0.0,
            "maxY": height_m,
        },
        "values": values,
    }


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
                filename = token.split("=", 1)[1].strip('"') or filename
                break
        payload = payload.rstrip(b"\r\n-")
        return filename, payload
    raise ValueError("업로드 파일을 찾지 못했습니다.")


class UiServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def main() -> None:
    script_path = Path(__file__).resolve()
    if (script_path.parents[1] / "ui").exists():
        root = script_path.parents[1]
    elif len(script_path.parents) > 2 and (script_path.parents[2] / "ui").exists():
        root = script_path.parents[2]
    else:
        root = script_path.parents[1]
    port = find_port()

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)

        def do_POST(self) -> None:
            parsed = urlparse(self.path)
            try:
                if parsed.path == "/api/terrain-preview-path":
                    payload = self._read_json()
                    preview = terrain_preview_from_path(payload.get("path", ""), int(payload.get("maxDim", DEFAULT_PREVIEW_DIM)))
                    self._send_json(preview)
                    return
                if parsed.path == "/api/select-terrain-file":
                    payload = self._read_json()
                    preview = terrain_preview_from_file_dialog(int(payload.get("maxDim", DEFAULT_PREVIEW_DIM)))
                    self._send_json(preview)
                    return
                if parsed.path == "/api/terrain-preview-upload":
                    length = int(self.headers.get("Content-Length", "0"))
                    if length > MAX_UPLOAD_BYTES:
                        raise ValueError("대용량 DEM은 파일 경로 입력으로 불러오세요. 브라우저 업로드 제한은 250MB입니다.")
                    body = self.rfile.read(length)
                    filename, data = _extract_multipart_file(body, self.headers.get("Content-Type", ""))
                    preview = terrain_preview_from_bytes(data, filename, DEFAULT_PREVIEW_DIM)
                    self._send_json(preview)
                    return
                if parsed.path == "/api/shutdown":
                    self._send_json({"ok": True, "message": "서버를 종료합니다."})
                    threading.Thread(target=self.server.shutdown, daemon=True).start()
                    return
                self.send_error(404, "Unknown API endpoint")
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)

        def _read_json(self) -> dict[str, object]:
            length = int(self.headers.get("Content-Length", "0"))
            body = self.rfile.read(length)
            return json.loads(body.decode("utf-8")) if body else {}

        def _send_json(self, payload: dict[str, object], status: int = 200) -> None:
            data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def end_headers(self) -> None:
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def log_message(self, format: str, *args) -> None:
            return

    url = f"http://127.0.0.1:{port}/ui/index.html"
    print(f"\n======================================================")
    print(f" [낙석궤적3D분석] 소프트웨어가 준비되었습니다.")
    print(f" 분석 화면 주소: {url}")
    print(f"======================================================\n")
    print("브라우저가 자동으로 열리지 않으면 위의 주소를 복사해서 붙여넣으세요.")
    print("서버를 종료하려면 이 창을 닫거나 Ctrl+C를 누르세요.\n")
    
    try:
        if os.environ.get("ROCKFALL_NO_BROWSER") != "1":
            print("[상태] 브라우저를 실행합니다...")
            webbrowser.open(url)
    except Exception as e:
        print(f"[알림] 브라우저 자동 실행 실패: {e}")

    with UiServer(("127.0.0.1", port), Handler) as server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n프로그램을 종료합니다.")
            sys.exit(0)


if __name__ == "__main__":
    main()
