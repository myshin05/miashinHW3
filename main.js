const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  
  let brookNodes = null;
  let oceanNodes = null;

document.getElementById("playBrook").onclick = function () {
  audioCtx.resume();

  if (brookNodes) {
    brookNodes.brownNoise1.stop();
    brookNodes.brownNoise2.stop();
    brookNodes.offset.stop();
    brookNodes = null;
  }

  

  //BROWNNOISE1 - changed some values to get it to sound closer to bubbles
  var bufferSize = 10 * audioCtx.sampleRate,
      noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate),
      output = noiseBuffer.getChannelData(0);

  var lastOut = 0;
  for (var i = 0; i < bufferSize; i++) {
    var brown = Math.random() * 2 - 1;
    output[i] = (lastOut + (0.02 * brown)) / 1.02;
    lastOut = output[i];
    output[i] *= 3.5;
  }

  var brownNoise1 = audioCtx.createBufferSource();
  brownNoise1.buffer = noiseBuffer;
  brownNoise1.loop = true;

  //BROWNNOISE2
  var bufferSize2 = 10 * audioCtx.sampleRate,
      noiseBuffer2 = audioCtx.createBuffer(1, bufferSize2, audioCtx.sampleRate),
      output2 = noiseBuffer2.getChannelData(0);

  var lastOut2 = 0;
  for (var i = 0; i < bufferSize2; i++) {
    var brown2 = Math.random() * 2 - 1;
    output2[i] = (lastOut2 + (0.02 * brown2)) / 1.02;
    lastOut2 = output2[i];
    output2[i] *= 3.5;
  }

  var brownNoise2 = audioCtx.createBufferSource();
  brownNoise2.buffer = noiseBuffer2;
  brownNoise2.loop = true;





  //LPF w/cutoff frequency of 400
  const lpf1 = audioCtx.createBiquadFilter();
  lpf1.type = "lowpass";
  lpf1.frequency.value = 400;
  lpf1.Q.value = 5;

  //LPF w/cutoff frequency of 20
  const lpf2 = audioCtx.createBiquadFilter();
  lpf2.type = "lowpass";
  lpf2.frequency.value = 20;
  lpf2.Q.value = 15;

  //scaling by 400 LPF2 - changed to 500 to match sound better
  const modGain = audioCtx.createGain();
  modGain.gain.value = 500;

  //adding 500 to 2nd LPF - changed to 100 to match closer
  const offset = audioCtx.createConstantSource();
  offset.offset.value = 100;
  offset.start();

  

  const rhpf = audioCtx.createBiquadFilter();

  rhpf.type = "highpass";


  rhpf.Q.value = 33;


  const outGain = audioCtx.createGain();
  outGain.gain.value = 0.1;



  brownNoise1.connect(lpf1);
  lpf1.connect(rhpf);


  brownNoise2.connect(lpf2);
  lpf2.connect(modGain);
  modGain.connect(rhpf.frequency);
  offset.connect(rhpf.frequency);


  rhpf.connect(outGain);
  outGain.connect(audioCtx.destination);

  brownNoise1.start();
  brownNoise2.start();

  brookNodes = {
    brownNoise1,
    brownNoise2,
    offset,
    outGain
  };

};

//START OF ocean & rain
function createNoiseBuffer() {
  const bufferSize = 2 * audioCtx.sampleRate;
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1; 
  }
  return buffer;
}

function playRainOcean() { 
  audioCtx.resume();

  if (oceanNodes) {
    oceanNodes.noise.stop();
    oceanNodes.waveLFO.stop();
    oceanNodes.rainLFO.stop();
    oceanNodes = null;
  }

  const noise = audioCtx.createBufferSource();
  noise.buffer = createNoiseBuffer();
  noise.loop = true;


  const lowpass = audioCtx.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 500; 


  const rainFilter = audioCtx.createBiquadFilter();
  rainFilter.type = "bandpass";
  rainFilter.frequency.value = 1000;
  rainFilter.Q.value = 0.7; 


  const oceanGain = audioCtx.createGain();
  oceanGain.gain.value = 0.4;

  const rainGain = audioCtx.createGain();
  rainGain.gain.value = 0.05;

  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 1;

  const waveLFO = audioCtx.createOscillator();
  const waveGain = audioCtx.createGain();

  waveLFO.frequency.value = 0.15; // slow ocean swell
  waveGain.gain.value = 0.3;

  waveLFO.connect(waveGain);
  waveGain.connect(oceanGain.gain);


  const rainLFO = audioCtx.createOscillator();
  const rainDepth = audioCtx.createGain();

  rainLFO.type = "triangle";
  rainLFO.frequency.value = 0.15; 
  rainDepth.gain.value = 0.01;

  rainLFO.connect(rainDepth);
  rainDepth.connect(rainGain.gain);


  noise.connect(lowpass);
  lowpass.connect(oceanGain);

  noise.connect(rainFilter);
  rainFilter.connect(rainGain);

  oceanGain.connect(masterGain);
  rainGain.connect(masterGain);
  masterGain.connect(audioCtx.destination);

  noise.start();
  waveLFO.start();
  rainLFO.start();

  oceanNodes = {
    noise,
    waveLFO,
    rainLFO,
    masterGain
  };
}

document.getElementById("playOcean").onclick = playRainOcean;


// STOP BUTTONS
document.getElementById("stopOcean").onclick = () => {
  if (!oceanNodes) return;

  const now = audioCtx.currentTime;
  oceanNodes.masterGain.gain.setValueAtTime(oceanNodes.masterGain.gain.value, now);
  oceanNodes.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

  setTimeout(() => {
    oceanNodes.noise.stop();
    oceanNodes.waveLFO.stop();
    oceanNodes.rainLFO.stop();
    oceanNodes = null;
  }, 500);
};

document.getElementById("stopBrook").onclick = () => {
  if (!brookNodes) return;

  const now = audioCtx.currentTime;
  brookNodes.outGain.gain.setValueAtTime(brookNodes.outGain.gain.value, now);
  brookNodes.outGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

  setTimeout(() => {
    brookNodes.brownNoise1.stop();
    brookNodes.brownNoise2.stop();
    brookNodes.offset.stop();
    brookNodes = null;
  }, 500);
};