import {Vector, Angle, Line, Hexagon} from "./math.js";
import {Animation} from "./animation.js";
import {IsometricCanvas} from "./canvas.js";

const canvas = document.getElementById('gameCanvas');
canvas.width = 1900;
canvas.height = 900;

const TIME_SLOWER_FACTOR = 0.75;
const FPS = 10;

function getTime() {
	return Date.now() / TIME_SLOWER_FACTOR;
}

class Game {
	constructor({canvas, width, height}) {
		this.canvas = IsometricCanvas.getCanvas();
		this.width = width;
		this.height = height;

		/*this.heroSprites = [
			new HeroSprite({game: this, position: {x: 400, y: 300}}),
			new HeroSprite({game: this, position: {x: 800, y: 600}})
		];*/
		this.heroSprites = [];
		for (let i = 0; i < 5; i++) {

				const offsetY = Math.floor(Math.random() * 40);
				const offsetX = Math.floor(Math.random() * 200);
				this.heroSprites.push(new HeroSprite({game: this, position: {
					x: 100 + offsetX, y: 300 + 200*i + offsetY
				}}));
				this.heroSprites.push(new HeroSprite({game: this, position: {
					y: 100 + offsetX, x: 300 + 200*i + offsetY
				}}))
		}


		this.gameMap = new GameMap({game: this});
		this._gameLoopInterval = window.setInterval(() => this._tick(), TIME_SLOWER_FACTOR * 1000/FPS);

		this.canvas.addClickListener({listener: position => this._click(position)});
	}

	_tick() {
		this.gameMap.clear();
		this.heroSprites.forEach(heroSprite => heroSprite.tick());
		this.gameMap.tick();

		const gameObjects = [...this.heroSprites, ...this.gameMap.mapObjects];
		gameObjects.sort((gameObjectA, gameObjectB) => gameObjectA.position.y - gameObjectB.position.y);
		gameObjects.forEach(gameObject => gameObject.draw())
	}

	_click(position) {
		this.heroSprites.forEach(heroSprite => heroSprite.setTarget(position));
		//this.heroSprite2.setTarget({x: position.x + 20, y: position.y + 20});
	}
}

class GameMap {
	constructor({game}) {
		this.game = game;
		this.width = game.width;
		this.height = game.height;

		this.mapObjects = [];
		for (let i = 0; i < 2; i++) {
			for (let j = 0; j < 3; j++) {
				const offsetX = Math.floor(Math.random() * 150);
				const offsetY = Math.floor(Math.random() * 150);
				this.mapObjects.push(new Tower({game, position: {
					x: 600 + 300*i + offsetX, y: 400 + 300*j + offsetY
				}}))
			}
		}
		this.calculateMapGraph();

	}

	tick() {
		for (const mapObject of this.mapObjects) {
			mapObject.tick();
		}
	}

	calculateMapGraph() {
		let footprintLines = [];
		for (let mapObject of this.mapObjects) {
			const footprintPointsCount = mapObject.footprint.getPathPoints().length;
			for (let i = 0; i < footprintPointsCount; i++) {
				footprintLines.push(new Line({
					pointA: mapObject.footprint.getPathPoints()[i],
					pointB: mapObject.footprint.getPathPoints()[(i + 1) % footprintPointsCount]
				}));
			}
		}

		this.graphLines = [...footprintLines];

		let crossLines = [];
		for (let i = 0; i < this.mapObjects.length - 1; i++) {
			for (let j = i + 1; j < this.mapObjects.length; j++) {
				const mapObjectA = this.mapObjects[i];
				const mapObjectB = this.mapObjects[j];

				for (let pointA of mapObjectA.footprint.getPathPoints()) {
					for (let pointB of mapObjectB.footprint.getPathPoints()) {
						const crossLine = new Line({pointA, pointB});
						crossLines.push(crossLine);
					}
				}

			}
		}

		for (let line of crossLines) {
			if (!this.mapObjects.some(mapObject => mapObject.footprint.intersects({line}))) {
				this.graphLines.push(line);
			}
		}
	}

