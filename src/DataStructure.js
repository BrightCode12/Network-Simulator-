class MacAddressGenerator {
	static MAX_COUNTER = 0xffffffffff;
	static counter = 1;

	static next() {
		if (this.counter > this.MAX_COUNTER) {
			throw new Error("MAC address pool exhausted.");
		}
		const hex = (this.counter++).toString(16).padStart(10, "0");
		const octets = hex.match(/.{2}/g);
		return `02:${octets.join(":")}`;
	}

	static sync(existingMacs = []) {
		for (const mac of existingMacs) {
			if (
				typeof mac === "string" &&
				mac.toLowerCase().startsWith("02:")
			) {
				const numericValue = parseInt(
					mac.slice(3).replace(/:/g, ""),
					16,
				);
				if (
					!Number.isNaN(numericValue) &&
					numericValue >= this.counter
				) {
					this.counter = numericValue + 1;
				}
			}
		}
	}

	static reset() {
		this.counter = 1;
	}
}

class Port {
	constructor(id, name) {
		this.id = id;
		this.name = name;
		this.deviceId = null;
		this.status = "up"; // Layer 1 physical state: "up" | "down"
	}
}

class SwitchPort extends Port {
	constructor(id, name, vlanId = 1, mode = "access") {
		super(id, name);
		this.vlanId = vlanId;
		this.mode = mode; // "access" | "trunk"
	}
}

class networkInterface {
	constructor(
		id,
		name,
		macAddress,
		portId = null,
		ipAddress = null,
		subnetMask = null,
	) {
		this.id = id;
		this.name = name;
		this.deviceId = null;
		this.portId = portId;
		this.macAddress = macAddress;
		this.IpAddress = ipAddress;
		this.SubnetMask = subnetMask;
		this.status = "up";
	}
}

class NetworkDevice {
	constructor(id, name, type) {
		this.id = id;
		this.name = name;
		this.type = type;
		this.status = "online";
		this.ports = [];
		this.interfaces = [];
	}

	get portCount() {
		return this.ports.length;
	}

	get interfaceCount() {
		return this.interfaces.length;
	}

	_validateCount(count) {
		if (!Number.isInteger(count) || count < 0) {
			throw new Error(
				`Count must be a non-negative integer, received: ${count}`,
			);
		}
	}

	createPorts(
		count,
		{
			idPrefix = "port",
			namePrefix = "Port",
			startAt = 1,
			PortClass = Port,
		} = {},
	) {
		this._validateCount(count);
		for (let i = 0; i < count; i++) {
			const num = i + startAt;
			this.addPort(
				new PortClass(
					`${this.id}-${idPrefix}-${num}`,
					`${namePrefix}${num}`,
				),
			);
		}
	}

	addPort(port) {
		if (this.getPortById(port.id)) {
			throw new Error(
				`Port ${port.id} already exists on device ${this.id}.`,
			);
		}
		port.deviceId = this.id;
		this.ports.push(port);
		return this;
	}

	removePort(portId) {
		const index = this.ports.findIndex((p) => p.id === portId);
		if (index === -1) return false;

		// Prevent dangling port references on any bound interface
		for (const iface of this.interfaces) {
			if (iface.portId === portId) {
				iface.portId = null;
				iface.status = "down";
			}
		}

		this.ports.splice(index, 1);
		return true;
	}

	createInterfaces(
		count,
		{ idPrefix, namePrefix, startAt = 0, createBackingPorts = true },
	) {
		this._validateCount(count);
		for (let i = 0; i < count; i++) {
			const num = i + startAt;
			const ifaceId = `${this.id}-${idPrefix}-${num}`;
			const ifaceName = `${namePrefix}${num}`;
			let portId = null;

			if (createBackingPorts) {
				const port = new Port(`${this.id}-port-${num}`, `Port${num}`);
				this.addPort(port);
				portId = port.id;
			}

			this.addInterface(
				new networkInterface(
					ifaceId,
					ifaceName,
					MacAddressGenerator.next(),
					portId,
				),
			);
		}
	}

	addInterface(iface) {
		if (this.getInterfaceById(iface.id)) {
			throw new Error(
				`Interface ${iface.id} already exists on device ${this.id}.`,
			);
		}
		if (iface.portId !== null && !this.getPortById(iface.portId)) {
			throw new Error(
				`Cannot bind interface ${iface.id} to missing or foreign port ${iface.portId} on device ${this.id}.`,
			);
		}

		iface.deviceId = this.id;
		this.interfaces.push(iface);
		return this;
	}

