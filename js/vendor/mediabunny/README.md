# Mediabunny (vendored, trimmed)

Used by `js/reel.js` to turn the Reel video into an MP4 file in the host's browser (WebCodecs + MP4 muxing). Loaded only when a host presses *Make reel video*.

- `mediabunny.min.js`: Mediabunny 1.66.5 (MPL-2.0, https://github.com/Vanilagy/mediabunny), only the parts the reel needs, exposed as `window.IXMediabunny`.
- `mediabunny-aac.min.js`: @mediabunny/aac-encoder 1.66.5 (MPL-2.0; contains FFmpeg's AAC encoder, LGPL-2.1, compiled to WebAssembly), exposed as `window.IXMediabunnyAac`. Loaded only on browsers that can't encode AAC sound themselves (for example Firefox and Linux Chromium).

Both files are unmodified library code. The source is the npm packages above. To rebuild:

```bash
npm i esbuild mediabunny@1.66.5 @mediabunny/aac-encoder@1.66.5
# entry.js:  export { Output, Mp4OutputFormat, BufferTarget, CanvasSource, AudioBufferSource, QUALITY_MEDIUM, QUALITY_HIGH, canEncodeVideo, canEncodeAudio, Logging, CustomAudioEncoder, EncodedPacket, registerEncoder } from 'mediabunny';
npx esbuild entry.js --bundle --minify --format=iife --global-name=IXMediabunny --legal-comments=inline --outfile=mediabunny.min.js
# aac.js:    export { registerAacEncoder } from '@mediabunny/aac-encoder';
#            (resolve the bare 'mediabunny' import to a shim: module.exports = window.IXMediabunny)
npx esbuild aac.js --bundle --minify --format=iife --global-name=IXMediabunnyAac --legal-comments=inline --outfile=mediabunny-aac.min.js
```