	// Temporary for debugging
	getPaths(canvas, start, target) {
		let startLines = [];
		for (let i = 0;  i < this.mapObjects.length; i++) {
			const mapObject = this.mapObjects[i];

			for (let objectPoint of mapObject.footprint.getPathPoints()) {
				if (start.x !== objectPoint.x || start.y !== objectPoint.y) {
					const startLine = new Line({
						pointA: start,
						pointB: objectPoint,
						label: 'Start line'
					});
					startLines.push(startLine);
				}
			}
		}


		let endLines = [];
		for (let i = 0;  i < this.mapObjects.length; i++) {
			const mapObject = this.mapObjects[i];

			for (let objectPoint of mapObject.footprint.getPathPoints()) {
				const endLine = new Line({
					pointA: target,
					pointB: objectPoint})
				endLines.push(endLine);
			}
		}

		endLines.push(new Line({
			pointA: start,
			pointB: target,
			label: 'Start to End'
		}))

		const currentGraphLines = [...this.graphLines];
		for (let line of [...startLines, ...endLines]) {
			if (!this.mapObjects.some(mapObject => mapObject.footprint.intersects({line}))) {
				currentGraphLines.push(line);
			}
		}

		/*for (let line of currentGraphLines) {
			canvas.drawLine({...line, color: 'blue'});
		}*/
		const shortest_path = this.dijkstra(start, target, currentGraphLines);
		/*for (let i = 0; i < shortest_path.length - 1; i++) {
			canvas.drawLine({
				pointA: shortest_path[i], pointB: shortest_path[i + 1], color: 'red', lineWidth: 3});
		}*/
		return shortest_path;
	}

	//TODO: Move to own module
	dijkstra(start, end, graphLines) {
		const graph = new Map();
		for (let graphLine of graphLines) {
			if (graph.has(graphLine.pointA)) {
				graph.get(graphLine.pointA).set(graphLine.pointB, graphLine.getLength());
			} else {
				graph.set(graphLine.pointA, new Map([[graphLine.pointB, graphLine.getLength()]]));
			}

			if (graph.has(graphLine.pointB)) {
				graph.get(graphLine.pointB).set(graphLine.pointA, graphLine.getLength());
			} else {
				graph.set(graphLine.pointB, new Map([[graphLine.pointA, graphLine.getLength()]]));
			}
		}


		const paths = new Map()
		for (const point of graph.keys()) {
			paths.set(point, {distance: Number.POSITIVE_INFINITY, predecessor: null});
		}
		paths.set(start, {distance: 0, predecessor: null});

		const visited = new Set();
		const neighbors = new Set();
		neighbors.add(start);
		while (neighbors.size > 0) {
			const closestPoint = [...neighbors]
				.reduce((pointA, pointB) => paths.get(pointA).distance < paths.get(pointB).distance ? pointA: pointB);
			visited.add(closestPoint);
			neighbors.delete(closestPoint)
			const newNeighbors = new Set([...graph.get(closestPoint).keys()].filter(point => !visited.has(point)))
			for (const newNeighbor of newNeighbors) {
				if (paths.get(newNeighbor).distance > paths.get(closestPoint).distance + graph.get(closestPoint).get(newNeighbor)) {
					paths.set(newNeighbor, {
						distance: paths.get(closestPoint).distance + graph.get(closestPoint).get(newNeighbor),
						predecessor: closestPoint
					});
				}
				neighbors.add(newNeighbor);
			}
		}
		const shortest_path = [];
		let point = end;
		while (point != null) {
			shortest_path.push(point);
			point = paths.get(point).predecessor;
		}
		shortest_path.reverse();
		return shortest_path;
	}

	clear() {
		this.game.canvas.redrawBackground({color: '#4caf50'})
	}
}

class Tower {
	constructor({game, position}) {
		this.game = game;
		this.position = new Vector(position);
		this.lastMoveTime = getTime();
		this.lives = 10;
		this.loadAnimation();
		this.footprint = new HexagonFootPrint({center: this.position, radius: 70});
	}

	loadAnimation() {
		const image = new Image();
		image.src = 'images/tower.png';

		this.animation = new Animation({
			image: image,
			frameWidth: 120,
			frameHeight: 180,
			frameCenterX: 60,
			frameCenterY: 160,
			framesPerSecond: 24,
			channel: 0,
			subChannel: 0,
			framesPerChannel: [1, 40]
		});

	}
	tick() {
		const timeNow = getTime();
		const deltaTime = timeNow - this.lastMoveTime;
		this.lastMoveTime = timeNow;

		if (this.lives < 0) {
			this.animation.setChannel({channel: 1});
		}
		this.animation.move({time: deltaTime});
	}

