let ccValues = {}
let midiReady = false

const SCRUB_CC = 77
const SPEED_CC = 78
const SIZE_CC = 79
const COLOR_CC = 80
const WAVE_CC = 81
const SAVE_CC = 0
const COLOR2_CC = 82

let currentColor = 255

const chars = ['.', ',', '⢁', ':', '-', '=', '+', '*', '⣴', '#', '%', '@', '⣿']
// const chars = ['░', '▒', '▓']
let currentStep = 0
let speedStep = 5
let fontSize = 32

let streams = [[]]
const maxLines = 100
let scrollY = 0

let waveTime = 0
let waveStrength = 0

let frameCounter = 0

let wobbleTime = 0
let lensRadius = 300
let lensStrength = 40

let background_color = 0

let recorder
let recordedChunks = []
let isRecording = false
let canvasStream

function setup() {
    let h = windowHeight
    let w = floor(h * 2 / 3)

    let canvas = createCanvas(w, h)
    canvas.style('display', 'block')
    canvas.style('position', 'absolute')
    canvas.style('left', '50%')
    canvas.style('top', '50%')
    canvas.style('transform', 'translate(-50%, -50%)')

    textFont('monospace')
    textAlign(LEFT, TOP)
    textSize(fontSize)

    for (let i = 0; i < 128; i++) ccValues[i] = 0

    if (navigator.requestMIDIAccess) {
        navigator.requestMIDIAccess().then(onMIDISuccess)
    }

}


function startRecording() {
    if (isRecording) return;

    canvasStream = document.querySelector('canvas').captureStream(60); // 60 FPS
    recordedChunks = [];

    recorder = new MediaRecorder(canvasStream, {
        mimeType: 'video/webm; codecs=vp9'
    });

    recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
    };

    recorder.onstop = saveVideo;

    recorder.start();
    isRecording = true;
    console.log("Recording started");
}

function stopRecording() {
    if (!isRecording) return;

    recorder.stop();
    isRecording = false;
    console.log("Recording stopped");
}

function saveVideo() {
    const blob = new Blob(recordedChunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'canvasRecording.webm';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function onMIDISuccess(midi) {
    for (let input of midi.inputs.values()) {
        input.onmidimessage = onMIDIMessage
    }
    midiReady = true
}

function onMIDIMessage(msg) {
    let [status, data1, data2] = msg.data
    let type = status & 0xf0

    console.log(data1, data2)

    if (type === 176) {
        ccValues[data1] = data2

        if (data1 === SCRUB_CC) {
            currentStep = floor(map(data2, 0, 127, 0, chars.length))
            currentStep = constrain(currentStep, 0, chars.length - 1)
        }

        if (data1 === SPEED_CC) {
            speedStep = floor(map(data2, 0, 127, 10, 1))
            speedStep = constrain(speedStep, 1, 10)
        }

        if (data1 === SIZE_CC) {
            fontSize = floor(map(data2, 0, 127, 16, 128))
            textSize(fontSize)
        }

        if (data1 === COLOR_CC) {
            currentColor = floor(map(data2, 0, 127, 0, 255))
        }

        if (data1 === WAVE_CC) {
            waveStrength = floor(map(data2, 0, 127, 0, 200))
        }

        if (data1 === COLOR2_CC) {
            background_color = floor(map(data2, 0, 127, 0, 255))
            // console.log(background)
        }

    }
}

function keyTyped() {
    if (key === 's') {
        saveCanvas('myCanvas', 'jpg');
        // requestVideoSave();
        print("saving image");
    }
    if (key === 'r') {
        if (!isRecording) startRecording();
        else stopRecording();
    }
    return false;
}

function draw() {
    background(background_color)
    // background(10)

    frameCounter++
    if (frameCounter >= speedStep) {
        frameCounter = 0

        if (streams.length === 0) streams.push([])
        let currentLine = streams[streams.length - 1]

        currentLine.push({
            char: chars[currentStep],
            color: currentColor
        })

        let charWidth = textWidth('W')
        if (currentLine.length * charWidth > width) {
            streams.push([])
        }
    }

    let lineHeight = fontSize * 1.2
    let visibleLines = floor(height / lineHeight)

    let targetScroll = max(0, (streams.length - visibleLines) * lineHeight)
    scrollY = lerp(scrollY, targetScroll, 0.05)

    waveTime += 0.02

    let charWidth = textWidth('W')

    for (let i = 0; i < streams.length; i++) {
        let baseY = i * lineHeight - scrollY
        let line = streams[i]

        for (let j = 0; j < line.length; j++) {
            let baseX = j * charWidth

            let nx = baseX * 0.01
            let ny = baseY * 0.01

            let waveX =
                sin(ny * 2 + waveTime) *
                waveStrength *
                noise(nx, ny, waveTime)

            let waveY =
                cos(nx * 2 + waveTime * 1.3) *
                waveStrength *
                noise(nx + 100, ny + 100, waveTime)

            fill(line[j].color)
            text(
                line[j].char,
                baseX + waveX,
                baseY + waveY
            )
        }
    }

    if (!midiReady) {
        fill(255)
        textSize(16)
        textAlign(CENTER, CENTER)
        text("Waiting for MIDI access", width / 2, height / 2)
        textAlign(LEFT, TOP)
        textSize(fontSize)
    }
}
