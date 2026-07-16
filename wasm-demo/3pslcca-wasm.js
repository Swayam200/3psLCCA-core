/**
 * 3psLCCA WebAssembly (WASM) Engine Wrapper
 * -------------------------------------------
 * This module provides a clean, dependency-free Javascript API to run 
 * the pure Python `3psLCCA-core` engine directly in the browser via Pyodide.
 *
 * Usage Example:
 *   const engine = new ThreePSLCCA();
 *   await engine.init({ onStdout: console.log, onStderr: console.error });
 *   const results = await engine.calculate(myJsonPayload);
 */

class ThreePSLCCA {
    // ============================================================
    // 1️⃣ INITIALIZE GLOBAL STATE
    // ============================================================
    constructor() {
        this.pyodide = null;
        this.isReady = false;
        
        // Define paths. In production, these point to the CDN.
        // For the demo, they point locally.
        this.config = {
            pyodideCdn: "https://cdn.jsdelivr.net/pyodide/v0.25.1/full/pyodide.js",
            wheelPath: "./three_ps_lcca_core-0.0.1.dev27+g29e624b94-py3-none-any.whl"
        };
    }

    // ============================================================
    // 2️⃣ BOOTSTRAP WASM ENVIRONMENT
    // ============================================================
    /**
     * Initializes the Pyodide engine and installs the 3psLCCA wheel.
     * @param {Object} options - Configuration options.
     * @param {Function} options.onStdout - Callback for Python print() statements.
     * @param {Function} options.onStderr - Callback for Python error output.
     * @param {String} options.wheelUrl - (Optional) Override CDN wheel path.
     */
    async init(options = {}) {
        const onStdout = options.onStdout || console.log;
        const onStderr = options.onStderr || console.error;
        if (options.wheelUrl) this.config.wheelPath = options.wheelUrl;

        try {
            onStdout("--- 1. Ensuring Pyodide Script is Loaded ---");
            await this._loadPyodideScript();

            onStdout("--- 2. Initializing WebAssembly Engine ---");
            this.pyodide = await loadPyodide({
                stdout: onStdout,
                stderr: onStderr
            });
            onStdout("✔ Pyodide engine initialized.");

            onStdout("--- 3. Loading Python Package Manager (micropip) ---");
            await this.pyodide.loadPackage("micropip");
            const micropip = this.pyodide.pyimport("micropip");

            onStdout(`--- 4. Installing 3psLCCA-core from ${this.config.wheelPath} ---`);
            await micropip.install(this.config.wheelPath);
            
            onStdout("✔ 3psLCCA Core Environment is Ready!");
            this.isReady = true;

        } catch (err) {
            onStderr("[FATAL ERROR] Engine failed to initialize: " + err.message);
            throw err;
        }
    }

    // ============================================================
    // 3️⃣ EXECUTE LCCA ANALYSIS
    // ============================================================
    /**
     * Runs the pure Python LCCA calculation engine.
     * @param {Object} payload - The JSON payload (input_data, construction_costs, wpi).
     * @param {Boolean} debug - If True, Python will output verbose calculation logs.
     * @returns {Object} The calculated Life Cycle Cost dictionary.
     */
    async calculate(payload, debug = true) {
        if (!this.isReady) {
            throw new Error("Engine not initialized. Call init() first.");
        }

        try {
            // --- 1. Inject Data into Python Context ---
            this.pyodide.globals.set("payload_dict", payload);

            // --- 2. Construct Python Execution String ---
            const pythonCode = `
import warnings
warnings.filterwarnings('ignore')
from three_ps_lcca_core.core.main import run_full_lcc_analysis

input_data = payload_dict.to_py()["input_data"]
construction_costs = payload_dict.to_py()["construction_costs"]
wpi = payload_dict.to_py().get("wpi")

results = run_full_lcc_analysis(
    input_data=input_data,
    construction_costs=construction_costs,
    wpi=wpi,
    debug=${debug ? 'True' : 'False'}
)

results # Native return to JS
            `;

            // --- 3. Execute Native Python ---
            const pyResults = await this.pyodide.runPythonAsync(pythonCode);
            
            // --- 4. Translate Results to JS ---
            const jsResults = pyResults.toJs({ dict_converter: Object.fromEntries });
            pyResults.destroy(); // Prevent memory leaks
            
            return jsResults;
        } catch (err) {
            throw new Error("Engine Calculation Failed: " + err.message);
        }
    }

    // ============================================================
    // 4️⃣ INTERNAL HELPER: DYNAMIC SCRIPT INJECTION
    // ============================================================
    async _loadPyodideScript() {
        return new Promise((resolve, reject) => {
            if (window.loadPyodide) return resolve(); // Already loaded
            const script = document.createElement("script");
            script.src = this.config.pyodideCdn;
            script.onload = resolve;
            script.onerror = () => reject(new Error("Failed to load Pyodide CDN"));
            document.head.appendChild(script);
        });
    }
}

// Export to global window for script-tag usage
window.ThreePSLCCA = ThreePSLCCA;