	hit() {
		this.lives -= 1;
	}

	draw() {
		//this.footprint.draw({canvas: this.game.canvas});
		this.animation.drawCurrentFrame({
			canvas: this.game.canvas,
			x: this.position.x,
			y: this.position.y
		});
	}

	collides({x, y}) {
		const xDistance = Math.abs(this.position.x - x);
		const yDistance = Math.abs(this.position.y - y);
		const distance = Math.sqrt(Math.pow(xDistance, 2) + Math.pow(yDistance, 2));
		const radius = 70;
		return distance < radius;
	}

}

class HeroSprite {
	constructor({game, position}) {
		this.game = game;
		this.position = new Vector(position);
		this.target = this.position;
		this.velocity = 80;
		this.rotationPerSecond = 2;
		this.lastMoveTime = getTime()
		this.lastAttackTime = getTime()
		this.attacksPerSecond = 1;
		this.direction = new Angle({radians: 0});
		this.width = 100;
		this.height = 120;
		this.loadAnimations();
	}
	
	loadAnimations() {
		const image = new Image();
		image.src = 'images/knight.png'

		this.animation = new Animation({
			image: image,
			frameWidth: this.width,
			frameHeight: this.height,
			frameCenterX: 50,
			frameCenterY: 110,
			framesPerSecond: 24,
			channel: 0,
			subChannel: 16,
			framesPerChannel: [1, 20, 50]
		});
	}
	
	setTarget(position) {
		this.target = new Vector({
			x: Math.round(position.x),
			y: Math.round(position.y)
		});

	}

	calculateNewDirection({vectorToTarget, deltaTime}) {
		if (vectorToTarget.getSize() === 0) {
			return this.direction;
		}
		const targetDirection = vectorToTarget.getAngle();
		const deltaDirection = targetDirection.minus({angle: this.direction});
		const deltaDirectionComplement = deltaDirection.getComplement();

		const shortDeltaDirection = deltaDirection.getSize() < deltaDirectionComplement.getSize()
			? deltaDirection
			: deltaDirectionComplement;

		const angularSpeed = 2 * Math.PI * this.rotationPerSecond;
		const rotationStep = shortDeltaDirection.getUnitAngle().multiply({constant: angularSpeed * deltaTime/1000});

		if (rotationStep.getSize() > shortDeltaDirection.getSize()) {
			return targetDirection;
		} else {
			 return this.direction.plus({angle: rotationStep})
		}
	}

	calculateSeparationVector({step}) {
		const distanceSeparationFieldRadius = 75;
		let separationVector = new Vector({x: 0, y: 0})


		const spriteDifferences = this.game.heroSprites
			.filter(heroSprite => heroSprite !== this)
			.map(heroSprite => heroSprite.position.minus({vector: this.position}))
			.filter(difference => step.dot({vector: difference}) > 0)

		if (spriteDifferences.length > 0) {

			const closestSpriteDifference = spriteDifferences.reduce((differenceA, differenceB) =>
				differenceA.getSize() < differenceB.getSize() ? differenceA : differenceB
			);

			const closestSpriteDistance = closestSpriteDifference.getSize();
			if (closestSpriteDistance < distanceSeparationFieldRadius) {
				const separationFieldIntensity = 1 - closestSpriteDistance / distanceSeparationFieldRadius;

				const stepProjectedIntoDistance = closestSpriteDifference.getUnitVector().multiply({
					scalar: closestSpriteDifference.getUnitVector().dot({vector: step})
				});

				separationVector = stepProjectedIntoDistance.multiply({scalar: -separationFieldIntensity});
				/*console.log('step: ' + JSON.stringify(step));
				console.log('distance: ' + JSON.stringify(closestSpriteDifference));
				console.log('stepProjectedIntoDistance: ' + JSON.stringify(stepProjectedIntoDistance))
				console.log('separationVector: ' + JSON.stringify(separationVector));
				console.log('separation field intensity: ' + separationFieldIntensity);*/
				debugger;

			}
		}

		return separationVector;
	}

