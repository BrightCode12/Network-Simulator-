class Graph {
	adjList;
	constructor() {
		this.adjList = new Map();
	}
	addNode(node) {
		this.adjList.has(node)
			? console.log("Node: This node is has been created already")
			: this.adjList.set(node, new Set());
	}
	addEdges(node1, node2) {
		if (!this.adjList.has(node1) || !this.adjList.has(node2)) {
			return "This node does not exit";
		}
		 if (node1 === node2) {
			return ("You can't connect the same device to each other");
		}

		this.adjList.get(node1).add(node2);
        this.adjList.get(node2).add(node1);
        return device;
    }
    
	getNeighbors(node) {
		return !this.adjList.has(node)
			? "Node does not exist"
			: this.adjList.get(node);
    }
    
	removeNode(node) {
		if (!this.adjList.has(node)) return false;

		for (let neighbor of this.adjList.get(node)) {
			this.adjList.get(neighbor).delete(node);
		}

		return this.adjList.delete(node);
	}
}

const device = new Graph();
device.addNode("Device-1");
device.addNode("Device-2");
device.addNode("Router-1");
device.addNode("Router-2");

device.addEdges("Device-2", "Router-2");
device.addEdges("Device-2", "Router-2");
device.addEdges("Device-1", "Router-1");



const has = device.adjList.has("Router-1");
const size = device.adjList.size;
const aHasB = device.adjList.get("Device-1").has("Router-1");

const Neighbor = device.getNeighbors("Device-1");

console.log(device.addEdges("Device-1", "Router-1"));
console.log(device);

