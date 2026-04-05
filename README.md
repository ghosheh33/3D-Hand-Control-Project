# 3D Hand Gesture Model Viewer

An interactive, client-side web application that allows users to manipulate 3D models using natural hand gestures via their webcam. By combining the rendering power of **Three.js** with the real-time hand tracking capabilities of **Google's MediaPipe**, this project offers a seamless interaction experience right in the browser.

## Features

* **Dual-Hand Control System:**
  * **Right Hand (Drag to Rotate):** Pinch your index finger and thumb together and drag to smoothly rotate the 3D model in any direction.
  * **Left Hand (Drag to Zoom):** Pinch and drag vertically to zoom in and out of the model.
* **Smart Pause / Clutch Mechanic:** Touch your middle finger to your thumb to temporarily pause tracking. This allows you to reposition your hand without moving the model.
* **Deadzone & Jitter Prevention:** Built-in thresholds to ignore micro-movements, ensuring the 3D model remains completely stable when your hands are still.
* **Custom Model Upload:** Load your own `.glb` or `.gltf` 3D models directly from your local machine. The viewer automatically centers and scales the uploaded model to fit the screen.
* **Privacy First:** Includes a toggle button to completely turn off the webcam feed when not in use. Everything runs locally in the browser; no image data is sent to any server.

## Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (No build tools required)
* **3D Rendering:** [Three.js](https://threejs.org/) & GLTFLoader
* **Computer Vision:** [MediaPipe Hands](https://developers.google.com/mediapipe/solutions/vision/hand_landmarker) (by Google)

## Author

**mahmoud ghosheh** - full stack developer  
[https://www.linkedin.com/in/mahmoud-ghosheh/](https://www.linkedin.com/in/mahmoud-ghosheh/)