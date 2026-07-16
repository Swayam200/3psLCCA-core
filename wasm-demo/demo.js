/**
 * 3psLCCA WebAssembly (WASM) UI Controller
 * -------------------------------------------
 * This script handles the user interface (buttons, file uploads) and 
 * delegates all calculation logic to the `ThreePSLCCA` Javascript Wrapper.
 */

// ============================================================
// 1️⃣ INITIALIZE GLOBAL STATE
// ============================================================

let engine = null;
let userPayload = null;

const UI = {
    runBtn: document.getElementById("run-btn"),
    fileInput: document.getElementById("file-upload"),
    fileName: document.getElementById("file-name"),
    status: document.getElementById("status"),
    output: document.getElementById("output"),
    console: document.getElementById("console")
};

// --- Helper: Python Console Logger ---
function logToConsole(text, isError = false) {
    // 1. Log to the UI Console on the page
    const div = document.createElement("div");
    div.className = "log-line";
    if (isError) div.style.color = "#ff7675"; // Make errors red in the UI
    div.textContent = text;
    UI.console.appendChild(div);
    UI.console.scrollTop = UI.console.scrollHeight;

    // 2. Also log to the native browser Developer Tools console!
    if (isError) {
        console.error(text);
    } else {
        console.log(text);
    }
}

// ============================================================
// 2️⃣ BOOTSTRAP ENGINE
// ============================================================

async function initializeApp() {
    try {
        // --- 1. Instantiate the new Wrapper Library ---
        engine = new ThreePSLCCA();
        
        // --- 2. Initialize it (Handles Pyodide and Wheel loading automatically) ---
        await engine.init({
            onStdout: (text) => logToConsole(text),
            onStderr: (text) => logToConsole("[ERROR] " + text, true)
        });

        // --- 3. Ready State ---
        UI.status.innerText = "Ready! Please select a JSON payload file.";
        UI.status.className = "success";
        
        // Attach event listeners
        UI.fileInput.disabled = false;
        UI.fileInput.addEventListener("change", handleFileUpload);
        UI.runBtn.addEventListener("click", executeAnalysis);

    } catch (err) {
        UI.status.innerText = "Error initializing engine. See console.";
        UI.status.className = "error";
    }
}

// ============================================================
// 3️⃣ HANDLE FILE UPLOADS
// ============================================================

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    UI.fileName.innerText = file.name;
    UI.status.innerText = "Reading file...";
    UI.status.className = "";

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            userPayload = JSON.parse(e.target.result);
            UI.status.innerText = "File parsed successfully. Ready to run analysis.";
            UI.status.className = "success";
            UI.runBtn.disabled = false;
            
            logToConsole("--------------------------------------------------");
            logToConsole(`✔ Loaded user payload from ${file.name}`);
            logToConsole("--------------------------------------------------");
        } catch (err) {
            UI.status.innerText = "Error parsing JSON file.";
            UI.status.className = "error";
            logToConsole("[ERROR] Invalid JSON file format.");
            UI.runBtn.disabled = true;
        }
    };
    reader.readAsText(file);
}

// ============================================================
// 4️⃣ EXECUTE LCCA ANALYSIS
// ============================================================

async function executeAnalysis() {
    if (!userPayload) return;

    try {
        // --- 1. Lock UI State ---
        UI.runBtn.disabled = true;
        UI.status.innerText = "Running LCCA calculations via Wrapper Engine...";
        UI.status.className = "";
        UI.output.innerText = "Calculating...";
        UI.console.innerHTML = ""; 

        // --- 2. Run Engine Calculation ---
        // Notice how clean this is now! We just pass the payload to the library.
        const jsResults = await engine.calculate(userPayload, true);
        
        // --- 3. Extract Results ---
        UI.status.innerText = "Calculation Complete!";
        UI.status.className = "success";
        
        // Display formatted results
        UI.output.innerText = JSON.stringify(jsResults, null, 2);
        
    } catch (err) {
        UI.status.innerText = "Error during calculation. See console log.";
        UI.status.className = "error";
        UI.output.innerText = "Failed to calculate.";
    } finally {
        // --- 4. Unlock UI State ---
        UI.runBtn.disabled = false;
    }
}

// Start initialization on page load
initializeApp();
