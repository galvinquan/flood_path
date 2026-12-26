
"""Lớp trung gian giữa JSON API và thuật toán A*."""

from pathlib import Path

from weighted_astar import weighted_a_star, compare, build_test_graph
from osm_adapter import load_osm_graph, nearest_node
import math

def haversine_m(lat1, lon1, lat2, lon2):
    """Khoảng cách địa lý giữa hai tọa độ, đơn vị mét."""
    earth_radius = 6_371_000

    p1 = math.radians(lat1)
    p2 = math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)

    a = (
        math.sin(dp / 2) ** 2
        + math.cos(p1) * math.cos(p2)
        * math.sin(dl / 2) ** 2
    )

    return 2 * earth_radius * math.asin(
        min(1.0, math.sqrt(a))
    )


# Cache trung điểm cạnh đường OSM để tránh tính lại mỗi request.
_EDGE_MIDPOINTS = None


def get_edge_midpoints(graph, network):
    global _EDGE_MIDPOINTS

    if _EDGE_MIDPOINTS is None:
        edges = []
        seen = set()

        for u, neighbors in graph.adj.items():
            for v in neighbors:
                if u == v:
                    continue

                # Gộp hai chiều của cùng một cặp node.
                key = tuple(sorted((str(u), str(v))))
                if key in seen:
                    continue
                seen.add(key)

                node_u = network.nodes[u]
                node_v = network.nodes[v]

                mid_lat = (
                    float(node_u["y"]) + float(node_v["y"])
                ) / 2
                mid_lon = (
                    float(node_u["x"]) + float(node_v["x"])
                ) / 2

                edges.append((u, v, mid_lat, mid_lon))

        _EDGE_MIDPOINTS = edges

    return _EDGE_MIDPOINTS



def apply_flood_points(graph, network, flood_points, radius_m=250):
    """
    Gán đặc trưng ngập cho từng cạnh OSM.

    Mỗi điểm ngập gồm:
    - coords: [lat, lon]
    - depth_mm: độ sâu ban đầu, mm
    - rate_cm_min: tốc độ thay đổi mực nước, cm/phút
      Âm: nước rút; 0: ổn định; dương: nước dâng.

    Nếu nhiều điểm ảnh hưởng cùng một cạnh:
    - Lưu tất cả đặc trưng để ML đánh giá.
    - Flood ban đầu lấy độ sâu lớn nhất để giữ kiểm tra an toàn.
    """
    graph.flood.clear()

    if hasattr(graph, "risk_features"):
        graph.risk_features.clear()

    valid_points = []

    for point in flood_points or []:
        try:
            lat, lon = map(float, point["coords"])
            depth_mm = float(point.get("depth_mm", 0))
            rate_cm_min = float(point.get("rate_cm_min", 0))
            point_radius = float(point.get("radius_m", radius_m))

            if depth_mm <= 0 or point_radius <= 0:
                continue

            valid_points.append({
                "lat": lat,
                "lon": lon,
                "depth_mm": depth_mm,
                "rate_cm_min": rate_cm_min,
                "radius_m": point_radius,
            })

        except (KeyError, TypeError, ValueError):
            continue

    if not valid_points:
        return

    edges = get_edge_midpoints(graph, network)

    for u, v, mid_lat, mid_lon in edges:
        edge_features = []
        max_initial_water_mm = 0.0

        node_u = network.nodes[u]
        node_v = network.nodes[v]

        road_length_m = haversine_m(
            float(node_u["y"]),
            float(node_u["x"]),
            float(node_v["y"]),
            float(node_v["x"]),
        )

        for point in valid_points:
            flood_lat = point["lat"]
            flood_lon = point["lon"]
            depth_mm = point["depth_mm"]
            rate_cm_min = point["rate_cm_min"]
            point_radius = point["radius_m"]

            lat_margin = point_radius / 111_320
            cos_lat = max(
                abs(math.cos(math.radians(flood_lat))),
                0.01,
            )
            lon_margin = point_radius / (111_320 * cos_lat)

            if abs(mid_lat - flood_lat) > lat_margin:
                continue

            if abs(mid_lon - flood_lon) > lon_margin:
                continue

            distance = haversine_m(
                flood_lat,
                flood_lon,
                mid_lat,
                mid_lon,
            )

            if distance >= point_radius:
                continue

            spread_factor = max(
                0.0,
                1 - distance / point_radius,
            )

            local_water_mm = depth_mm * spread_factor

            if local_water_mm <= 0:
                continue

            max_initial_water_mm = max(
                max_initial_water_mm,
                local_water_mm,
            )

            edge_features.append({
                "initial_depth_cm": depth_mm / 10,
                "rate_cm_min": rate_cm_min,
                "distance_m": distance,
                "radius_m": point_radius,
                "road_length_m": road_length_m,
            })

        if edge_features:
            graph.set_flood(
                u,
                v,
                [(0, max_initial_water_mm)],
            )

            graph.set_risk_features(
                u,
                v,
                edge_features,
            )


