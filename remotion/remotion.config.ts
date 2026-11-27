import {Config} from '@remotion/cli/config';
// WebGL in headless Chrome: "angle" uses your GPU; switch to "swangle" on servers without one.
Config.setChromiumOpenGlRenderer('angle');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setConcurrency(null);
Config.setCodec('h264');
Config.setCrf(16);
