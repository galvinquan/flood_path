
import osmnx as ox

G = ox.io.load_graphml("hanoi_test.graphml")

print("Graph type:", type(G))
print("Directed:", G.is_directed())
print("Number of nodes:", len(G.nodes))
print("Number of edges:", len(G.edges))

print("\n--- Sample nodes ---")
for node_id, data in list(G.nodes(data=True))[:3]:
    print("Node ID:", node_id)
    print("Data:", data)
    print()

print("--- Sample edges ---")
for u, v, data in list(G.edges(data=True))[:3]:
    print("From:", u, "To:", v)
    print("Length (m):", data.get("length"))
    print("Road name:", data.get("name"))
    print("Highway type:", data.get("highway"))
    print()