	getPortById(portId) {
		return this.ports.find((port) => port.id === portId);
	}
	getInterfaceById(ifaceId) {
		return this.interfaces.find((iface) => iface.id === ifaceId);
	}
	getInterfaceByPortId(portId) {
		return this.interfaces.find((iface) => iface.portId === portId);
	}
	getInterfaceByMac(mac) {
		return this.interfaces.find((iface) => iface.macAddress === mac);
	}

	isPortOperational(portId) {
		if (this.status !== "online") return false;
		const port = this.getPortById(portId);
		return Boolean(port && port.status === "up");
	}

	isInterfaceOperational(ifaceId) {
		if (this.status !== "online") return false;
		const iface = this.getInterfaceById(ifaceId);
		if (!iface || iface.status !== "up") return false;
		if (iface.portId !== null && !this.isPortOperational(iface.portId)) {
			return false;
		}
		return true;
	}

	getOtherActivePorts(excludePortId, links = []) {
		if (this.status !== "online") return [];
		return this.ports.filter((port) => {
			if (port.id === excludePortId || port.status !== "up") return false;
			return links.some(
				(link) =>
					link.status === "up" &&
					((link.source.deviceId === this.id && link.source.portId === port.id) ||
						(link.target.deviceId === this.id && link.target.portId === port.id)),
			);
		});
	}
}

class Computer extends NetworkDevice {
	constructor(id, name, os = "windows", niCount = 1) {
		super(id, name, "computer");
		this.os = os;
		this.defaultGateway = null;
		this.dnsServer = [];
		this.niCount = niCount;
		this.arpTable = {};

		this.createInterfaces(niCount, {
			idPrefix: "nic",
			namePrefix: "eth",
			startAt: 0,
		});
	}
}

class Hub extends NetworkDevice {
	constructor(id, name, portCount = 4) {
		super(id, name, "hub");
		this.layer = 1;
	
		this.createPorts(portCount, {
			idPrefix: "port",
			namePrefix: "port",
			startAt: 1,
		});
	}
}

class Switch extends NetworkDevice {
	constructor(id, name, isManaged = true, portCount = 4) {
		super(id, name, "switch");
		this.layer = 2;
		this.isManaged = isManaged;
		this.macAddressTable = {};
		this.vlans = [{ id: 1, name: "default" }];
		this.portCount = portCount;

		this.createPorts(portCount, {
			idPrefix: "port",
			namePrefix: "Fa0/",
			startAt: 1,
			PortClass: SwitchPort,
		});
		if (isManaged) {
			this.addInterface(
				new networkInterface(
					`${this.id}-vlan-1`,
					"Vlan1",
					MacAddressGenerator.next(),
					null,
				),
			);
		}
	}
}

class Router extends NetworkDevice {
	constructor(id, name, model = "Pw-Router", interfaceCount = 2) {
		super(id, name, "router");
		this.layer = 3;
		this.model = model;
		this.routingTable = [];
		this.arpTable = {};
		
		this.createInterfaces(interfaceCount, {
			idPrefix: "if",
			namePrefix: "Gig0/",
			startAt: 0,
		});
	}
}

class link {
	constructor(
		id,
		sourceDeviceId,
		sourcePortId,
		targetDeviceId,
		targetPortId,
		bandwidthMbps = 1000,
	) {
		this.id = id;
		this.source = { deviceId: sourceDeviceId, portId: sourcePortId };
		this.target = { deviceId: targetDeviceId, portId: targetPortId };
		this.medium = "ethernet";
		this.bandwidthMbps = bandwidthMbps;
		this.latencyMs = 1;
		this.status = "up";
	}
}

class ipPacket {
	constructor(
		sourceIp,
		destinationIp,
		protocol = "ICMP",
		payload = "",
		ttl = 64,
	) {
		this.version = 4;
		this.sourceIpAddress = sourceIp;
		this.destinationIpAddress = destinationIp;
		this.protocol = protocol;
		this.payload = payload;
		this.ttl = ttl;
	}
}

class networkFrame {
	constructor(
		sourceMac,
		destinationMac,
		etherType = 0x0800,
		payLoad = null,
		vlanId = null,
	) {
		this.sourceMacAddress = sourceMac;
		this.destinationMacAddress = destinationMac;
		this.etherType = etherType;
		this.payload = payLoad;
		this.vlanId = vlanId;
	}
}
