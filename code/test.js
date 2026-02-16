let ccValues = {}
let midiReady = false

function setup() {
    createCanvas(windowWidth, windowHeight)
    for (let i = 0; i < 128; i++) ccValues[i] = 0
    if (navigator.requestMIDIAccess) {
        navigator.requestMIDIAccess().then(onMIDISuccess)
    }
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
    //check if its a midi slider/knob
    if (type === 176) {
        //check which one it is
        if (data1 === 80) {
            //map 0 to 127 to the value you want
            currentStep = floor(map(data2, 0, 127, 0, chars.length))
            currentStep = constrain(currentStep, 0, chars.length - 1)
        }
    }
    console.log(msg.data)
}

function draw() {
    background(10)
    let keys = Object.keys(ccValues)
    let barWidth = width / keys.length
    for (let i = 0; i < keys.length; i++) {
        let v = ccValues[keys[i]]
        let h = map(v, 0, 127, 0, height)
        fill(100, 200, 255)
        rect(i * barWidth, height - h, barWidth - 1, h)
    }
    if (!midiReady) {
        fill(255)
        textAlign(CENTER, CENTER)
        textSize(16)
        text("Waiting for MIDI access", width / 2, height / 2)
    }
}

