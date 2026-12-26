
import osmnx as ox

from weighted_astar import Graph


def load_osm_graph(path="hanoi_test.graphml"):
    # Graph goc: giu toa do kinh do, vi do de tim node gan nhat
    G = ox.load_graphml(path)

    # Chuyen sang he toa do phang, don vi met
    G_projected = ox.project_graph(G)

    # Luu toa do node theo (x, y), don vi met
    coords = {
        node: (data["x"], data["y"])
        for node, data in G_projected.nodes(data=True)
    }

    # Tao Graph tuong thich voi thuat toan cua nhom
    graph = Graph(coords=coords)

    # Them canh CO HUONG, khong tu dong them chieu nguoc
    # Neu co nhieu canh giua cung cap node, tam thoi giu canh ngan nhat
    for u, v, key, data in G_projected.edges(
        keys=True, data=True
    ):
        distance = float(data["length"])

        neighbors = graph.adj.setdefault(u, {})

        if v not in neighbors or distance < neighbors[v]:
            neighbors[v] = distance

    return graph, G


def nearest_node(G, latitude, longitude):
    # OSMnx nhan X = longitude, Y = latitude
    return ox.distance.nearest_nodes(
        G,
        X=longitude,
        Y=latitude,
    )