	calculateNewPosition({vectorToTarget, deltaTime, target}) {
		let stepLength = this.velocity * deltaTime / 1000;
		const vectorToTargetSize = vectorToTarget.getSize();

		if (vectorToTargetSize <= stepLength) {
			stepLength = vectorToTargetSize;
			//return target;

		}
		let step = vectorToTargetSize > 0
			? vectorToTarget.getUnitVector().multiply({scalar: stepLength})
			: new Vector({x: 0, y: 0});


		const separationVector = this.calculateSeparationVector({deltaTime, step});
		/*this.game.canvas.drawLine({
			pointA: this.position,
			pointB: this.position.plus({vector: separationVector.multiply({scalar: 1000})}),
			color: 'black',
			lineWidth: 2
		})*/

		step = step.plus({vector: separationVector});



		return this.position.plus({vector: step });

	}


	tick() {
		let targetCollides = true;
		while (targetCollides) {
			const collision_size = Math.min(...this.game.heroSprites
				.filter(heroSprite => heroSprite !== this)
				.filter(heroSprite => heroSprite.collides(this.target))
				.map(heroSprite => heroSprite.position.minus({vector: this.target}).getSize()), 1000
			);

			targetCollides = collision_size < this.position.minus({vector: this.target}).getSize()

			if (!targetCollides) {
				targetCollides = this.game.gameMap.mapObjects.some(mapObject => mapObject.collides(this.target));
			}

			if (targetCollides) {
				const xShift = Math.floor(Math.random() * 3) - 1;
				const yShift = Math.floor(Math.random() * 3) - 1;
				this.target = this.target.plus({vector: new Vector({x: xShift * 3, y: yShift * 3})})
			}
		}






		let nextTarget = null;
		const shortestPath = this.game.gameMap.getPaths(this.game.canvas, this.position.round(), this.target);
		nextTarget = this.target;
			//console.log(shortestPath.length);
			//console.log(JSON.stringify(shortestPath));
		if (shortestPath.length > 1) {
			nextTarget = shortestPath[1];
		}

		//console.log(JSON.stringify(nextTarget));



		const timeNow = getTime();
		const deltaTime = timeNow - this.lastMoveTime;
		this.lastMoveTime = timeNow;

		const vectorToTarget = nextTarget.minus({vector: this.position});

		this.direction = this.calculateNewDirection({vectorToTarget, deltaTime});
		const subChannel = this.direction.convert({
			numberOfUnitsInFullRotation: 32,
			offset: 16}
		);
		this.animation.setSubChannel({subChannel});

		const newPosition = this.calculateNewPosition({vectorToTarget, deltaTime, target: nextTarget});
		if (!this.position.equals({vector: newPosition})) {
			//const collision_object = obstacles.find(obstacle => obstacle.collides(newPosition))
			const collision_object = null;
			if (!collision_object) {
				this.position = newPosition;
				this.animation.setChannel({channel: 1})
			} else {
				if ((timeNow - this.lastAttackTime) * this.attacksPerSecond > 1000) {
					this.lastAttackTime = timeNow;
					collision_object.hit();
				}
				this.animation.setChannel({channel: 2});
			}
		} else {
			this.animation.setChannel({channel: 0});
		}
		this.animation.move({time: deltaTime});
	}

	draw() {
		this.animation.drawCurrentFrame({
			canvas: this.game.canvas,
			x: this.position.x,
			y: this.position.y
		});
	}

	collides({x, y}) {
		const xDistance = Math.abs(this.position.x - x);
		const yDistance = Math.abs(this.position.y - y);
		const distance = Math.sqrt(Math.pow(xDistance, 2) + Math.pow(yDistance, 2));
		const radius = 20;
		return distance < radius;
	}
}

class HexagonFootPrint {
	constructor({center, radius}) {
		this.hexagonPath = new Hexagon({center, radius});
		//this.hexagonConstrain = new Hexagon({center, radius: radius - 2})

		this.constrainLines = this.hexagonPath.points.map(point => new Line({
			pointA: center,
			pointB: point
		}));
	}


	getPathPoints() {
		return this.hexagonPath.points;
	}

	intersects({line}) {
		return this.constrainLines.some(constrainLine => constrainLine.intersects({line})
			&& !constrainLine.pointB.equals({vector: line.pointA})
			&& !constrainLine.pointB.equals({vector: line.pointB})
		);
	}


	draw({canvas}) {
		canvas.drawPolygon({points: this.hexagonPath.points, color: 'yellow'});

		for (const constrainLine of this.constrainLines) {
			canvas.drawLine({
				pointA: constrainLine.pointA,
				pointB: constrainLine.pointB,
				color: 'black'
			})
		}
	}
}

const game = new Game({canvas, width: 1900, height: 900});
