import * as THREE from "three";

const GROUND_Y = -3.2;
const CITY_CENTER_Z = -8;
const HIGH_BUILDING_COUNT = 128;
const QUALITY_COUNTS = { LOW: 64, MEDIUM: 96, HIGH: HIGH_BUILDING_COUNT };
const GRID = [-13, -8, -3, 3, 8, 13];
const ROAD_AXES = [-15.5, -10.5, -5.5, 0, 5.5, 10.5, 15.5];
const ROAD_WIDTH = 1.5;
const SIDEWALK_WIDTH = 0.22;
const ROAD_MARGIN = 0.12;
const ROAD_SURFACE_Y = GROUND_Y - 0.07;
const WATER_X = 13;
const WATER_WIDTH = 2.4;
const PARK_BLOCKS = [[-8, -3], [3, 8], [-13, 3], [8, -13], [0, -13]];
const HELICOPTER_ALTITUDE = 9.5;
const HELICOPTER_PATH_RADIUS_X = 15;
const HELICOPTER_PATH_RADIUS_Z = 13;
const HELICOPTER_PATH_CLEARANCE = 2.5;
const VEHICLE_COUNTS = { LOW: 16, MEDIUM: 24, HIGH: 32 };
const instanceTransform = new THREE.Object3D();

function seededRandom(seed) {
    let value = seed;
    return () => {
        value = (value * 16807) % 2147483647;
        return (value - 1) / 2147483646;
    };
}

function createFacadeTexture(seed, glass) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas textures are unavailable.");

    const random = seededRandom(seed);
    const colorCanvas = document.createElement("canvas");
    colorCanvas.width = canvas.width;
    colorCanvas.height = canvas.height;
    const colorContext = colorCanvas.getContext("2d");
    if (!colorContext) throw new Error("Canvas textures are unavailable.");
    colorContext.fillStyle = glass ? "#40535c" : "#596167";
    colorContext.fillRect(0, 0, canvas.width, canvas.height);
    colorContext.fillStyle = glass ? "rgba(183, 206, 210, .12)" : "rgba(222, 214, 196, .12)";
    for (let column = 0; column < 10; column++) {
        colorContext.fillRect(column * 26, 0, 2, canvas.height);
    }

    context.fillStyle = "#000";
    context.fillRect(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < 20; row++) {
        for (let column = 0; column < 9; column++) {
            const x = 7 + column * 27;
            const y = 8 + row * 25;
            const lit = random() > (glass ? 0.79 : 0.73);
            colorContext.fillStyle = glass ? "#1e303b" : "#25313a";
            colorContext.fillRect(x, y, 17, 15);
            colorContext.fillStyle = glass ? "rgba(179, 205, 211, .22)" : "rgba(196, 184, 159, .2)";
            colorContext.fillRect(x + 1, y + 1, 15, 2);
            if (lit) {
                colorContext.fillStyle = random() > 0.5 ? "#aa9571" : "#d1b987";
                colorContext.globalAlpha = glass ? 0.72 : 0.62;
                colorContext.fillRect(x + 2, y + 3, 13, 10);
                colorContext.globalAlpha = 1;
                context.fillStyle = "#fff";
                context.fillRect(x + 2, y + 3, 13, 10);
            }
        }
    }

    const map = new THREE.CanvasTexture(colorCanvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 4;
    const emissiveMap = new THREE.CanvasTexture(canvas);
    emissiveMap.wrapS = THREE.RepeatWrapping;
    emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.anisotropy = 4;
    return { map, emissiveMap };
}

function composeMatrix(record, object) {
    object.position.copy(record.position);
    object.rotation.set(0, record.rotationY || 0, 0);
    object.scale.copy(record.scale);
    object.updateMatrix();
    return object.matrix;
}

function mergeStaticGeometry(geometry, records) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    const object = new THREE.Object3D();
    const normalMatrix = new THREE.Matrix3();
    const sourcePosition = geometry.getAttribute("position");
    const sourceNormal = geometry.getAttribute("normal");
    const sourceUv = geometry.getAttribute("uv");
    const sourceIndex = geometry.getIndex();

    records.forEach(record => {
        const matrix = composeMatrix(record, object);
        normalMatrix.getNormalMatrix(matrix);
        const offset = positions.length / 3;
        const vertex = new THREE.Vector3();
        const normal = new THREE.Vector3();
        for (let index = 0; index < sourcePosition.count; index++) {
            vertex.fromBufferAttribute(sourcePosition, index).applyMatrix4(matrix);
            positions.push(vertex.x, vertex.y, vertex.z);
            normal.fromBufferAttribute(sourceNormal, index).applyMatrix3(normalMatrix).normalize();
            normals.push(normal.x, normal.y, normal.z);
            uvs.push(sourceUv.getX(index), sourceUv.getY(index));
        }
        for (let index = 0; index < sourceIndex.count; index++) {
            indices.push(offset + sourceIndex.getX(index));
        }
    });

    const merged = new THREE.BufferGeometry();
    merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
    merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    merged.setIndex(indices);
    return merged;
}

