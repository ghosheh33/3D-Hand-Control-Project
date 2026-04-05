const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.domElement.id = 'sceneCanvas';
document.body.appendChild(renderer.domElement);

let currentModelGroup = new THREE.Group();
scene.add(currentModelGroup);

// Default Earth Model
const earthGeometry = new THREE.SphereGeometry(2, 64, 64);
const textureLoader = new THREE.TextureLoader();
const earthMaterial = new THREE.MeshPhongMaterial({
    map: textureLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
});
const defaultEarth = new THREE.Mesh(earthGeometry, earthMaterial);
currentModelGroup.add(defaultEarth);

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);
const pointLight = new THREE.PointLight(0xffffff, 1.2);
pointLight.position.set(5, 3, 5);
scene.add(pointLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
directionalLight.position.set(-5, 5, 5);
scene.add(directionalLight);

camera.position.z = 8;

// 2. Control Variables
let targetRotationX = 0;
let targetRotationY = 0;
let targetZoom = 8;

let dragStartX = null;
let dragStartY = null;
let zoomStartY = null;

const ROTATION_SENSITIVITY = 6.0; 
const ZOOM_SENSITIVITY = 15.0; 
const MIN_ZOOM = 2.2;
const MAX_ZOOM = 15;
const DEADZONE = 0.002; 
const GRAB_THRESHOLD = 0.05; 

window.addEventListener('resize', () => {
    renderer.setSize(window.innerWidth, window.innerHeight);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
});

function animate() {
    requestAnimationFrame(animate);

    currentModelGroup.rotation.y += (targetRotationY - currentModelGroup.rotation.y) * 0.1;
    currentModelGroup.rotation.x += (targetRotationX - currentModelGroup.rotation.x) * 0.1;
    camera.position.z += (targetZoom - camera.position.z) * 0.1;

    renderer.render(scene, camera);
}
animate();

// 3. MediaPipe Setup
const videoElement = document.getElementById('videoElement');
const guidesCanvas = document.getElementById('guidesCanvas');
const canvasCtx = guidesCanvas.getContext('2d');
const loadingElement = document.getElementById('loading');
const cameraContainer = document.getElementById('cameraContainer');

guidesCanvas.width = 480;
guidesCanvas.height = 270;

const hands = new Hands({
    locateFile: (file) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
    }
});

hands.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.7
});

