
from pathlib import Path
import time

import osmnx as ox
import networkx as nx
from shapely.geometry import box, Polygon, MultiPolygon

BASE = Path(__file__).parent
TILE_DIR = BASE / "hanoi_tiles"
OUTPUT = BASE / "hanoi_full.graphml"

TILE_DIR.mkdir(exist_ok=True)

ox.settings.timeout = 180
ox.settings.log_console = True

print("Dang lay ranh gioi Ha Noi...")
place = ox.geocode_to_gdf("Hanoi, Vietnam")
boundary = place.geometry.union_all()
min_lon, min_lat, max_lon, max_lat = boundary.bounds

# Chia thanh cac o nho, moi o khoang 0.2 do
STEP = 0.2
OVERLAP = 0.02

combined = nx.MultiDiGraph()
success = 0
failed = []

row = 0
south = min_lat

while south < max_lat:
    north = min(south + STEP, max_lat)
    col = 0
    west = min_lon

    while west < max_lon:
        east = min(west + STEP, max_lon)
        tile_file = TILE_DIR / f"tile_{row}_{col}.graphml"

        # Neu tile da tai thanh cong thi bo qua
        if tile_file.exists():
            print(f"[DA CO] {tile_file.name}")
            tile_graph = ox.load_graphml(tile_file)
            combined = nx.compose(combined, tile_graph)
            success += 1
            west += STEP
            col += 1
            continue

        # Mo rong nhe vung truy van de tranh dut duong
        query_box = box(
            max(min_lon, west - OVERLAP),
            max(min_lat, south - OVERLAP),
            min(max_lon, east + OVERLAP),
            min(max_lat, north + OVERLAP),
        )

        area = boundary.intersection(query_box)

        if area.is_empty:
            west += STEP
            col += 1
            continue

        polygons = (
            list(area.geoms)
            if isinstance(area, MultiPolygon)
            else [area]
        )
        polygons = [p for p in polygons if isinstance(p, Polygon)]

        if not polygons:
            west += STEP
            col += 1
            continue

        try:
            print(f"\n[Tai] Hang {row}, o {col}...")

            tile_graph = nx.MultiDiGraph()

            for polygon in polygons:
                part = ox.graph_from_polygon(
                    polygon,
                    network_type="drive",
                    simplify=True,
                    retain_all=True,
                    truncate_by_edge=True,
                )
                tile_graph = nx.compose(tile_graph, part)

            if len(tile_graph.nodes) > 0:
                ox.save_graphml(tile_graph, tile_file)
                combined = nx.compose(combined, tile_graph)
                success += 1
                print(
                    f"[OK] {tile_file.name}: "
                    f"{len(tile_graph.nodes)} nut, "
                    f"{len(tile_graph.edges)} canh"
                )
            else:
                print(f"[RONG] {tile_file.name}")

        except Exception as exc:
            print(f"[LOI] {tile_file.name}: {exc}")
            failed.append((row, col))

        west += STEP
        col += 1

    south += STEP
    row += 1

    # Luu tam sau moi hang de tranh mat tien do
    if combined.number_of_nodes() > 0:
        ox.save_graphml(combined, OUTPUT)

print("\n===== KET QUA =====")
print("So o tai thanh cong:", success)
print("So nut:", combined.number_of_nodes())
print("So canh:", combined.number_of_edges())
print("O bi loi:", failed)

if failed:
    print(
        "Hay chay lai script. Cac o da luu se duoc bo qua, "
        "cac o loi se duoc thu tai lai."
    )
elif combined.number_of_nodes() > 0:
    ox.save_graphml(combined, OUTPUT)
    print("Da luu:", OUTPUT)
    print("HOAN TAT!")
else:
    print("Chua co du lieu. Kiem tra loi phia tren.")