function addRepeated(scene, geometry, material, records, supportsInstancing, dynamic = false) {
    if (!records.length) return null;
    let mesh;
    if (supportsInstancing) {
        mesh = new THREE.InstancedMesh(geometry, material, records.length);
    } else if (dynamic) {
        mesh = new THREE.Group();
        records.forEach(record => {
            const instanceMaterial = record.color ? material.clone() : material;
            if (record.color && instanceMaterial.color) instanceMaterial.color.copy(record.color);
            if (record.color && instanceMaterial.emissive) instanceMaterial.emissive.copy(record.color);
            const instance = new THREE.Mesh(geometry, instanceMaterial);
            instance.position.copy(record.position);
            instance.rotation.y = record.rotationY || 0;
            instance.scale.copy(record.scale);
            mesh.add(instance);
        });
    } else {
        mesh = new THREE.Mesh(mergeStaticGeometry(geometry, records), material);
    }
    mesh.frustumCulled = false;
    if (supportsInstancing) {
        mesh.instanceMatrix.setUsage(dynamic ? THREE.DynamicDrawUsage : THREE.StaticDrawUsage);
        const object = new THREE.Object3D();
        records.forEach((record, index) => {
            mesh.setMatrixAt(index, composeMatrix(record, object));
            if (record.color) mesh.setColorAt(index, record.color);
            if (dynamic) record.wasVisible = true;
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    scene.add(mesh);
    return { mesh, records, supportsInstancing };
}

function updateRepeated(handle, records) {
    if (!handle || !handle.supportsInstancing) {
        if (handle) {
            records.forEach((record, index) => {
                const object = handle.mesh.children[index];
                if (!object) return;
                object.visible = record.visible !== false;
                if (!object.visible) return;
                object.position.copy(record.position);
                object.rotation.y = record.rotationY || 0;
                object.scale.copy(record.scale);
                if (record.color && object.material.color) object.material.color.copy(record.color);
                if (record.color && object.material.emissive) object.material.emissive.copy(record.color);
            });
        }
        return;
    }
    records.forEach((record, index) => {
        if (record.visible === false) {
            if (!record.wasVisible) return;
            instanceTransform.position.copy(record.position);
            instanceTransform.rotation.set(0, record.rotationY || 0, 0);
            instanceTransform.scale.set(0, 0, 0);
            instanceTransform.updateMatrix();
            handle.mesh.setMatrixAt(index, instanceTransform.matrix);
            record.wasVisible = false;
            return;
        }
        handle.mesh.setMatrixAt(index, composeMatrix(record, instanceTransform));
        record.wasVisible = true;
    });
    handle.mesh.instanceMatrix.needsUpdate = true;
}

function createGroundRectangles(scene, supportsInstancing, records, material) {
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const normalized = records.map(record => ({
        ...record,
        position: new THREE.Vector3(record.x, record.y, record.z),
        scale: new THREE.Vector3(record.width, 1, record.depth),
        rotationY: 0
    }));
    return addRepeated(scene, geometry, material, normalized, supportsInstancing);
}

function roadEdgeKey(first, second) {
    return first.id < second.id
        ? `${first.id}|${second.id}`
        : `${second.id}|${first.id}`;
}

export function createRoadNetwork() {
    const nodes = [];
    const edges = [];
    const edgeByKey = new Map();
    const grid = ROAD_AXES.map((offset, row) => ROAD_AXES.map((x, column) => {
        const node = {
            id: row * ROAD_AXES.length + column,
            row,
            column,
            position: new THREE.Vector3(x, ROAD_SURFACE_Y, CITY_CENTER_Z + offset),
            edges: [],
            isSignal: (row === 1 || row === 5 || column === 1 || column === 5),
            signalOffset: (row * 1.7 + column * 0.9) % 12
        };
        nodes.push(node);
        return node;
    }));

    function connect(first, second, axis) {
        const edge = {
            id: edges.length,
            a: first,
            b: second,
            axis,
            width: ROAD_WIDTH,
            laneCount: 2,
            length: first.position.distanceTo(second.position)
        };
        edges.push(edge);
        first.edges.push(edge);
        second.edges.push(edge);
        edgeByKey.set(roadEdgeKey(first, second), edge);
    }

    for (let row = 0; row < grid.length; row++) {
        for (let column = 0; column < grid[row].length; column++) {
            if (column + 1 < grid[row].length) connect(grid[row][column], grid[row][column + 1], "x");
            if (row + 1 < grid.length) connect(grid[row][column], grid[row + 1][column], "z");
        }
    }

    return {
        nodes,
        edges,
        grid,
        edgeByKey,
        roadWidth: ROAD_WIDTH,
        sidewalkWidth: SIDEWALK_WIDTH
    };
}

export function isAreaClearOfRoads(network, x, z, halfWidth, halfDepth, margin = ROAD_MARGIN) {
    const clearance = network.roadWidth / 2 + network.sidewalkWidth + margin;
    for (const node of network.nodes) {
        if (Math.abs(x - node.position.x) < clearance + halfWidth
            && Math.abs(z - node.position.z) < clearance + halfDepth) return false;
    }
    for (const edge of network.edges) {
        if (edge.axis === "x") {
            const minX = Math.min(edge.a.position.x, edge.b.position.x) + network.roadWidth / 2;
            const maxX = Math.max(edge.a.position.x, edge.b.position.x) - network.roadWidth / 2;
            if (x >= minX && x <= maxX && Math.abs(z - edge.a.position.z) < clearance + halfDepth) return false;
        } else {
            const minZ = Math.min(edge.a.position.z, edge.b.position.z) + network.roadWidth / 2;
            const maxZ = Math.max(edge.a.position.z, edge.b.position.z) - network.roadWidth / 2;
            if (z >= minZ && z <= maxZ && Math.abs(x - edge.a.position.x) < clearance + halfWidth) return false;
        }
    }
    return true;
}

function isClearOfHelicopterRoute(x, z) {
    for (let sample = 0; sample < 128; sample++) {
        const angle = (sample / 128) * Math.PI * 2;
        const pathX = Math.sin(angle) * HELICOPTER_PATH_RADIUS_X;
        const pathZ = CITY_CENTER_Z + Math.cos(angle) * HELICOPTER_PATH_RADIUS_Z;
        const dx = x - pathX;
        const dz = z - pathZ;
        if (dx * dx + dz * dz < HELICOPTER_PATH_CLEARANCE * HELICOPTER_PATH_CLEARANCE) return false;
    }
    return true;
}

export function createRoadSurfaceData(network) {
    const roadRects = [];
    const sidewalkRects = [];
    const markings = [];
    network.nodes.forEach(node => {
        roadRects.push({
            x: node.position.x,
            y: ROAD_SURFACE_Y,
            z: node.position.z,
            width: ROAD_WIDTH,
            depth: ROAD_WIDTH
        });
    });

    for (const edge of network.edges) {
        const centerX = (edge.a.position.x + edge.b.position.x) / 2;
        const centerZ = (edge.a.position.z + edge.b.position.z) / 2;
        const straightLength = edge.length - ROAD_WIDTH;
        if (edge.axis === "x") {
            roadRects.push({
                x: centerX, y: ROAD_SURFACE_Y, z: centerZ,
                width: straightLength, depth: ROAD_WIDTH
            });
            for (const side of [-1, 1]) {
                sidewalkRects.push({
                    x: centerX,
                    y: GROUND_Y - 0.045,
                    z: centerZ + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2),
                    width: straightLength,
                    depth: SIDEWALK_WIDTH
                });
            }
        } else {
            roadRects.push({
                x: centerX, y: ROAD_SURFACE_Y, z: centerZ,
                width: ROAD_WIDTH, depth: straightLength
            });
            for (const side of [-1, 1]) {
                sidewalkRects.push({
                    x: centerX + side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2),
                    y: GROUND_Y - 0.045,
                    z: centerZ,
                    width: SIDEWALK_WIDTH,
                    depth: straightLength
                });
            }
        }

        for (let distance = 1.15; distance < edge.length - 1.15; distance += 2.35) {
            const dashEnd = Math.min(distance + 0.95, edge.length - 0.95);
            if (edge.axis === "x") {
                const direction = edge.b.position.x > edge.a.position.x ? 1 : -1;
                markings.push(
                    edge.a.position.x + direction * distance, ROAD_SURFACE_Y + 0.025, centerZ,
                    edge.a.position.x + direction * dashEnd, ROAD_SURFACE_Y + 0.025, centerZ
                );
            } else {
                const direction = edge.b.position.z > edge.a.position.z ? 1 : -1;
                markings.push(
                    centerX, ROAD_SURFACE_Y + 0.025, edge.a.position.z + direction * distance,
                    centerX, ROAD_SURFACE_Y + 0.025, edge.a.position.z + direction * dashEnd
                );
            }
        }
    }
    return { roadRects, sidewalkRects, markings };
}

function buildCycle(network, minRow, maxRow, minColumn, maxColumn) {
    const nodes = [];
    for (let column = minColumn; column <= maxColumn; column++) nodes.push(network.grid[minRow][column]);
    for (let row = minRow + 1; row <= maxRow; row++) nodes.push(network.grid[row][maxColumn]);
    for (let column = maxColumn - 1; column >= minColumn; column--) nodes.push(network.grid[maxRow][column]);
    for (let row = maxRow - 1; row > minRow; row--) nodes.push(network.grid[row][minColumn]);
    return nodes;
}

export function createLaneRoute(network, cycleNodes) {
    const corners = [];
    const laneWidth = ROAD_WIDTH / 2;
    const laneOffset = laneWidth / 2;
    const turnRadius = ROAD_WIDTH * 0.38;

    cycleNodes.forEach((node, index) => {
        const previous = cycleNodes[(index + cycleNodes.length - 1) % cycleNodes.length];
        const next = cycleNodes[(index + 1) % cycleNodes.length];
        const incomingLength = Math.hypot(node.position.x - previous.position.x, node.position.z - previous.position.z);
        const outgoingLength = Math.hypot(next.position.x - node.position.x, next.position.z - node.position.z);
        const incomingX = (node.position.x - previous.position.x) / incomingLength;
        const incomingZ = (node.position.z - previous.position.z) / incomingLength;
        const outgoingX = (next.position.x - node.position.x) / outgoingLength;
        const outgoingZ = (next.position.z - node.position.z) / outgoingLength;
        // Positive offset stays on the driver's left side for both travel directions.
        const incomingLeftX = incomingZ;
        const incomingLeftZ = -incomingX;
        const outgoingLeftX = outgoingZ;
        const outgoingLeftZ = -outgoingX;
        const start = new THREE.Vector3(
            node.position.x - incomingX * turnRadius + incomingLeftX * laneOffset,
            ROAD_SURFACE_Y,
            node.position.z - incomingZ * turnRadius + incomingLeftZ * laneOffset
        );
        const end = new THREE.Vector3(
            node.position.x + outgoingX * turnRadius + outgoingLeftX * laneOffset,
            ROAD_SURFACE_Y,
            node.position.z + outgoingZ * turnRadius + outgoingLeftZ * laneOffset
        );
        const control = turnRadius * 0.62;
        corners.push({
            node,
            axis: Math.abs(incomingX) > 0.5 ? "x" : "z",
            start,
            end,
            curve: new THREE.CubicBezierCurve3(
                start,
                start.clone().add(new THREE.Vector3(incomingX, 0, incomingZ).multiplyScalar(control)),
                end.clone().sub(new THREE.Vector3(outgoingX, 0, outgoingZ).multiplyScalar(control)),
                end
            )
        });
    });

    const positions = [];
    const cumulative = [];
    const signalStops = [];
    let length = 0;
    let hasFirstPoint = false;

    function appendCurve(curve, samples) {
        const startLength = length;
        let previous = new THREE.Vector3();
        for (let sample = 0; sample <= samples; sample++) {
            const point = curve.getPoint(sample / samples);
            if (!hasFirstPoint) {
                positions.push(point.x, point.y, point.z);
                cumulative.push(length);
                previous.copy(point);
                hasFirstPoint = true;
                continue;
            }
            if (sample === 0) continue;
            const dx = point.x - previous.x;
            const dy = point.y - previous.y;
            const dz = point.z - previous.z;
            length += Math.hypot(dx, dy, dz);
            positions.push(point.x, point.y, point.z);
            cumulative.push(length);
            previous.copy(point);
        }
        return length - startLength;
    }

    cycleNodes.forEach((node, index) => {
        const currentCorner = corners[index];
        const nextCorner = corners[(index + 1) % corners.length];
        appendCurve(currentCorner.curve, 8);
        const line = new THREE.LineCurve3(currentCorner.end, nextCorner.start);
        const lineStart = length;
        const lineLength = appendCurve(line, 2);
        if (nextCorner.node.isSignal) {
            signalStops.push({
                distance: lineStart + Math.max(0.1, lineLength - 1.35),
                node: nextCorner.node,
                axis: nextCorner.axis
            });
        }
    });

    return {
        positions: new Float32Array(positions),
        cumulative: new Float32Array(cumulative),
        signalStops,
        length
    };
}

export function sampleLaneRoute(route, distance, position, tangent) {
    let wrapped = distance % route.length;
    if (wrapped < 0) wrapped += route.length;
    let low = 0;
    let high = route.cumulative.length - 1;
    while (low + 1 < high) {
        const middle = (low + high) >> 1;
        if (route.cumulative[middle] < wrapped) low = middle;
        else high = middle;
    }
    const start = low * 3;
    const end = high * 3;
    const segmentLength = Math.max(0.0001, route.cumulative[high] - route.cumulative[low]);
    const amount = (wrapped - route.cumulative[low]) / segmentLength;
    const x0 = route.positions[start];
    const y0 = route.positions[start + 1];
    const z0 = route.positions[start + 2];
    const dx = route.positions[end] - x0;
    const dy = route.positions[end + 1] - y0;
    const dz = route.positions[end + 2] - z0;
    position.set(x0 + dx * amount, y0 + dy * amount, z0 + dz * amount);
    tangent.set(dx / segmentLength, dy / segmentLength, dz / segmentLength);
    return tangent.normalize();
}

function addLineSegments(scene, positions, color, opacity = 1) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const material = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
    const lines = new THREE.LineSegments(geometry, material);
    scene.add(lines);
    return lines;
}

export function createBuildingLayout(random, roadNetwork) {
    const buildings = [];
    const offsets = [
        [-0.82, -0.82], [0.82, -0.82],
        [-0.82, 0.82], [0.82, 0.82],
        [0, 0]
    ];
    for (const gridX of GRID) {
        for (const gridZ of GRID) {
            const distance = Math.hypot(gridX, gridZ);
            if (PARK_BLOCKS.some(([x, z]) => gridX === x && gridZ === z)) continue;

            const centerBias = Math.max(0, 1 - distance / 21);
            const blockCount = offsets.length;
            for (let slot = 0; slot < blockCount; slot++) {
                const isInfill = slot === 4;
                const height = isInfill
                    ? 3.2 + random() * 1.6
                    : Math.min(
                        3.8 + random() * 4.8 + centerBias * (3 + random() * 6.8),
                        centerBias < 0.25 ? 6.4 : centerBias < 0.45 ? 9.2 : 18.5
                    );
                const width = isInfill ? 0.44 : 0.94 + random() * 0.06;
                const depth = isInfill ? 0.44 : 0.94 + random() * 0.06;
                const isLandmark = !isInfill && centerBias > 0.45 && random() > 0.86;
                const glass = !isInfill && (isLandmark || random() > 0.7);
                const color = new THREE.Color(glass
                    ? (random() > 0.5 ? 0x879a9d : 0xa2ada8)
                    : (random() > 0.5 ? 0xb5b2a7 : 0x858d8d));
                const offset = offsets[slot];
                const bodyPosition = new THREE.Vector3(
                    gridX + offset[0],
                    GROUND_Y + height / 2,
                    CITY_CENTER_Z + gridZ + offset[1]
                );
                if (Math.abs(bodyPosition.x - WATER_X) < WATER_WIDTH / 2 + width / 2
                    && Math.abs(bodyPosition.z - CITY_CENTER_Z) < 28 + depth / 2) continue;
                if (!isAreaClearOfRoads(
                    roadNetwork,
                    bodyPosition.x,
                    bodyPosition.z,
                    width * 0.56,
                    depth * 0.56
                )) continue;
                if (GROUND_Y + height > HELICOPTER_ALTITUDE - 1.5
                    && !isClearOfHelicopterRoute(bodyPosition.x, bodyPosition.z)) continue;
                buildings.push({
                    glass,
                    color,
                    phase: random() * Math.PI * 2,
                    body: {
                        position: bodyPosition,
                        scale: new THREE.Vector3(width, height, depth),
                        rotationY: (random() - 0.5) * 0.12,
                        color
                    },
                    height,
                    width,
                    depth,
                    isLandmark,
                    isInfill
                });
            }
        }
    }
    return buildings.slice(0, HIGH_BUILDING_COUNT);
}

