function toIsometric(position) {
    return {
        x: position.x,
        y: position.y * Math.sin(Math.PI / 6)
    };
}

function fromIsometric(position) {
    return {
        x: position.x,
        y: position.y / Math.sin(Math.PI / 6)
    };
}

export class IsometricCanvas {
    constructor({browserCanvas, height, width}) {
        this.browserCanvas = browserCanvas;
        this.height = height;
        this.width = width;
        this.browserCanvas.width = this.width;
        this.browserCanvas.height = this.height;
        this.drawingContext = this.browserCanvas.getContext('2d');
    }

    static getCanvas() {
        return new IsometricCanvas({
            browserCanvas: document.getElementById('gameCanvas'),
            height: 900,
            width: 1900
        });
    }

    redrawBackground({color}) {
        this.drawingContext.fillStyle = color;
        this.drawingContext.fillRect(0, 0, this.width, this.height);
    }

    drawPolygon({points, color}) {
        const isometricPoints = points.map(point => toIsometric(point))

        this.drawingContext.fillStyle = color;
        this.drawingContext.beginPath();
        this.drawingContext.moveTo(isometricPoints[0].x, isometricPoints[0].y);
        isometricPoints
            .slice(1)
            .forEach(point => this.drawingContext.lineTo(point.x, point.y));

        this.drawingContext.closePath();
        this.drawingContext.fill();
    }

    drawLine({pointA, pointB, color, lineWidth}) {
        const isometricPointA = toIsometric(pointA);
        const isometricPointB = toIsometric(pointB);
        this.drawingContext.strokeStyle = color;

        this.drawingContext.lineWidth = lineWidth ? lineWidth : 1;
        this.drawingContext.beginPath();
        this.drawingContext.moveTo(isometricPointA.x, isometricPointA.y);
        this.drawingContext.lineTo(isometricPointB.x, isometricPointB.y);
        this.drawingContext.stroke();
    }

    drawImage({image, sx, sy, cx, cy, sWidth, sHeight, dx, dy, dWidth, dHeight}) {
        const isometricDestination = toIsometric({x:dx, y: dy})
        this.drawingContext.drawImage(
            image,
            sx,
            sy,
            sWidth,
            sHeight,
            isometricDestination.x - cx,
            isometricDestination.y - cy,
            dWidth,
            dHeight
        );
    }

    addClickListener({listener}) {
        const canvasBoundingRect = this.browserCanvas.getBoundingClientRect();
        console.log(canvasBoundingRect);
        this.browserCanvas.addEventListener('click', (event) =>  listener(fromIsometric({
            x: event.clientX - canvasBoundingRect.left,
            y: event.clientY - canvasBoundingRect.top
        })));
    }
}