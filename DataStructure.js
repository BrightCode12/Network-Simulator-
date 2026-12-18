class NetworkDevice {
    constructor(id, name, type) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.ports = [];
        this.status = online;
    }
}

class Computer  extends NetworkDevice{
    constructor(id, name, os = "windows") {
        super(id, name, "computer")
        this.os = os;
        this.defaultGateway = null;
        this.dnsServer = [];
        this.macAddress = [];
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
	constructor(id, name, isManaged = true) {
		super(id, name, "switch");
		this.layer = 2;
        this.isManaged = isManaged;
        this.macAddressTable = {};
        this.vlans = [{id:1, name: 'default'}]
	}
}

class Router extends NetworkDevice {
    constructor(id, name, model = "Pw-Router") {
        super(id, name, "router");
        this.layer = 3;
        this.model = model;
        this.routingTable = [];
    }
}

class link {
    constructor(id, sourceDeviceId, sourcePortId, targetDeviceId, targetPortId, bandwidthMbps = 1000) {
        this.id = id;
        this.source = { deviceId: sourceDeviceId, portId: sourcePortId };
        this.target = { deviceId: targetDeviceId, portId: targetPortId };
        this.medium - 'ethernet'; 
        this.bandwidthMbps = bandwidthMbps
        this.latencyMs = 1
        this.status = 'up'
    }
}