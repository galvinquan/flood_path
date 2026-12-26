
import osmnx as ox

# Tọa độ gần hồ Hoàn Kiếm: (latitude, longitude)
center = (21.0285, 105.8542)

print("Dang tai du lieu duong pho...")

G = ox.graph.graph_from_point(
    center,
    dist=1500,
    network_type="drive",
    simplify=True,
)

print("Tai du lieu thanh cong!")
print("So nut:", len(G.nodes))
print("So canh:", len(G.edges))

# Luu do thi de su dung lai, khong can tai moi lan
ox.io.save_graphml(G, "hanoi_test.graphml")

print("Da luu vao hanoi_test.graphml")