// 4. Hand Tracking Logic
hands.onResults((results) => {
    canvasCtx.clearRect(0, 0, guidesCanvas.width, guidesCanvas.height);

    let rotationHand = null;
    let zoomHand = null;

    if (results.multiHandLandmarks && results.multiHandedness) {
        for (let i = 0; i < results.multiHandLandmarks.length; i++) {
            const landmarks = results.multiHandLandmarks[i];
            const handLabel = results.multiHandedness[i].label; 

            if (handLabel === 'Left') {
                rotationHand = landmarks;
            } else {
                zoomHand = landmarks;
            }
        }
    }

    // Right Hand (Rotation)
    if (rotationHand) {
        const thumb = rotationHand[4];
        const index = rotationHand[8];

        const dx = thumb.x - index.x;
        const dy = thumb.y - index.y;
        const distance = Math.sqrt(dx*dx + dy*dy);
        
        const isGrabbing = distance < GRAB_THRESHOLD;

        canvasCtx.fillStyle = isGrabbing ? '#ff0000' : '#00ff00';
        
        [thumb, index].forEach(point => {
            const x = point.x * guidesCanvas.width;
            const y = point.y * guidesCanvas.height;
            canvasCtx.beginPath();
            canvasCtx.arc(x, y, 6, 0, 2 * Math.PI);
            canvasCtx.fill();
            canvasCtx.strokeStyle = '#ffffff';
            canvasCtx.lineWidth = 2;
            canvasCtx.stroke();
        });

        const centerX = (thumb.x + index.x) / 2;
        const centerY = (thumb.y + index.y) / 2;

        if (isGrabbing) {
            if (dragStartX !== null && dragStartY !== null) {
                const deltaX = centerX - dragStartX;
                const deltaY = centerY - dragStartY;
                
                if (Math.abs(deltaX) > DEADZONE) {
                    targetRotationY -= deltaX * ROTATION_SENSITIVITY;
                }
                if (Math.abs(deltaY) > DEADZONE) {
                    targetRotationX += deltaY * ROTATION_SENSITIVITY;
                }
            }
            dragStartX = centerX;
            dragStartY = centerY;
        } else {
            dragStartX = null;
            dragStartY = null;
        }
    } else {
        dragStartX = null;
        dragStartY = null;
    }

    // Left Hand (Zoom)
    if (zoomHand) {
        const thumb = zoomHand[4];
        const index = zoomHand[8];

        const dx = thumb.x - index.x;
        const dy = thumb.y - index.y;
        const distance = Math.sqrt(dx*dx + dy*dy);
        
        const isGrabbing = distance < GRAB_THRESHOLD;

        canvasCtx.fillStyle = isGrabbing ? '#00aaff' : '#00ff00';
        
        [thumb, index].forEach(point => {
            const x = point.x * guidesCanvas.width;
            const y = point.y * guidesCanvas.height;
            canvasCtx.beginPath();
            canvasCtx.arc(x, y, 6, 0, 2 * Math.PI);
            canvasCtx.fill();
            canvasCtx.strokeStyle = '#ffffff';
            canvasCtx.lineWidth = 2;
            canvasCtx.stroke();
        });

        const centerY = (thumb.y + index.y) / 2;

        if (isGrabbing) {
            if (zoomStartY !== null) {
                const deltaY = centerY - zoomStartY;
                
                if (Math.abs(deltaY) > DEADZONE) {
                    targetZoom += deltaY * ZOOM_SENSITIVITY;
                }
                
                if(targetZoom < MIN_ZOOM) targetZoom = MIN_ZOOM;
                if(targetZoom > MAX_ZOOM) targetZoom = MAX_ZOOM;
            }
            zoomStartY = centerY;
        } else {
            zoomStartY = null;
        }
    } else {
        zoomStartY = null;
    }
});

// 5. Camera Controls
const cameraUtils = new Camera(videoElement, {
    onFrame: async () => {
        await hands.send({ image: videoElement });
    },
    width: 1280, 
    height: 720  
});

cameraUtils.start().then(() => {
    loadingElement.style.display = 'none';
}).catch(err => {
    console.error("Camera Error: ", err);
    loadingElement.innerText = "Please allow camera access.";
});

const toggleCameraBtn = document.getElementById('toggleCameraBtn');
let isCameraActive = true;

toggleCameraBtn.addEventListener('click', () => {
    if (isCameraActive) {
        cameraContainer.style.display = 'none';
        const stream = videoElement.srcObject;
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
        toggleCameraBtn.innerText = 'Turn On Camera';
        isCameraActive = false;
    } else {
        cameraContainer.style.display = 'block';
        cameraUtils.start();
        toggleCameraBtn.innerText = 'Turn Off Camera';
        isCameraActive = true;
    }
});

// 6. Model Upload
const gltfLoader = new THREE.GLTFLoader();
const modelUploadInput = document.getElementById('modelUpload');

modelUploadInput.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const fileUrl = URL.createObjectURL(file);
    loadingElement.innerText = "Loading model...";
    loadingElement.style.display = 'block';

    gltfLoader.load(fileUrl, (gltf) => {
        while(currentModelGroup.children.length > 0){ 
            currentModelGroup.remove(currentModelGroup.children[0]); 
        }

        const newModel = gltf.scene;

        const box = new THREE.Box3().setFromObject(newModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3()).length();

        newModel.position.x += (newModel.position.x - center.x);
        newModel.position.y += (newModel.position.y - center.y);
        newModel.position.z += (newModel.position.z - center.z);

        const scale = 4 / size;
        newModel.scale.set(scale, scale, scale);

        currentModelGroup.add(newModel);
        
        targetRotationX = 0;
        targetRotationY = 0;
        targetZoom = 8;

        loadingElement.style.display = 'none';
    }, undefined, (error) => {
        console.error("Error loading model:", error);
        loadingElement.innerText = "Error loading model.";
        setTimeout(() => { loadingElement.style.display = 'none'; }, 3000);
    });
});