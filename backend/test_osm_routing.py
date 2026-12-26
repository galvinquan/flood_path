
from osm_adapter import load_osm_graph, nearest_node
from weighted_astar import weighted_a_star

graph, G = load_osm_graph("hanoi_test.graphml")

# Diem dau: gan phia bac ho Hoan Kiem
start = nearest_node(G, 21.0314, 105.8510)

# Diem dich: gan phia dong ho Hoan Kiem
goal = nearest_node(G, 21.0285, 105.8542)

print("Start node:", start)
print("Goal node:", goal)
print("So node:", len(graph.coords))
print(
    "So canh co huong:",
    sum(len(neighbors) for neighbors in graph.adj.values())
)

result = weighted_a_star(
    graph,
    start,
    goal,
    vehicle="motorbike",
    w=1.0,
)

print("\n--- ROUTE RESULT ---")
print("Found:", result["found"])
print("Cost:", result["cost"])
print("Nodes expanded:", result["nodes_expanded"])
print("Path:", result["path"])