function createHelicopter(scene) {
    const helicopter = new THREE.Group();
    const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x636e6a, roughness: 0.48, metalness: 0.52 });
    const glassMaterial = new THREE.MeshStandardMaterial({
        color: 0x8da8ad,
        emissive: 0x263e48,
        emissiveIntensity: 0.3,
        metalness: 0.7,
        roughness: 0.22
    });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 7), bodyMaterial);
    body.scale.set(1.7, 0.68, 0.75);
    helicopter.add(body);
    const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), glassMaterial);
    cockpit.position.set(0.28, 0.13, 0);
    cockpit.scale.set(0.8, 0.82, 1.05);
    helicopter.add(cockpit);
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.11, 1.25, 6), bodyMaterial);
    tail.rotation.z = Math.PI / 2;
    tail.position.x = -0.92;
    helicopter.add(tail);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 5), bodyMaterial);
    mast.position.y = 0.46;
    helicopter.add(mast);
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.035, 0.1), bodyMaterial);
    rotor.position.y = 0.7;
    helicopter.add(rotor);
    const tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.045), bodyMaterial);
    tailRotor.position.set(-1.48, 0.13, 0);
    helicopter.add(tailRotor);
    helicopter.position.set(
        -HELICOPTER_PATH_RADIUS_X,
        HELICOPTER_ALTITUDE,
        CITY_CENTER_Z + HELICOPTER_PATH_RADIUS_Z
    );
    scene.add(helicopter);
    return { helicopter, rotor, tailRotor };
}

