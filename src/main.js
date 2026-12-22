const workspace = document.querySelector(".workspace");
const cableLayer = document.getElementById("cable-layer");

cableLayer.setAttribute("stroke", "rgba(20, 20, 150, 0.33)");
cableLayer.style.pointerEvents = "none";

let activeCable = null;
let startDevice = null;

function getCoordinates(event) {
	const svgPoint = new DOMPoint(event.clientX, event.clientY);
	return svgPoint.matrixTransform(cableLayer.getScreenCTM().inverse());
}

function findDevice(e) {
    for (const el of e.composedPath()) {
        if (el instanceof Element && el.classList.contains("device")) {
            return el;
        }
    }
    return null;
}

workspace.addEventListener("pointerdown", (e) => {
	const device = findDevice(e);
    if (!device) return;
    
    e.preventDefault();

    startDevice = device;

    const { x, y } = getCoordinates(e);
    
	activeCable = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"line",
	);
	activeCable.setAttribute("x1", x);
	activeCable.setAttribute("y1", y);
	activeCable.setAttribute("x2", x);
	activeCable.setAttribute("y2", y);
	activeCable.classList.add("cable");
	cableLayer.appendChild(activeCable);
});

window.addEventListener("pointermove", (e) => {
	if (!activeCable) return;
	const { x, y } = getCoordinates(e);
	activeCable.setAttribute("x2", x);
	activeCable.setAttribute("y2", y);
});

window.addEventListener("pointerup", (e) => {
	if (!activeCable) return;

    const targetDevice = findDevice(e);
    
	if (!targetDevice || targetDevice === startDevice) {
		activeCable.remove();
	}

    activeCable = null;
    startDevice = null;
});
