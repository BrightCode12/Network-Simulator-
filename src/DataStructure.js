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

class NetworkDevice {
	constructor(id, name, type) {
		this.id = id;
		this.name = name;
		this.type = type;
		this.status = "online";
		this.interfaces = [];
	}

	createInterfaces(count, { idPrefix, namePrefix, macPrefix, startAt = 0 }) {
		Array.from({ length: count }, (_, i) => {
			const num = i + startAt;
			this.addInterface(
				new networkInterface(
					`${this.id}-${idPrefix}-${num}`,
					`${namePrefix}${num}`,
					MacAddressGenerator.next(),
				),
			);
		});
	}

	addInterface(iface) {
		iface.deviceId = this.id;
		this.interfaces.push(iface);
		return this;
	}

	getInterfaceById(portId) {
		return this.interfaces.find((iface) => iface.id === portId);
	}
	getInterfaceByMac(mac) {
		return this.interfaces.find((iface) => iface.macAddress === mac);
	}
	getOtherActiveInterfaces(excludePortId, links = []) {
		return this.interfaces.filter((iface) => {
			const isConnected = links.some(
				(link) =>
					link.status === "up" &&
					(link.source.portId === iface.id ||
						link.target.portId === iface.id),
			);
			return (
				iface.id !== excludePortId &&
				iface.status === "up" &&
				isConnected
			);
		});
	}
}

class Computer extends NetworkDevice {
	constructor(id, name, os = "windows", niCount = 8) {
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
		this.portCount = portCount;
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

		this.createInterfaces(portCount, {
			idPrefix: "port",
			namePrefix: "Fa0/",
			startAt: 1,
		});
	}
}

class Router extends NetworkDevice {
	constructor(id, name, model = "Pw-Router") {
		super(id, name, "router");
		this.layer = 3;
		this.model = model;
		this.routingTable = [];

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

class networkInterface {
	constructor(id, name, macAddress, ipAddress = null, subnetMask = null) {
		this.id = id;
		this.name = name;
		this.macAddress = macAddress;
		this.IpAddress = ipAddress;
		this.SubnetMask = subnetMask;
		this.status = "up";
		this.LinkId = null;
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
