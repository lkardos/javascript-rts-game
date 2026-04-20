export class Animation {
    constructor({image, frameWidth, frameHeight, framesPerSecond, channel, subChannel, framesPerChannel, debug,
                frameCenterX, frameCenterY}) {
        this.animationTime = 0;
        this.channel = channel;
        this.subChannel = subChannel;
        this.image = image;
        this.frameWidth = frameWidth;
        this.frameHeight = frameHeight;
        this.framesPerSecond = framesPerSecond;
        this.framesPerChannel = framesPerChannel;
        this.frameCenterX = frameCenterX;
        this.frameCenterY = frameCenterY;
        this.debug = debug;
    }

    drawCurrentFrame({canvas, x, y}) {
        let frame = Math.round(this.animationTime/1000 * this.framesPerSecond) % this.framesPerChannel[this.channel];

        if (this.debug) {
            console.log('frame: ' + frame);
        }

        canvas.drawImage({
            image: this.image,
            sx: this.subChannel * this.frameWidth,
            sy: (frame + this.framesPerChannel.slice(0, this.channel).reduce((a, b) => a + b, 0)) * this.frameHeight,
            cx: this.frameCenterX,
            cy: this.frameCenterY,
            sWidth: this.frameWidth,
            sHeight: this.frameHeight,
            dx: x,
            dy: y,
            dWidth: this.frameWidth,
            dHeight: this.frameHeight
        });
    }

    move({time}) {
        this.animationTime += time;
    }

    setChannel({channel}) {
        if (this.channel !== channel) {
            this.channel = channel;
            this.animationTime = 0;
        }
    }

    setSubChannel({subChannel}) {
        this.subChannel = subChannel;
    }
}