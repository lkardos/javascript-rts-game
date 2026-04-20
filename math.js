export class Vector {
    constructor({x, y}) {
        this.x = x;
        this.y = y;
    }

    getSize() {
        return Math.sqrt(this.x**2 + this.y**2);
    }

    getUnitVector() {
        const size = this.getSize();
        return new Vector({x: this.x / size, y: this.y / size});
    }

    minus({vector}) {
        return new Vector({x: this.x - vector.x, y: this.y - vector.y});
    }

    plus({vector}) {
        return new Vector({x: this.x + vector.x, y: this.y + vector.y});
    }

    dot({vector}) {
        return this.x * vector.x + this.y * vector.y;
    }

    multiply({scalar}) {
        return new Vector({x: this.x * scalar, y: this.y * scalar});
    }

    divide({scalar}) {
        return new Vector({x: this.x / scalar, y: this.y / scalar});
    }

    getAngle() {
        return new Angle({radians:  Math.atan2(-this.y, this.x)})
    }

    rotate({angle}) {
        return angle.getRotationMatrix().multiply({vector: this});
    }

    round() {
        return new Vector({x: Math.round(this.x), y: Math.round(this.y)});
    }

    equals({vector: vector}) {
        return this.x === vector.x && this.y === vector.y;
    }
}

export class Angle {
    constructor({radians}) {
        this.radians = radians;
    }

    getComplement() {
        return new Angle({radians: (2 * Math.PI - Math.abs(this.radians)) * -Math.sign(this.radians)});
    }

    _plusRadians({radians}) {
        const radiansSum = this.radians + radians;
        if (radiansSum > Math.PI) {
            return new Angle({radians: radiansSum - 2 * Math.PI});
        } else if (radiansSum < -Math.PI) {
            return new Angle({radians: radiansSum + 2 * Math.PI});
        }
        return new Angle({radians: radiansSum});
    }

    plus({angle}) {
        return this._plusRadians({radians: angle.radians});
    }

    minus({angle}) {
        return this._plusRadians({radians: -angle.radians});
    }

    multiply({constant}) {
        return new Angle({radians: this.radians * constant});
    }

    getUnitAngle() {
        return new Angle({radians: Math.sign(this.radians)});
    }

    getSize() {
        return Math.abs(this.radians);
    }

    convert({numberOfUnitsInFullRotation, offset}) {
        const numberOfUnitsInHalfRotation = numberOfUnitsInFullRotation / 2;
        return Math.round(numberOfUnitsInHalfRotation * this.radians / Math.PI + offset)
            % numberOfUnitsInFullRotation;
    }

    getRotationMatrix() {
        return new Matrix({
                m_11: Math.cos(this.radians), m_12: -Math.sin(this.radians),
                m_21: Math.sin(this.radians), m_22: Math.cos(this.radians)
            }
        )
    }
}

export class Matrix {
    constructor({m_11, m_12, m_21, m_22}) {
        this.m_11 = m_11;
        this.m_12 = m_12;
        this.m_21 = m_21;
        this.m_22 = m_22;
    }

    multiply({vector}) {
        return new Vector({
            x: this.m_11 * vector.x + this.m_12 * vector.y,
            y: this.m_21 * vector.x + this.m_22 * vector.y,
        })
    }

    getDeterminant() {
        return this.m_11 * this.m_22 - this.m_12 * this.m_21;
    }

    _getInverseMultipliedByDeterminant() {
        return new Matrix({
            m_11: this.m_22, m_12: -this.m_12,
            m_21: -this.m_21, m_22: this.m_11
        })
    }

    solveFor({vector}) {
        return this._getInverseMultipliedByDeterminant()
            .multiply({vector})
            .divide({scalar: this.getDeterminant()});
    }
}

export class Line {
    constructor({pointA, pointB, label}) {
        this.pointA = pointA;
        this.pointB = pointB;
        this.label = label; //debug info
    }

    getLength() {
        return this.pointB.minus({vector: this.pointA}).getSize();
    }

    intersects({line}) {
        const lineVector1 = this.pointB.minus({vector: this.pointA});
        const lineVector2 = line.pointB.minus({vector: line.pointA});

        const vectorMatrix = new Matrix({
            m_11: lineVector1.x, m_12: -lineVector2.x,
            m_21: lineVector1.y, m_22: -lineVector2.y
        });

        if (vectorMatrix.getDeterminant() === 0) {
            return false
        }

        const parameterVector = vectorMatrix.solveFor({vector: line.pointA.minus({vector: this.pointA})});

        return parameterVector.x >= 0 && parameterVector.x <= 1
            && parameterVector.y >= 0 && parameterVector.y <= 1;
    }
}

export class Hexagon {
    constructor({center, radius}) {
        const radiusVector = new Vector({x: radius, y: 0});
        const sixthOfCircleInRadians = 2 * Math.PI / 6;
        this.points = [];
        for (let i = 0; i < 6; i++) {
            const rotation = new Angle({radians:  i * sixthOfCircleInRadians})
            this.points.push(
                center.plus({vector: radiusVector.rotate({angle: rotation})}).round()
            );
        }
        this.lines = [];
        for (let i = 0; i < 6; i++) {
            this.lines.push(
                new Line({pointA: this.points[i], pointB: this.points[(i + 1) % 6]})
            )
        }
    }

    intersects({line}) {
        return this.lines
            .some(hexagonLine => hexagonLine.intersects({line}))
    }
}



