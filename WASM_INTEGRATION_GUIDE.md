# 3psLCCA WebAssembly Integration Guide

This guide details the process for integrating the `3psLCCA-core` Python calculation engine into a Javascript frontend. The engine has been packaged into a standalone library (`3pslcca-wasm.js`) that executes directly in the browser via Pyodide.

This architecture eliminates the need for a backend calculation server, allowing the frontend to pass JSON payloads directly to the WebAssembly memory space for local execution.

---

## 1. Importing the Library

The WebAssembly engine is provided as a static Javascript file intended to be hosted on a CDN. Include the script tag in your project's main HTML file, typically before the closing `</body>` tag.

```html
<!-- index.html -->
<script src="https://cdn.yourdomain.com/3pslcca-wasm.js"></script>
```
---

## 2. Initializing the Engine

The WebAssembly environment must be initialized before calculations can be run. This asynchronous process loads the Pyodide runtime and installs the `3psLCCA-core` Python wheel into the browser's virtual filesystem.

The initialization method accepts configuration callbacks, which allow you to pipe the Python standard output (logs and errors) to your own UI components or developer console.

```javascript
// Instantiate the wrapper class
const lccaEngine = new ThreePSLCCA();

async function bootEngine() {
    try {
        await lccaEngine.init({
            onStdout: (message) => console.log("[Python Stdout]:", message),
            onStderr: (errorMsg) => console.error("[Python Stderr]:", errorMsg)
        });
        
        console.log("3psLCCA Engine initialized and ready.");
    } catch (error) {
        console.error("Initialization failed:", error);
    }
}

bootEngine();
```

![Browser Developer Tools console displaying initialization logs](./assets/initialization_success.png)

---

## 3. Executing a Calculation

Once the engine is initialized, you can trigger the calculation engine by passing a structured Javascript Object. The object must conform to the `3psLCCA` schema, containing `input_data`, `construction_costs`, and optionally `wpi`.

The wrapper library automatically translates the Javascript object into a Python dictionary, executes `run_full_lcc_analysis()`, and returns the results as a native Javascript object.

```javascript
// Example input payload structure
const payload = {
    input_data: {
        general_parameters: { /* ... */ },
        traffic_and_road_data: { /* ... */ }
    },
    construction_costs: {
        initial_construction_cost: 12843979.44,
        initial_carbon_emissions_cost: 2065434.91,
        // ...
    },
    wpi: { /* ... */ } // Optional
};

async function runLCCA() {
    try {
        // The second parameter toggles Python debug logging (true/false)
        const results = await lccaEngine.calculate(payload, true);
        
        console.log("Calculation Complete. Results:", results);
        
        // Example: access specific result data
        const initialCost = results.initial_stage.total_initial_cost;
        
    } catch (error) {
        console.error("Calculation failed:", error);
    }
}
```

![Calculation results output](./assets/results_output.png)

---

## 4. Integration Architecture Overview

For integrating this into frameworks like React or Vue (e.g., `3psLCCA-web`), the data flow operates as follows:

1. **State Management:** The frontend framework collects user inputs and constructs the `payload` object in memory.
2. **Execution:** The frontend calls `lccaEngine.calculate(payload)`.
3. **WASM Bridge:** The library serializes the payload, injects it into Pyodide, and runs the Python core natively on the client's CPU.
4. **Rendering:** The frontend receives the returned `results` object and updates the UI (charts, tables, reports).

This design ensures the core business logic remains centralized in the Python repository while operating at zero server cost for the web deployment.