# Cache graph OSM để không phải đọc file GraphML mỗi lần tìm đường.
_OSM_GRAPH = None
_OSM_NETWORK = None


def get_osm_graph():
    global _OSM_GRAPH, _OSM_NETWORK

    if _OSM_GRAPH is None:
        graph_path = Path(__file__).with_name("hanoi_full.graphml")
        _OSM_GRAPH, _OSM_NETWORK = load_osm_graph(str(graph_path))

    return _OSM_GRAPH, _OSM_NETWORK


def add_path_coordinates(result, network):
    """Bổ sung tọa độ địa lý để frontend vẽ tuyến đường."""
    path_raw = result.get("path_raw", [])

    result["path_coords"] = [
        {
            "lat": network.nodes[node]["y"],
            "lon": network.nodes[node]["x"],
        }
        for node in path_raw
    ]

    result.pop("path_raw", None)
    return result


def solve_request(payload, graph=None):
    # Có start_coords và goal_coords: tìm đường trên graph OSM.
    if "start_coords" in payload and "goal_coords" in payload:
        g, network = get_osm_graph()
        flood_points = payload.get("flood_points")

        # Tương thích với frontend cũ nếu chưa gửi danh sách điểm.
        if flood_points is None:
            old_coords = payload.get("flood_coords")
            old_depth = float(payload.get("flood_depth_mm", 0))

            flood_points = (
                [{"coords": old_coords, "depth_mm": old_depth}]
                if old_coords and old_depth > 0
                else []
            )

        apply_flood_points(g, network, flood_points)

        start_lat, start_lon = payload["start_coords"]
        goal_lat, goal_lon = payload["goal_coords"]

        s = nearest_node(network, start_lat, start_lon)
        e = nearest_node(network, goal_lat, goal_lon)

        kw = dict(
            vehicle=payload["vehicle"],
            w=payload.get("w", 1.0),
            start_time=payload.get("start_time", 0.0),
            mode=payload.get("mode", "tradeoff"),
            record_steps=payload.get("record_steps", False),
        )

        if payload.get("compare"):
            result = compare(
                g, s, e, payload["vehicle"],
                payload.get("w", 2.0),
                start_time=kw["start_time"],
                mode=kw["mode"],
                record_steps=False,
            )

            for key in ("astar", "weighted"):
                add_path_coordinates(result[key], network)

            return result

        result = weighted_a_star(g, s, e, **kw)
        return add_path_coordinates(result, network)

    # Giữ tương thích với API và test graph 5x5 hiện tại.
    g = graph if graph is not None else build_test_graph()

    kw = dict(
        vehicle=payload["vehicle"],
        w=payload.get("w", 1.0),
        start_time=payload.get("start_time", 0.0),
        mode=payload.get("mode", "tradeoff"),
        record_steps=payload.get("record_steps", False),
    )

    s, e = tuple(payload["start"]), tuple(payload["goal"])

    if payload.get("compare"):
        result = compare(
            g, s, e, payload["vehicle"],
            payload.get("w", 2.0),
            start_time=kw["start_time"],
            mode=kw["mode"],
            record_steps=False,
        )

        for key in ("astar", "weighted"):
            result[key].pop("path_raw", None)

        return result

    result = weighted_a_star(g, s, e, **kw)
    result.pop("path_raw", None)
    return result