export function createMetropolitanCity(scene, supportsInstancing, realShadows = false) {
    let random = seededRandom(20261212);
    const roadNetwork = createRoadNetwork();
    const dayColor = new THREE.Color(0xb9c7c7);
    const nightColor = new THREE.Color(0x111923);
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x646b69, roughness: 0.95, metalness: 0.02 });
    const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x222a2e, roughness: 0.88, metalness: 0.08 });
    const sidewalkMaterial = new THREE.MeshStandardMaterial({ color: 0x818582, roughness: 0.94 });
    roadMaterial.polygonOffset = true;
    roadMaterial.polygonOffsetFactor = -1;
    roadMaterial.polygonOffsetUnits = -1;
    sidewalkMaterial.polygonOffset = true;
    sidewalkMaterial.polygonOffsetFactor = -1;
    sidewalkMaterial.polygonOffsetUnits = -1;
    const parkMaterial = new THREE.MeshStandardMaterial({ color: 0x49594e, roughness: 0.92 });
    const treeMaterial = new THREE.MeshStandardMaterial({ color: 0x526653, roughness: 0.92 });
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x625747, roughness: 0.95 });
    const lampPoleMaterial = new THREE.MeshStandardMaterial({ color: 0x4d5659, metalness: 0.62, roughness: 0.44 });
    const lampMaterial = new THREE.MeshStandardMaterial({
        color: 0xd8c49b,
        emissive: 0xf2bb6d,
        emissiveIntensity: 0.08,
        roughness: 0.36
    });
    const beaconMaterial = new THREE.MeshStandardMaterial({
        color: 0x982e2b,
        emissive: 0xff3228,
        emissiveIntensity: 1.1,
        roughness: 0.4
    });

    scene.background = nightColor.clone();
    scene.fog = new THREE.Fog(nightColor.clone(), 20, 72);

    const ambient = new THREE.HemisphereLight(0xe4ded0, 0x242721, 0.72);
    const sun = new THREE.DirectionalLight(0xffe6bc, 0.3);
    sun.position.set(-18, 27, -20);
    const moon = new THREE.Mesh(
        new THREE.SphereGeometry(1.4, 16, 10),
        new THREE.MeshBasicMaterial({ color: 0xe7e6d9, transparent: true, opacity: 0, depthWrite: false })
    );
    const sunDisc = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 16, 10),
        new THREE.MeshBasicMaterial({ color: 0xffe0a2, transparent: true, opacity: 0, depthWrite: false })
    );
    scene.add(ambient, sun, moon, sunDisc);

    // Gradient sky dome: deep blue overhead fading to a hazy horizon that matches the fog.
    const skyUniforms = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() } };
    const skyColors = {
        dayTop: new THREE.Color(0x3a6fb8), dayHorizon: new THREE.Color(0xf6b98a),
        nightTop: new THREE.Color(0x120a2a), nightHorizon: new THREE.Color(0x6a4585)
    };
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(120, 32, 16),
        new THREE.ShaderMaterial({
            uniforms: skyUniforms, side: THREE.BackSide, depthWrite: false, fog: false,
            vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
            fragmentShader: "uniform vec3 top; uniform vec3 horizon; varying vec3 vP; void main(){ float t = pow(clamp(vP.y, 0.0, 1.0), 0.5); gl_FragColor = vec4(mix(horizon, top, t), 1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}"
        })
    );
    skyDome.position.set(0, 0, CITY_CENTER_Z);
    skyDome.renderOrder = -10;
    scene.add(skyDome);

    if (realShadows) {
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        const extent = 30;
        Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 1, far: 110 });
        sun.shadow.bias = -0.0005;
        sun.shadow.normalBias = 0.04;
        sun.shadow.radius = 3;
        sun.target.position.set(0, GROUND_Y, CITY_CENTER_Z);
        scene.add(sun.target);
    }

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, GROUND_Y - 0.11, CITY_CENTER_Z);
    scene.add(ground);

    const surfaceData = createRoadSurfaceData(roadNetwork);
    const roads = createGroundRectangles(scene, supportsInstancing, surfaceData.roadRects, roadMaterial);
    const sidewalks = createGroundRectangles(scene, supportsInstancing, surfaceData.sidewalkRects, sidewalkMaterial);
    addLineSegments(scene, surfaceData.markings, 0xb4ad91, 0.72);

    const riverMaterial = new THREE.MeshPhongMaterial({
        color: 0x38545d,
        specular: 0x99b0b2,
        shininess: 74,
        transparent: true,
        opacity: 0.88
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(WATER_WIDTH, 56), riverMaterial);
    river.rotation.x = -Math.PI / 2;
    river.position.set(WATER_X, GROUND_Y - 0.095, CITY_CENTER_Z);
    scene.add(river);

    const parks = PARK_BLOCKS.map(([x, offsetZ]) => ({
        x,
        z: CITY_CENTER_Z + offsetZ,
        width: 2.35,
        depth: 2.35
    })).filter(park => isAreaClearOfRoads(
        roadNetwork,
        park.x,
        park.z,
        park.width / 2,
        park.depth / 2
    ));
    const parkRects = parks.map(park => ({
        x: park.x, y: GROUND_Y - 0.035, z: park.z,
        width: park.width, depth: park.depth
    }));
    const parkMesh = createGroundRectangles(scene, supportsInstancing, parkRects, parkMaterial);

    const buildings = createBuildingLayout(random, roadNetwork);
    const facadeMaps = [createFacadeTexture(409, false), createFacadeTexture(817, true)];
    const facadeMaterials = facadeMaps.map(({ map, emissiveMap }, index) => new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map,
        emissive: index === 0 ? 0x8b7861 : 0x9caea8,
        emissiveMap,
        emissiveIntensity: 0.08,
        metalness: index === 0 ? 0.18 : 0.58,
        roughness: index === 0 ? 0.72 : 0.28
    }));
    const buildingGeometry = new THREE.BoxGeometry(1, 1, 1);
    const buildingRecords = facadeMaps.map(() => []);
    const buildingBodies = [];
    const roofCaps = [];
    const podiumRecords = facadeMaps.map(() => []);
    const antennaRecords = [];
    const beaconRecords = [];
    const helipadPositions = [];

    buildings.forEach((building, index) => {
        const style = building.glass ? 1 : 0;
        const body = building.body;
        buildingRecords[style].push(body);
        buildingBodies.push({
            style,
            index: buildingRecords[style].length - 1,
            color: building.color.clone(),
            phase: building.phase
        });
        if (!building.isInfill && index % 3 === 0) {
            podiumRecords[style].push({
                position: new THREE.Vector3(body.position.x, GROUND_Y + 0.28, body.position.z),
                scale: new THREE.Vector3(building.width * 1.12, 0.56, building.depth * 1.12),
                color: building.color.clone().multiplyScalar(0.82)
            });
        }
        if (index % 5 === 0) {
            roofCaps.push({
                position: new THREE.Vector3(body.position.x, GROUND_Y + building.height + 0.38, body.position.z),
                scale: new THREE.Vector3(building.width * 0.66, 0.76, building.depth * 0.68),
                color: building.color.clone().multiplyScalar(1.08)
            });
        }
        if (!building.isInfill && (building.isLandmark || index % 9 === 0)) {
            antennaRecords.push({
                position: new THREE.Vector3(body.position.x, GROUND_Y + building.height + 0.78, body.position.z),
                scale: new THREE.Vector3(0.045, 1.5, 0.045)
            });
            beaconRecords.push({
                position: new THREE.Vector3(body.position.x, GROUND_Y + building.height + 1.55, body.position.z),
                scale: new THREE.Vector3(0.16, 0.16, 0.16)
            });
        } else if (!building.isInfill && index % 7 === 0) {
            helipadPositions.push([body.position.x, GROUND_Y + building.height + 0.025, body.position.z]);
        }
    });

    const buildingMeshes = buildingRecords.map((records, style) =>
        addRepeated(scene, buildingGeometry, facadeMaterials[style], records, supportsInstancing));
    const podiumMeshes = podiumRecords.map((records, style) =>
        addRepeated(scene, buildingGeometry, facadeMaterials[style], records, supportsInstancing));
    const capsMesh = addRepeated(scene, buildingGeometry, facadeMaterials[0], roofCaps, supportsInstancing);
    const antennaGeometry = new THREE.CylinderGeometry(0.035, 0.055, 1, 5);
    const antennaMesh = addRepeated(
        scene, antennaGeometry, lampPoleMaterial, antennaRecords, supportsInstancing
    );
    const beaconMesh = addRepeated(
        scene, new THREE.SphereGeometry(0.5, 8, 6), beaconMaterial, beaconRecords, supportsInstancing
    );

    const helipadLines = [];
    helipadPositions.forEach(([x, y, z]) => {
        const radius = 0.34;
        for (let index = 0; index < 24; index++) {
            const angleA = (index / 24) * Math.PI * 2;
            const angleB = ((index + 1) / 24) * Math.PI * 2;
            helipadLines.push(
                x + Math.cos(angleA) * radius, y, z + Math.sin(angleA) * radius,
                x + Math.cos(angleB) * radius, y, z + Math.sin(angleB) * radius
            );
        }
        helipadLines.push(
            x - 0.13, y, z - 0.13, x - 0.13, y, z + 0.13,
            x + 0.13, y, z - 0.13, x + 0.13, y, z + 0.13,
            x - 0.13, y, z, x + 0.13, y, z
        );
    });
    addLineSegments(scene, helipadLines, 0xd1c99f, 0.8);

    const trees = [];
    parks.forEach(park => {
        for (let index = 0; index < 5; index++) {
            const x = park.x + (random() - 0.5) * park.width * 0.7;
            const z = park.z + (random() - 0.5) * park.depth * 0.7;
            if (!isAreaClearOfRoads(roadNetwork, x, z, 0.52, 0.52)) continue;
            trees.push({ position: new THREE.Vector3(x, GROUND_Y + 0.55, z), scale: new THREE.Vector3(0.16, 1.1, 0.16) });
        }
    });
    const canopies = trees.map(tree => ({
        position: new THREE.Vector3(tree.position.x, tree.position.y + 0.88, tree.position.z),
        scale: new THREE.Vector3(0.72, 0.88, 0.72)
    }));
    const trunksMesh = addRepeated(
        scene, new THREE.CylinderGeometry(0.7, 0.9, 1, 5), trunkMaterial, trees, supportsInstancing
    );
    const canopiesMesh = addRepeated(
        scene, new THREE.ConeGeometry(0.7, 1.5, 6), treeMaterial, canopies, supportsInstancing
    );

    const lamps = [];
    roadNetwork.edges.forEach((edge, index) => {
        if (index % 4 !== 0) return;
        const x = (edge.a.position.x + edge.b.position.x) / 2;
        const z = (edge.a.position.z + edge.b.position.z) / 2;
        lamps.push({
            position: new THREE.Vector3(
                x + (edge.axis === "z" ? ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2 : 0),
                GROUND_Y + 1.05,
                z + (edge.axis === "x" ? ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2 : 0)
            ),
            scale: new THREE.Vector3(0.055, 2.1, 0.055)
        });
    });
    const lampHeads = lamps.map(lamp => ({
        position: new THREE.Vector3(lamp.position.x + 0.22, lamp.position.y + 1.05, lamp.position.z),
        scale: new THREE.Vector3(0.19, 0.09, 0.28)
    }));
    const lampPoles = addRepeated(
        scene, new THREE.CylinderGeometry(0.8, 1, 1, 5), lampPoleMaterial, lamps, supportsInstancing
    );
    const lampBulbs = addRepeated(
        scene, new THREE.BoxGeometry(1, 1, 1), lampMaterial, lampHeads, supportsInstancing
    );

    void roads;
    void sidewalks;
    void parkMesh;
    void trunksMesh;
    void canopiesMesh;
    void lampPoles;

    // Pedestrians: orderly walkers on both sidewalks (right-hand flow), each with their own pace and outfit color.
    const PED_COUNTS = { LOW: 60, MEDIUM: 120, HIGH: 200 };
    const outfits = [0xc94b4b, 0x3f6fb5, 0xe0b84a, 0x4aa38a, 0xf0f0f0, 0x2b2f3a, 0x8f5bb5, 0xd9783a, 0x6b7a8f];
    const pedRandom = seededRandom(7741);
    const pedLanes = [];
    roadNetwork.edges.forEach(edge => {
        const start = edge.a.position;
        const span = edge.length - ROAD_WIDTH - 0.5;
        if (span <= 0.8) return;
        [-1, 1].forEach(side => pedLanes.push({ edge, side, span }));
    });
    const walkers = [];
    for (let index = 0; index < PED_COUNTS.HIGH; index++) {
        const lane = pedLanes[Math.floor(pedRandom() * pedLanes.length)];
        walkers.push({
            lane,
            offset: pedRandom() * lane.span,
            speed: 0.22 + pedRandom() * 0.16,
            dir: lane.side,
            lateral: (pedRandom() - 0.5) * (SIDEWALK_WIDTH * 0.5),
            phase: pedRandom() * 6.28
        });
    }
    const pedMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 });
    const pedBodies = addRepeated(scene, new THREE.BoxGeometry(1, 1, 1), pedMaterial, walkers.map((w, i) => ({
        position: new THREE.Vector3(), scale: new THREE.Vector3(0.12, 0.27, 0.08),
        color: new THREE.Color(outfits[i % outfits.length])
    })), supportsInstancing, true);
    const pedHeads = addRepeated(scene, new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd9b08c, roughness: 0.7 }),
        walkers.map(() => ({ position: new THREE.Vector3(), scale: new THREE.Vector3(0.055, 0.055, 0.055) })), supportsInstancing, true);
    const pedDummy = new THREE.Object3D();
    let pedestrianLimit = PED_COUNTS.HIGH;
    function placePed(handle, index, x, y, z, ry, sway, scale) {
        if (!handle) return;
        if (handle.mesh.isInstancedMesh) {
            pedDummy.position.set(x, y, z);
            pedDummy.rotation.set(0, ry, sway);
            pedDummy.scale.copy(scale);
            pedDummy.updateMatrix();
            handle.mesh.setMatrixAt(index, pedDummy.matrix);
        } else if (handle.mesh.children[index]) {
            const child = handle.mesh.children[index];
            child.position.set(x, y, z);
            child.rotation.set(0, ry, sway);
        }
    }
    function updatePedestrians(time) {
        const bodyScale = new THREE.Vector3(0.12, 0.27, 0.08);
        const headScale = new THREE.Vector3(0.055, 0.055, 0.055);
        const feet = GROUND_Y - 0.02;
        for (let index = 0; index < walkers.length; index++) {
            const w = walkers[index];
            const visible = index < pedestrianLimit;
            let travel = (w.offset + time * w.speed) % (w.lane.span * 2);
            const forward = travel < w.lane.span;
            const along = forward ? travel : w.lane.span * 2 - travel;
            const { edge, side } = w.lane;
            const a = edge.a.position, b = edge.b.position;
            const t = (ROAD_WIDTH / 2 + 0.25 + along) / edge.length;
            const sign = (forward ? 1 : -1);
            const lateralOffset = side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2) + w.lateral;
            let x, z, ry;
            if (edge.axis === "x") {
                x = a.x + (b.x - a.x) * t; z = a.z + lateralOffset; ry = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
            } else {
                x = a.x + lateralOffset; z = a.z + (b.z - a.z) * t; ry = sign > 0 ? 0 : Math.PI;
            }
            const step = Math.sin(time * 5.2 + w.phase);
            const bob = visible ? Math.abs(step) * 0.018 : -50;
            placePed(pedBodies, index, x, feet + 0.17 + bob, z, ry, step * 0.05, bodyScale);
            placePed(pedHeads, index, x, feet + 0.36 + bob, z, ry, 0, headScale);
        }
        [pedBodies, pedHeads].forEach(handle => {
            if (handle && handle.mesh.isInstancedMesh) handle.mesh.instanceMatrix.needsUpdate = true;
        });
    }

    // Soft glow halos around streetlights, visible at night (additive sprites, one draw call).
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = glowCanvas.height = 64;
    const glowContext = glowCanvas.getContext("2d");
    const glowGradient = glowContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    glowGradient.addColorStop(0, "rgba(255,200,120,1)");
    glowGradient.addColorStop(0.25, "rgba(255,170,80,0.45)");
    glowGradient.addColorStop(1, "rgba(255,150,60,0)");
    glowContext.fillStyle = glowGradient;
    glowContext.fillRect(0, 0, 64, 64);
    const glowGeometry = new THREE.BufferGeometry();
    glowGeometry.setAttribute("position", new THREE.Float32BufferAttribute(
        lampHeads.flatMap(lamp => [lamp.position.x, lamp.position.y - 0.05, lamp.position.z]), 3));
    const glowMaterial = new THREE.PointsMaterial({
        map: new THREE.CanvasTexture(glowCanvas), size: 1.5, sizeAttenuation: true, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
    });
    scene.add(new THREE.Points(glowGeometry, glowMaterial));

    const roadY = ROAD_SURFACE_Y + 0.13;
    const outerCycle = buildCycle(roadNetwork, 0, 6, 0, 6);
    const innerCycle = buildCycle(roadNetwork, 1, 5, 1, 5);
    const laneRoutes = [outerCycle, outerCycle.slice().reverse(), innerCycle, innerCycle.slice().reverse()]
        .map(cycle => createLaneRoute(roadNetwork, cycle));
    const debugRoads = new URLSearchParams(window.location.search).get("debug") === "roads";
    if (debugRoads) {
        const laneLines = [];
        laneRoutes.forEach(route => {
            for (let index = 0; index < route.positions.length - 3; index += 3) {
                laneLines.push(
                    route.positions[index], route.positions[index + 1] + 0.035, route.positions[index + 2],
                    route.positions[index + 3], route.positions[index + 4] + 0.035, route.positions[index + 5]
                );
            }
        });
        addLineSegments(scene, laneLines, 0xffd64f, 0.95);
        const nodePositions = [];
        roadNetwork.nodes.forEach(node => nodePositions.push(
            node.position.x, ROAD_SURFACE_Y + 0.06, node.position.z
        ));
        const nodeGeometry = new THREE.BufferGeometry();
        nodeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(nodePositions, 3));
        scene.add(new THREE.Points(
            nodeGeometry,
            new THREE.PointsMaterial({ color: 0xff5b4f, size: 0.22, sizeAttenuation: true })
        ));
    }

    const carGeometry = new THREE.BoxGeometry(0.34, 0.15, 0.82);
    const carMaterial = new THREE.MeshStandardMaterial({
        color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.14, roughness: 0.38, metalness: 0.3
    });
    const headlightMaterial = new THREE.MeshBasicMaterial({
        color: 0xf6f0dc, transparent: true, opacity: 0.8, depthWrite: false
    });
    const tailLightMaterial = new THREE.MeshBasicMaterial({
        color: 0xf0443e, transparent: true, opacity: 0.82, depthWrite: false
    });
    const signalMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const signalCaseMaterial = new THREE.MeshStandardMaterial({ color: 0x282e2f, roughness: 0.62, metalness: 0.28 });
    const signalPosts = [];
    const signalCases = [];
    roadNetwork.nodes.filter(node => node.isSignal).forEach(node => {
        ["x", "z"].forEach(axis => {
            const x = node.position.x + (axis === "z" ? 0.94 : -0.94);
            const z = node.position.z + (axis === "x" ? 0.94 : -0.94);
            signalPosts.push({
                position: new THREE.Vector3(x, GROUND_Y + 0.8, z),
                scale: new THREE.Vector3(0.045, 1.6, 0.045)
            });
            signalCases.push({
                position: new THREE.Vector3(x, GROUND_Y + 1.89, z),
                scale: new THREE.Vector3(0.18, 0.58, 0.18)
            });
        });
    });
    addRepeated(
        scene, new THREE.CylinderGeometry(0.8, 1, 1, 5), lampPoleMaterial, signalPosts, supportsInstancing
    );
    addRepeated(
        scene, new THREE.BoxGeometry(1, 1, 1), signalCaseMaterial, signalCases, supportsInstancing
    );
    const vehicleCount = VEHICLE_COUNTS.HIGH;
    const carRecords = [];
    const headlightRecords = [];
    const tailLightRecords = [];
    const carsPerLane = vehicleCount / laneRoutes.length;
    for (let laneCar = 0; laneCar < carsPerLane; laneCar++) {
        for (let laneIndex = 0; laneIndex < laneRoutes.length; laneIndex++) {
            const route = laneRoutes[laneIndex];
            const index = laneCar * laneRoutes.length + laneIndex;
            const vehicleType = laneCar === 5 ? "bus" : laneCar === 2 ? "truck" : "car";
            const scale = vehicleType === "bus"
                ? new THREE.Vector3(1.22, 1.08, 1.65)
                : vehicleType === "truck"
                    ? new THREE.Vector3(1.15, 1.18, 1.35)
                    : new THREE.Vector3(1, 1, 1);
            const position = new THREE.Vector3(0, roadY, 0);
            const tangent = new THREE.Vector3();
            const distance = ((laneCar + 0.35) / carsPerLane) * route.length;
            sampleLaneRoute(route, distance, position, tangent);
            const record = {
                position,
                scale,
                rotationY: Math.atan2(tangent.x, tangent.z),
                route,
                distance,
                baseSpeed: 1.45 + random() * 0.4,
                speed: 0,
                vehicleType,
                visible: true,
                travel: tangent.clone(),
                carLength: 0.82 * scale.z,
                color: new THREE.Color(vehicleType === "car" ? 0xffffff : vehicleType === "bus" ? 0xd5dbd3 : 0x9ca7a9)
            };
            carRecords.push(record);
            headlightRecords.push({
                position: new THREE.Vector3(),
                scale: new THREE.Vector3(0.09, 0.035, 0.28),
                rotationY: 0,
                visible: true
            });
            tailLightRecords.push({
                position: new THREE.Vector3(),
                scale: new THREE.Vector3(0.09, 0.035, 0.28),
                rotationY: 0,
                visible: true
            });
        }
    }
    const carPalette = [0xe8e8e8, 0x1c2026, 0xb02a2a, 0x2c4f8f, 0x8a9199, 0xd9a93a, 0x2f6b55, 0x5b6068];
    carRecords.forEach((record, index) => {
        if (record.vehicleType === "car") record.color.setHex(carPalette[(index * 5 + 2) % carPalette.length]);
    });
    const emergencyIndices = [13, 16, 30];
    [16, 30].forEach(index => {
        const record = carRecords[index];
        record.vehicleType = "police";
        record.color.setHex(0x16233f);
        record.baseSpeed *= 1.2;
    });
    const ambulance = carRecords[13];
    ambulance.vehicleType = "ambulance";
    ambulance.scale.set(1.08, 1.3, 1.3);
    ambulance.carLength = 0.82 * ambulance.scale.z;
    ambulance.color.setHex(0xf6f6f6);
    ambulance.baseSpeed *= 1.2;
    const cars = addRepeated(scene, carGeometry, carMaterial, carRecords, supportsInstancing, true);
    const headlights = addRepeated(
        scene, new THREE.BoxGeometry(1, 1, 1), headlightMaterial, headlightRecords, supportsInstancing, true
    );
    const taillights = addRepeated(
        scene, new THREE.BoxGeometry(1, 1, 1), tailLightMaterial, tailLightRecords, supportsInstancing, true
    );

    // Fill the edges: a ring of low-rise districts around the grid plus a hazy far skyline on the horizon.
    const fillRandom = seededRandom(5531);
    const fillRecords = [[], []];
    function pushFill(x, z, w, h, d) {
        const style = fillRandom() < 0.55 ? 1 : 0;
        const tone = 0.5 + fillRandom() * 0.45;
        fillRecords[style].push({
            position: new THREE.Vector3(x, GROUND_Y + h / 2, z),
            scale: new THREE.Vector3(w, h, d),
            color: new THREE.Color(tone, tone, tone * 1.03)
        });
    }
    const fillBlocked = (x, z) => (x > WATER_X - 1.9 && x < WATER_X + 1.9 && Math.abs(z - CITY_CENTER_Z) < 29)
        || (x > 15.5 && x < 27 && Math.abs(z - CITY_CENTER_Z) < 6.5);
    for (let attempt = 0, placed = 0; attempt < 900 && placed < 170; attempt++) {
        const angle = fillRandom() * Math.PI * 2;
        const radius = 18 + fillRandom() * 10;
        const x = Math.cos(angle) * radius;
        const dz = Math.sin(angle) * radius;
        const cheb = Math.max(Math.abs(x), Math.abs(dz));
        if (cheb < 18.2 || cheb > 23.5 || radius > 27 || fillBlocked(x, CITY_CENTER_Z + dz)) continue;
        pushFill(x, CITY_CENTER_Z + dz, 1.1 + fillRandom() * 1.4, 1.2 + fillRandom() * 2.2, 1.1 + fillRandom() * 1.4);
        placed++;
    }
    for (let index = 0; index < 420; index++) {
        const angle = fillRandom() * Math.PI * 2;
        const radius = 42 + fillRandom() * 70;
        pushFill(Math.cos(angle) * radius, CITY_CENTER_Z + Math.sin(angle) * radius,
            2 + fillRandom() * 3.5, 5 + fillRandom() * fillRandom() * 36, 2 + fillRandom() * 3.5);
    }
    // Infill: low-rise shops and apartments in every empty spot between roads, parks and existing towers.
    const infillPlaced = [];
    for (let attempt = 0; attempt < 3000 && infillPlaced.length < 260; attempt++) {
        const x = (fillRandom() - 0.5) * 32;
        const z = CITY_CENTER_Z + (fillRandom() - 0.5) * 32;
        const halfW = 0.3 + fillRandom() * 0.35, halfD = 0.3 + fillRandom() * 0.35;
        if (x > WATER_X - 1.3 - halfW && x < WATER_X + 1.3 + halfW) continue;
        if (!isAreaClearOfRoads(roadNetwork, x, z, halfW + 0.28, halfD + 0.28)) continue;
        if (buildings.some(b => Math.abs(b.body.position.x - x) < b.body.scale.x / 2 + halfW + 0.08
            && Math.abs(b.body.position.z - z) < b.body.scale.z / 2 + halfD + 0.08)) continue;
        if (parks.some(pk => Math.abs(pk.x - x) < pk.width / 2 + halfW && Math.abs(pk.z - z) < pk.depth / 2 + halfD)) continue;
        if (infillPlaced.some(o => Math.abs(o.x - x) < o.w + halfW + 0.05 && Math.abs(o.z - z) < o.d + halfD + 0.05)) continue;
        infillPlaced.push({ x, z, w: halfW, d: halfD });
        pushFill(x, z, halfW * 2, 0.5 + fillRandom() * 1.9, halfD * 2);
    }
    fillRecords.forEach((records, style) => addRepeated(scene, buildingGeometry, facadeMaterials[style], records, supportsInstancing));

    // Street trees along both sidewalks of every block.
    const streetTrunks = [], streetCanopies = [];
    roadNetwork.edges.forEach(edge => {
        [-1, 1].forEach(side => [0.25, 0.75].forEach(t => {
            const lateral = side * (ROAD_WIDTH / 2 + SIDEWALK_WIDTH / 2);
            const x = edge.a.position.x + (edge.b.position.x - edge.a.position.x) * t + (edge.axis === "z" ? lateral : 0);
            const z = edge.a.position.z + (edge.b.position.z - edge.a.position.z) * t + (edge.axis === "x" ? lateral : 0);
            streetTrunks.push({ position: new THREE.Vector3(x, GROUND_Y + 0.16, z), scale: new THREE.Vector3(0.035, 0.32, 0.035) });
            streetCanopies.push({
                position: new THREE.Vector3(x, GROUND_Y + 0.5, z),
                scale: new THREE.Vector3(0.3, 0.34, 0.3),
                color: new THREE.Color().setHSL(0.3 + fillRandom() * 0.06, 0.38, 0.2 + fillRandom() * 0.1)
            });
        }));
    });
    parks.forEach(park => {
        for (let index = 0; index < 16; index++) {
            const x = park.x + (fillRandom() - 0.5) * (park.width - 0.35);
            const z = park.z + (fillRandom() - 0.5) * (park.depth - 0.35);
            const size = 0.8 + fillRandom() * 0.7;
            streetTrunks.push({ position: new THREE.Vector3(x, GROUND_Y + 0.16 * size, z), scale: new THREE.Vector3(0.035, 0.32 * size, 0.035) });
            streetCanopies.push({
                position: new THREE.Vector3(x, GROUND_Y + 0.5 * size, z),
                scale: new THREE.Vector3(0.3 * size, 0.34 * size, 0.3 * size),
                color: new THREE.Color().setHSL(0.28 + fillRandom() * 0.08, 0.42, 0.2 + fillRandom() * 0.1)
            });
        }
    });
    addRepeated(scene, new THREE.CylinderGeometry(1, 1, 1, 5), trunkMaterial, streetTrunks, supportsInstancing);
    addRepeated(scene, new THREE.SphereGeometry(1, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), streetCanopies, supportsInstancing);

    // Neon ferris wheel landmark on the east bank, inspired by the waterfront in the reference image.
    const wheel = new THREE.Group();
    const WHEEL_RADIUS = 3.2;
    const wheelCenter = new THREE.Vector3(21, GROUND_Y + 3.9, CITY_CENTER_Z);
    wheel.position.copy(wheelCenter);
    const wheelColors = [0xff3b5c, 0x3be8ff, 0xffffff, 0xffc247];
    const rim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_RADIUS, 0.05, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    rim.rotation.y = Math.PI / 2;
    wheel.add(rim);
    const spokePositions = [], spokeColors = [];
    const spokeCount = 24;
    for (let index = 0; index < spokeCount; index++) {
        const angle = (index / spokeCount) * Math.PI * 2;
        const color = new THREE.Color(wheelColors[index % wheelColors.length]);
        spokePositions.push(0, 0, 0, 0, Math.sin(angle) * WHEEL_RADIUS, Math.cos(angle) * WHEEL_RADIUS);
        spokeColors.push(color.r, color.g, color.b, color.r, color.g, color.b);
    }
    const spokeGeometry = new THREE.BufferGeometry();
    spokeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(spokePositions, 3));
    spokeGeometry.setAttribute("color", new THREE.Float32BufferAttribute(spokeColors, 3));
    wheel.add(new THREE.LineSegments(spokeGeometry, new THREE.LineBasicMaterial({ vertexColors: true })));
    const gondolas = [];
    for (let index = 0; index < 12; index++) {
        const angle = (index / 12) * Math.PI * 2;
        const gondola = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.22, 0.2),
            new THREE.MeshBasicMaterial({ color: wheelColors[index % wheelColors.length] })
        );
        gondola.position.set(0, Math.sin(angle) * WHEEL_RADIUS - 0.12, Math.cos(angle) * WHEEL_RADIUS);
        wheel.add(gondola);
        gondolas.push({ mesh: gondola, angle });
    }
    scene.add(wheel);
    const legMaterial = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 0.5, roughness: 0.5 });
    [-1.9, 1.9].forEach(offsetZ => {
        const foot = new THREE.Vector3(wheelCenter.x, GROUND_Y, wheelCenter.z + offsetZ * 1.5);
        const length = foot.distanceTo(wheelCenter);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, length, 6), legMaterial);
        leg.position.copy(foot).add(wheelCenter).multiplyScalar(0.5);
        leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wheelCenter.clone().sub(foot).normalize());
        scene.add(leg);
    });
    function updateWheel(time) {
        const spin = time * 0.05;
        wheel.rotation.x = spin;
        gondolas.forEach(item => { item.mesh.rotation.x = -spin; });
    }

    // Car cabins (dark glass) so vehicles read as cars instead of plain boxes.
    const cabinMaterial = new THREE.MeshStandardMaterial({ color: 0x151c26, roughness: 0.18, metalness: 0.7 });
    const cabinRecords = carRecords.map(record => ({
        position: new THREE.Vector3(),
        scale: (record.vehicleType === "car" || record.vehicleType === "police") ? record.scale.clone() : new THREE.Vector3(),
        rotationY: 0,
        visible: true
    }));
    const cabins = addRepeated(scene, new THREE.BoxGeometry(0.27, 0.1, 0.4), cabinMaterial, cabinRecords, supportsInstancing, true);

    // Night lighting for traffic: bright headlamps, a lit road pool ahead of each car, and red taillight glow.
    const softCanvas = document.createElement("canvas");
    softCanvas.width = softCanvas.height = 64;
    const softContext = softCanvas.getContext("2d");
    const softGradient = softContext.createRadialGradient(32, 32, 0, 32, 32, 32);
    softGradient.addColorStop(0, "rgba(255,255,255,1)");
    softGradient.addColorStop(0.3, "rgba(255,255,255,0.4)");
    softGradient.addColorStop(1, "rgba(255,255,255,0)");
    softContext.fillStyle = softGradient;
    softContext.fillRect(0, 0, 64, 64);
    const softTexture = new THREE.CanvasTexture(softCanvas);
    function makeCarGlow(color, size) {
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(carRecords.length * 3), 3));
        const material = new THREE.PointsMaterial({
            map: softTexture, color, size, sizeAttenuation: true, transparent: true,
            blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0
        });
        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        scene.add(points);
        return { geometry, material };
    }
    const headGlow = makeCarGlow(0xfff2d6, 0.6);
    const beamGlow = makeCarGlow(0xffe2a8, 1.8);
    const tailGlow = makeCarGlow(0xff3a2e, 0.55);
    // Emergency strobes: alternating red and blue light bar flashes on police cars and the ambulance.
    const strobePositions = new Float32Array(emergencyIndices.length * 6);
    const strobeColors = new Float32Array(emergencyIndices.length * 6);
    const strobeGeometry = new THREE.BufferGeometry();
    strobeGeometry.setAttribute("position", new THREE.BufferAttribute(strobePositions, 3));
    strobeGeometry.setAttribute("color", new THREE.BufferAttribute(strobeColors, 3));
    const strobePoints = new THREE.Points(strobeGeometry, new THREE.PointsMaterial({
        map: softTexture, size: 0.8, sizeAttenuation: true, vertexColors: true, transparent: true,
        blending: THREE.AdditiveBlending, depthWrite: false
    }));
    strobePoints.frustumCulled = false;
    scene.add(strobePoints);
    function setGlowPoint(glow, index, on, x, y, z) {
        const array = glow.geometry.attributes.position.array;
        array[index * 3] = x;
        array[index * 3 + 1] = on ? y : -50;
        array[index * 3 + 2] = z;
    }

    const signalRecords = [];
    roadNetwork.nodes.filter(node => node.isSignal).forEach(node => {
        ["x", "z"].forEach(axis => {
            ["red", "yellow", "green"].forEach((aspect, index) => {
                signalRecords.push({
                    node,
                    axis,
                    aspect,
                    active: false,
                    position: new THREE.Vector3(
                        node.position.x + (axis === "z" ? 0.94 : -0.94),
                        GROUND_Y + 2.05 - index * 0.16,
                        node.position.z + (axis === "x" ? 0.94 : -0.94)
                    ),
                    scale: new THREE.Vector3(0.12, 0.12, 0.12),
                    color: new THREE.Color(0x171b1c)
                });
            });
        });
    });
    const signals = addRepeated(
        scene, new THREE.SphereGeometry(0.5, 8, 6), signalMaterial, signalRecords, supportsInstancing, true
    );

    const cloudGeometry = new THREE.SphereGeometry(1, 8, 6);
    const cloudMaterial = new THREE.MeshBasicMaterial({
        color: 0xc3cccc, transparent: true, opacity: 0.35, depthWrite: false
    });
    const cloudRecords = [];
    for (let cloud = 0; cloud < 9; cloud++) {
        const centerX = -28 + cloud * 8;
        const centerZ = CITY_CENTER_Z - 26 + (cloud % 3) * 20;
        for (let puff = 0; puff < 4; puff++) {
            const originX = centerX + (puff - 1.5) * 1.4;
            const originY = 13 + random() * 1.7;
            const originZ = centerZ + (puff % 2) * 1.1;
            cloudRecords.push({
                position: new THREE.Vector3(originX, originY, originZ),
                scale: new THREE.Vector3(2.2 + random(), 0.54 + random() * 0.45, 1.25 + random() * 0.5),
                originX,
                originY,
                originZ,
                phase: random() * Math.PI * 2
            });
        }
    }
    const clouds = addRepeated(scene, cloudGeometry, cloudMaterial, cloudRecords, supportsInstancing, true);

    const ripplePositions = new Float32Array(16 * 6);
    const rippleGeometry = new THREE.BufferGeometry();
    rippleGeometry.setAttribute("position", new THREE.BufferAttribute(ripplePositions, 3).setUsage(THREE.DynamicDrawUsage));
    const rippleMaterial = new THREE.LineBasicMaterial({ color: 0xc7d7d2, transparent: true, opacity: 0.22 });
    const ripples = new THREE.LineSegments(rippleGeometry, rippleMaterial);
    scene.add(ripples);

    const hazePositions = new Float32Array(150 * 3);
    for (let index = 0; index < hazePositions.length; index += 3) {
        hazePositions[index] = (random() - 0.5) * 48;
        hazePositions[index + 1] = GROUND_Y + 0.1 + random() * 8;
        hazePositions[index + 2] = CITY_CENTER_Z + (random() - 0.5) * 50;
    }
    const hazeBasePositions = hazePositions.slice();
    let hazeParticleCount = hazeBasePositions.length / 3;
    const hazeGeometry = new THREE.BufferGeometry();
    hazeGeometry.setAttribute("position", new THREE.BufferAttribute(hazePositions, 3).setUsage(THREE.DynamicDrawUsage));
    hazeGeometry.setDrawRange(0, hazeParticleCount);
    const haze = new THREE.Points(
        hazeGeometry,
        new THREE.PointsMaterial({ color: 0xbfc6bf, size: 0.1, transparent: true, opacity: 0.12, depthWrite: false })
    );
    scene.add(haze);

    const aircraft = createHelicopter(scene);
    const shadowMaterial = new THREE.MeshBasicMaterial({
        color: 0x101419,
        transparent: true,
        opacity: 0.15,
        depthWrite: false
    });
    const shadowGeometry = new THREE.CircleGeometry(1, 16);
    shadowGeometry.rotateX(-Math.PI / 2);
    const buildingShadows = buildings.map(building => ({
        position: new THREE.Vector3(
            building.body.position.x + 0.45,
            GROUND_Y - 0.018,
            building.body.position.z + 0.5
        ),
        scale: new THREE.Vector3(building.width * 0.75, building.depth * 0.7, 1),
        rotationY: 0
    }));
    const shadows = addRepeated(
        scene, shadowGeometry, shadowMaterial, buildingShadows, supportsInstancing
    );

    const dayBlend = { value: 0 };
    const dayAmbientColor = new THREE.Color(0xc9d9ee);
    const nightAmbientColor = new THREE.Color(0x5c6b7b);
    const dayGroundColor = new THREE.Color(0x57534a);
    const nightGroundColor = new THREE.Color(0x11161a);
    const daySunColor = new THREE.Color(0xffb866);
    const nightSunColor = new THREE.Color(0xb8c6df);
    const dayWaterColor = new THREE.Color(0x5c7c83);
    const nightWaterColor = new THREE.Color(0x182b38);
    const dayWaterSpecular = new THREE.Color(0xd0d5c7);
    const nightWaterSpecular = new THREE.Color(0x42566d);
    const dayGroundSurface = new THREE.Color(0x878b84);
    const nightGroundSurface = new THREE.Color(0x343b40);
    const dayRoadSurface = new THREE.Color(0x343b3e);
    const nightRoadSurface = new THREE.Color(0x131a20);
    const daySidewalkSurface = new THREE.Color(0x9b9d96);
    const nightSidewalkSurface = new THREE.Color(0x3e4547);
    const dayParkSurface = new THREE.Color(0x566a54);
    const nightParkSurface = new THREE.Color(0x202c27);
    const dayCloudColor = new THREE.Color(0xe6e5dc);
    const nightCloudColor = new THREE.Color(0x536273);
    let targetDayBlend = 0;
    let startDayBlend = 0;
    let modeStart = 0;
    let lastElapsed = 0;
    let transitionDuration = 1.5;
    let currentQuality = "HIGH";
    let nextFlicker = 0;
    let lastTrafficElapsed = 0;
    const colorScratch = new THREE.Color();
    const beaconGlow = beaconMaterial.emissive.clone();
    const cameraFrustum = new THREE.Frustum();
    const cameraFrustumMatrix = new THREE.Matrix4();
    const signalColors = {
        green: new THREE.Color(0x35df79),
        yellow: new THREE.Color(0xffc247),
        red: new THREE.Color(0xf0443e),
        off: new THREE.Color(0x171b1c)
    };

    function applyLighting() {
        const blend = dayBlend.value;
        scene.background.lerpColors(nightColor, dayColor, blend);
        skyUniforms.top.value.copy(skyColors.nightTop).lerp(skyColors.dayTop, blend);
        skyUniforms.horizon.value.copy(skyColors.nightHorizon).lerp(skyColors.dayHorizon, blend);
        scene.fog.color.copy(skyUniforms.horizon.value);
        facadeMaterials.forEach((material, index) => {
            material.envMapIntensity = THREE.MathUtils.lerp(0.22, index ? 1.15 : 0.55, blend);
        });
        scene.fog.near = THREE.MathUtils.lerp(30, 46, blend);
        scene.fog.far = THREE.MathUtils.lerp(135, 205, blend);
        ambient.color.copy(nightAmbientColor).lerp(dayAmbientColor, blend);
        ambient.groundColor.copy(nightGroundColor).lerp(dayGroundColor, blend);
        ambient.intensity = THREE.MathUtils.lerp(0.9, 1.25, blend);
        sun.color.copy(nightSunColor).lerp(daySunColor, blend);
        sun.intensity = THREE.MathUtils.lerp(0.35, 2.7, blend);
        sun.position.set(
            THREE.MathUtils.lerp(18, -30, blend),
            THREE.MathUtils.lerp(21, 15, blend),
            THREE.MathUtils.lerp(-25, -20, blend)
        );
        sunDisc.material.opacity = blend;
        sunDisc.position.copy(sun.position).multiplyScalar(0.88);
        moon.material.opacity = 1 - blend;
        moon.position.set(
            THREE.MathUtils.lerp(18, -17, blend),
            THREE.MathUtils.lerp(20, -7, blend),
            THREE.MathUtils.lerp(-8, -23, blend)
        );
        groundMaterial.color.copy(nightGroundSurface).lerp(dayGroundSurface, blend);
        roadMaterial.color.copy(nightRoadSurface).lerp(dayRoadSurface, blend);
        sidewalkMaterial.color.copy(nightSidewalkSurface).lerp(daySidewalkSurface, blend);
        parkMaterial.color.copy(nightParkSurface).lerp(dayParkSurface, blend);
        riverMaterial.color.copy(nightWaterColor).lerp(dayWaterColor, blend);
        riverMaterial.specular.copy(nightWaterSpecular).lerp(dayWaterSpecular, blend);
        riverMaterial.shininess = THREE.MathUtils.lerp(100, 54, blend);
        facadeMaterials.forEach(material => {
            material.emissiveIntensity = THREE.MathUtils.lerp(3.6, 0.06, blend);
        });
        lampMaterial.emissiveIntensity = THREE.MathUtils.lerp(3.8, 0.06, blend);
        headlightMaterial.opacity = THREE.MathUtils.lerp(0.34, 0.9, 1 - blend);
        tailLightMaterial.opacity = THREE.MathUtils.lerp(0.4, 0.92, 1 - blend);
        cloudMaterial.color.copy(nightCloudColor).lerp(dayCloudColor, blend);
        cloudMaterial.opacity = THREE.MathUtils.lerp(0.16, 0.5, blend);
        rippleMaterial.opacity = THREE.MathUtils.lerp(0.3, 0.16, blend);
        haze.material.opacity = THREE.MathUtils.lerp(0.1, 0.07, blend);
        shadowMaterial.opacity = THREE.MathUtils.lerp(0.12, 0.22, blend) * (realShadows ? 0.25 : 1);
        glowMaterial.opacity = THREE.MathUtils.lerp(0.95, 0, Math.min(1, blend * 1.4));
        const nightLevel = 1 - Math.min(1, blend * 1.4);
        headGlow.material.opacity = 0.95 * nightLevel;
        beamGlow.material.opacity = 0.42 * nightLevel;
        tailGlow.material.opacity = 0.9 * nightLevel;
    }

    function setTimeOfDay(mode, immediate = false) {
        const nextBlend = mode === "day" ? 1 : 0;
        startDayBlend = dayBlend.value;
        targetDayBlend = nextBlend;
        modeStart = lastElapsed;
        if (immediate) {
            dayBlend.value = nextBlend;
            applyLighting();
        }
    }

    function updateCars(elapsed, camera) {
        const delta = THREE.MathUtils.clamp(elapsed - lastTrafficElapsed, 0, 0.05);
        lastTrafficElapsed = elapsed;
        if (camera) {
            camera.updateMatrixWorld();
            cameraFrustumMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
            cameraFrustum.setFromProjectionMatrix(cameraFrustumMatrix);
        }

        carRecords.forEach(record => {
            if (!record.enabled) {
                record.visible = false;
                return;
            }
            let leadGap = Infinity;
            let leadLength = 0;
            carRecords.forEach(other => {
                if (!other.enabled || other === record || other.route !== record.route) return;
                let gap = other.distance - record.distance;
                if (gap <= 0) gap += record.route.length;
                if (gap < leadGap) {
                    leadGap = gap;
                    leadLength = other.carLength;
                }
            });

            let stopGap = Infinity;
            let nextSignal = null;
            record.route.signalStops.forEach(stop => {
                const holdDistance = (stop.distance - 0.24 + record.route.length) % record.route.length;
                let gap = holdDistance - record.distance;
                if (gap < 0) gap += record.route.length;
                if (gap < stopGap) {
                    stopGap = gap;
                    nextSignal = stop;
                }
            });

            let signalPhase = "green";
            if (nextSignal) {
                const offset = nextSignal.node.signalOffset + (nextSignal.axis === "z" ? 6 : 0);
                const phaseTime = (elapsed + offset) % 12;
                signalPhase = phaseTime < 4.8 ? "green" : phaseTime < 6.2 ? "yellow" : "red";
            }

            let targetSpeed = record.baseSpeed;
            if (leadGap < Infinity) {
                const safeGap = (record.carLength + leadLength) * 0.5 + 0.45;
                targetSpeed *= THREE.MathUtils.clamp((leadGap - safeGap) / 2.4, 0, 1);
            }
            const redStop = signalPhase === "red" && stopGap < 3.2;
            if (redStop) targetSpeed = Math.min(targetSpeed, Math.max(0, stopGap * 1.65));
            else if (signalPhase === "yellow" && stopGap < 3.2) targetSpeed = Math.min(targetSpeed, 0.72);
            record.speed += THREE.MathUtils.clamp(targetSpeed - record.speed, -2.8 * delta, 1.35 * delta);
            let travelDistance = record.speed * delta;
            if (redStop && travelDistance >= stopGap - 0.04) {
                travelDistance = Math.max(0, stopGap - 0.04);
                record.speed = 0;
            }
            if (leadGap < Infinity) {
                const safeGap = (record.carLength + leadLength) * 0.5 + 0.45;
                travelDistance = Math.min(travelDistance, Math.max(0, leadGap - safeGap));
            }
            record.distance = (record.distance + travelDistance) % record.route.length;
            sampleLaneRoute(record.route, record.distance, record.position, record.travel);
            record.position.y = roadY;
            record.rotationY = Math.atan2(record.travel.x, record.travel.z);
            record.visible = !camera || cameraFrustum.containsPoint(record.position);
        });

        carRecords.forEach((record, index) => {
            const headlight = headlightRecords[index];
            const taillight = tailLightRecords[index];
            const lightOffset = record.carLength * 0.42;
            headlight.position.set(
                record.position.x + record.travel.x * lightOffset,
                ROAD_SURFACE_Y + 0.07,
                record.position.z + record.travel.z * lightOffset
            );
            taillight.position.set(
                record.position.x - record.travel.x * lightOffset,
                ROAD_SURFACE_Y + 0.07,
                record.position.z - record.travel.z * lightOffset
            );
            headlight.rotationY = record.rotationY;
            taillight.rotationY = record.rotationY;
            headlight.visible = record.visible;
            taillight.visible = record.visible;
        });

        carRecords.forEach((record, index) => {
            const on = record.visible && record.enabled !== false;
            const cabin = cabinRecords[index];
            cabin.visible = on;
            cabin.position.set(
                record.position.x - record.travel.x * 0.02,
                record.position.y + 0.12 * record.scale.y,
                record.position.z - record.travel.z * 0.02
            );
            cabin.rotationY = record.rotationY;
            const half = record.carLength * 0.5;
            const { x, z } = record.position;
            const fx = record.travel.x, fz = record.travel.z;
            setGlowPoint(headGlow, index, on, x + fx * half * 0.95, record.position.y + 0.04, z + fz * half * 0.95);
            setGlowPoint(beamGlow, index, on, x + fx * (half + 0.55), record.position.y - 0.02, z + fz * (half + 0.55));
            setGlowPoint(tailGlow, index, on, x - fx * half * 0.95, record.position.y + 0.04, z - fz * half * 0.95);
        });
        [headGlow, beamGlow, tailGlow].forEach(glow => { glow.geometry.attributes.position.needsUpdate = true; });
        const strobePhase = Math.floor(elapsed * 5) % 2;
        emergencyIndices.forEach((recordIndex, n) => {
            const record = carRecords[recordIndex];
            const on = record.visible && record.enabled !== false;
            const px = record.travel.z * 0.09, pz = -record.travel.x * 0.09;
            const y = on ? record.position.y + 0.2 * record.scale.y : -50;
            strobePositions.set([record.position.x + px, y, record.position.z + pz,
                record.position.x - px, y, record.position.z - pz], n * 6);
            strobeColors.set(strobePhase ? [1, 0.1, 0.1, 0.15, 0.35, 1] : [0.15, 0.35, 1, 1, 0.1, 0.1], n * 6);
        });
        strobeGeometry.attributes.position.needsUpdate = true;
        strobeGeometry.attributes.color.needsUpdate = true;
        updateRepeated(cabins, cabinRecords);
        updateRepeated(cars, carRecords);
        updateRepeated(headlights, headlightRecords);
        updateRepeated(taillights, tailLightRecords);

        let signalsChanged = false;
        signalRecords.forEach((record, index) => {
            const offset = record.node.signalOffset + (record.axis === "z" ? 6 : 0);
            const phaseTime = (elapsed + offset) % 12;
            const activeAspect = phaseTime < 4.8
                ? "green"
                : phaseTime < 6.2 ? "yellow" : "red";
            const active = record.aspect === activeAspect;
            if (active === record.active) return;
            record.active = active;
            record.color.copy(active ? signalColors[record.aspect] : signalColors.off);
            if (signals && signals.supportsInstancing) signals.mesh.setColorAt(index, record.color);
            signalsChanged = true;
        });
        if (signalsChanged) {
            if (signals && signals.supportsInstancing) signals.mesh.instanceColor.needsUpdate = true;
            else updateRepeated(signals, signalRecords);
        }
    }

    function updateClouds(elapsed) {
        cloudRecords.forEach(record => {
            record.position.x = ((record.originX + elapsed * 0.22 + 34) % 68) - 34;
            record.position.y = record.originY + Math.sin(elapsed * 0.28 + record.phase) * 0.12;
            record.position.z = record.originZ + Math.cos(elapsed * 0.2 + record.phase) * 0.1;
        });
        updateRepeated(clouds, cloudRecords);
    }

    function updateRipples(elapsed) {
        const positions = rippleGeometry.getAttribute("position");
        for (let index = 0; index < 16; index++) {
            const z = CITY_CENTER_Z - 25 + ((elapsed * 1.35 + index * 3.25) % 52);
            const x = WATER_X + Math.sin(elapsed * 0.45 + index) * 0.8;
            positions.setXYZ(index * 2, x - 0.35, GROUND_Y - 0.075, z);
            positions.setXYZ(index * 2 + 1, x + 0.35, GROUND_Y - 0.075, z + Math.sin(index) * 0.12);
        }
        positions.needsUpdate = true;
    }

    function updateBeacons(elapsed) {
        const phase = Math.sin(elapsed * 3.6);
        beaconMaterial.emissiveIntensity = phase > 0.48 ? 2.8 : 0.25;
        beaconMaterial.emissive.copy(beaconGlow).multiplyScalar(phase > 0.48 ? 1 : 0.65);
    }

    function flickerWindows(elapsed) {
        if (elapsed < nextFlicker) return;
        nextFlicker = elapsed + 0.32;
        const amplitude = dayBlend.value > 0.3 ? 0.025 : 0.095;
        buildingBodies.forEach((record, index) => {
            if (!buildingMeshes[record.style] || index % 7 !== Math.floor(elapsed * 3) % 7) return;
            const brightness = 1 + Math.sin(elapsed * 2.8 + record.phase) * amplitude;
            colorScratch.copy(record.color).multiplyScalar(brightness);
            const mesh = buildingMeshes[record.style].mesh;
            if (mesh.isInstancedMesh) {
                mesh.setColorAt(record.index, colorScratch);
                mesh.instanceColor.needsUpdate = true;
            }
        });
    }

    function setQuality(level, resolutionScale = 1) {
        currentQuality = Object.prototype.hasOwnProperty.call(QUALITY_COUNTS, level) ? level : "HIGH";
        const scale = Number.isFinite(resolutionScale)
            ? THREE.MathUtils.clamp(resolutionScale, 0.65, 1)
            : 1;
        const limit = QUALITY_COUNTS[currentQuality];
        pedestrianLimit = Math.floor(PED_COUNTS[currentQuality] * scale);
        buildingMeshes.forEach(handle => {
            if (handle && handle.mesh.isInstancedMesh) handle.mesh.count = Math.min(handle.records.length, limit);
        });
        const vehiclesPerLane = Math.floor(VEHICLE_COUNTS[currentQuality] * scale / laneRoutes.length);
        const vehicleLimit = Math.max(laneRoutes.length, vehiclesPerLane * laneRoutes.length);
        carRecords.forEach((record, index) => {
            record.enabled = index < vehicleLimit;
        });
        [cars, headlights, taillights].forEach(handle => {
            if (handle && handle.mesh.isInstancedMesh) handle.mesh.count = vehicleLimit;
        });
        hazeParticleCount = Math.max(40, Math.floor(hazeBasePositions.length / 3 * scale));
        hazeGeometry.setDrawRange(0, hazeParticleCount);
    }

    if (realShadows) {
        scene.traverse(object => {
            if (!object.isMesh || object === skyDome || object === sunDisc || object === moon) return;
            const material = object.material;
            if (!material || material.transparent || material.isMeshBasicMaterial) return;
            object.castShadow = true;
            object.receiveShadow = true;
        });
    }

    applyLighting();

    return {
        setTimeOfDay,
        setQuality,
        update(elapsed, reducedMotion, camera) {
            lastElapsed = elapsed;
            if (dayBlend.value !== targetDayBlend) {
                const progress = reducedMotion
                    ? 1
                    : THREE.MathUtils.clamp((elapsed - modeStart) / transitionDuration, 0, 1);
                dayBlend.value = THREE.MathUtils.lerp(startDayBlend, targetDayBlend, progress);
                applyLighting();
            }
            const blend = dayBlend.value;
            const lightPulse = reducedMotion ? 0 : Math.sin(elapsed * 0.36);
            sun.intensity = THREE.MathUtils.lerp(0.35, 2.7, blend) * (1 + lightPulse * 0.018);
            ambient.intensity = THREE.MathUtils.lerp(0.9, 1.25, blend) * (1 + lightPulse * 0.012);
            const windowBase = THREE.MathUtils.lerp(3.6, 0.06, blend);
            facadeMaterials.forEach(material => {
                material.emissiveIntensity = windowBase * (1 + lightPulse * 0.035);
            });
            lampMaterial.emissiveIntensity = THREE.MathUtils.lerp(3.8, 0.06, blend) * (1 + lightPulse * 0.04);
            cloudMaterial.opacity = THREE.MathUtils.lerp(0.16, 0.5, blend) * (1 + lightPulse * 0.025);
            haze.material.opacity = THREE.MathUtils.lerp(0.1, 0.07, blend) * (1 + lightPulse * 0.06);
            const motionTime = reducedMotion ? 0 : elapsed;
            updateCars(motionTime, camera);
            updateClouds(motionTime);
            updateRipples(motionTime);
            updatePedestrians(motionTime);
            updateWheel(motionTime);
            aircraft.helicopter.position.set(
                Math.sin(motionTime * 0.11) * HELICOPTER_PATH_RADIUS_X,
                HELICOPTER_ALTITUDE + Math.sin(motionTime * 0.38) * 0.42,
                CITY_CENTER_Z + Math.cos(motionTime * 0.11) * HELICOPTER_PATH_RADIUS_Z
            );
            aircraft.helicopter.rotation.y = Math.atan2(
                Math.cos(motionTime * 0.11) * HELICOPTER_PATH_RADIUS_X,
                -Math.sin(motionTime * 0.11) * HELICOPTER_PATH_RADIUS_Z
            );
            if (!reducedMotion) {
                aircraft.rotor.rotation.y = elapsed * 16;
                aircraft.tailRotor.rotation.x = elapsed * 13;
                updateBeacons(elapsed);
                flickerWindows(elapsed);
                const hazePositions = hazeGeometry.getAttribute("position");
                for (let index = 0; index < hazeParticleCount * 3; index += 3) {
                    hazePositions.setX(index / 3, hazeBasePositions[index] + Math.sin(elapsed * 0.16 + index) * 0.12);
                    hazePositions.setY(index / 3, hazeBasePositions[index + 1] + Math.sin(elapsed * 0.21 + index) * 0.08);
                }
                hazePositions.needsUpdate = true;
            }
        },
        dispose() {
            const geometries = new Set();
            const materials = new Set();
            const textures = new Set();
            scene.traverse(object => {
                if (object.geometry) geometries.add(object.geometry);
                if (!object.material) return;
                const objectMaterials = Array.isArray(object.material)
                    ? object.material
                    : [object.material];
                objectMaterials.forEach(material => {
                    materials.add(material);
                    Object.keys(material).forEach(key => {
                        const value = material[key];
                        if (value && value.isTexture) textures.add(value);
                    });
                });
            });
            geometries.forEach(geometry => geometry.dispose());
            materials.forEach(material => material.dispose());
            textures.forEach(texture => texture.dispose());
        }
    };
}
