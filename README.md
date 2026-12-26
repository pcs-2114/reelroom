# Reelroom

Turn a folder of photos and videos into a vertical highlight reel in your browser. Reelroom picks candidate moments, aligns landscape and portrait footage to a shared frame, and lets you adjust each cut before exporting.

**Local inference · MobileNetV2 · ONNX Runtime Web · OpenCV.js · React and TypeScript**

## Try it locally

Install Node.js 22+, npm, curl and Python 3. From the repository root, install dependencies, build the editor and start a local server. The first build downloads MobileNetV2 from the ONNX Model Zoo and copies OpenCV and the ONNX runtime from npm packages. It verifies all three files against SHA-256 checksums. Once built, the editor can run locally offline.

```sh
npm ci
npm run build
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist
```

On Windows, replace `python3` with `py`. Open [localhost:8765](http://127.0.0.1:8765/) in Chrome or Edge. Opening the HTML directly can block model loading.

1. Choose **Try sample** to test duplicate filtering with generated artwork, or **Add media** to select local files.
2. Use **Adaptive** pacing and **Align · 9:16 reel** for mixed orientations. Choose **Cinema** for a horizontal strip.
3. In **Review cuts**, inspect the framing, move a clip's start time, rotate footage or adjust the crop. A full-height portrait crop removes the sides of a wide shot. Choose **Full shot + blur** to preserve them.
4. Optionally select a soundtrack and enter one caption per cut. Source clips are muted.
5. Preview, then export and save. Keep the tab visible throughout real-time rendering.

## How the editor selects highlights

| Stage | Implementation |
| --- | --- |
| Sample | Seek to roughly two frames per second, capped at 120 samples per video. |
| Analyze | Run MobileNetV2 on 224 × 224 inputs in WebAssembly. Measure edges and exposure with OpenCV.js. |
| Rank | Compare neighboring frame fingerprints to estimate visual change. Rank windows using detail, exposure, movement and classifier confidence. |
| Select | Filter visually similar shots and pick up to five non-overlapping moments per video within the duration budget. |
| Frame | Estimate a focal point from edge density and use it to position a stable crop for each shot. |
| Render | Draw the timeline on Canvas and record the stream with MediaRecorder. The browser determines MP4 or WebM support. |

The classifier estimates image labels. Highlight ranking and crop positioning are heuristics. A camera shake can look like action, and a high-detail background can attract the crop. Review the suggested cuts, especially for fast events or moving subjects.

## Privacy and deployment

The editor reads selected files through browser APIs. Media and rendering stay on the device. The app requests its model, class labels and runtime from the same origin. No AI API key or upload server is required.

Optional IndexedDB storage keeps file fingerprints, predicted labels, scores and timing information for reuse. Choose **Erase saved analysis** to clear it. **Clear** removes the current selection. A web host can still log requests for the application assets.

To self-host, build first and serve the contents of `dist/` over HTTPS with WebAssembly support. Keep the asset paths together. The model and runtime make the initial download relatively large.

## Development

Use Node.js and npm to rebuild the analysis panel and run the framing tests.

```sh
npm ci
npm run build
npm test
```

| File | Purpose |
| --- | --- |
| [analysis.tsx](analysis.tsx) | Model loading, frame analysis, IndexedDB and the React results panel |
| [dist/moments.js](dist/moments.js) | Scene boundaries, highlight ranking and crop geometry |
| [dist/index.html](dist/index.html) | Editor UI, timeline controls, preview and export |
| [dist/demo.js](dist/demo.js) | Local sample generator |
| [tests/framing.cjs](tests/framing.cjs) | 72 canvas framing cases across orientations, rotations and crop positions, plus a focal-point check |

The tests exercise rendering geometry. Browser codec support and export performance require separate device testing.

## Third-party components

See [third-party notices](dist/licenses.txt). Bundled resources include [MobileNetV2 from ONNX Model Zoo](https://github.com/onnx/models/tree/main/validated/vision/classification/mobilenet), [ImageNet labels from PyTorch Hub](https://github.com/pytorch/hub/blob/master/imagenet_classes.txt), [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), [OpenCV.js](https://github.com/opencv/opencv) and [React](https://github.com/facebook/react).
