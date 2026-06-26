# DAA Platform — Manual Testing Guide

This guide provides step-by-step instructions for manually verifying all features of the **DAA-Based Explainable Dataset Intelligence, Neural Architecture Recommendation, Learning Visualization and Algorithm Analysis Platform**.

---

## Test Case 1: Dataset Upload, Type Detection, and Profiling

### Step-by-Step Instructions
1. Launch the backend server:
   ```powershell
   python backend/run.py
   ```
2. Launch the frontend development server:
   ```powershell
   cd frontend
   npm run dev
   ```
3. Open the application in your browser (usually `http://localhost:5173`).
4. Click the **Upload Dataset** button.
5. Select a standard CSV dataset (e.g., the Iris dataset containing 150 rows, 4 numeric feature columns, and 1 species label column).
6. Click **Analyze Dataset**.

### Expected Outputs
* **Record Count**: Displays exactly `150 records`.
* **Feature Count**: Displays exactly `4 features` (plus `1 target column`).
* **Detected Modality**: Automatically displays `Tabular`.
* **Quality Report**: Shows `0.00% missing values`, `0.00% sparsity`, and class balance = `Balanced`.
* **Dataset Graph**: Renders the **Dataset Knowledge Graph** as the primary view, showing nodes for each column connected by correlation and target dependency edges.

---

## Test Case 2: Model Suitability Recommendations & Reports

### Step-by-Step Instructions
1. Complete Test Case 1.
2. Navigate to the **Architecture Recommendation** panel.
3. Inspect the model recommendation table.
4. Click the **Download Dataset Intelligence Report** button.

### Expected Outputs
* **Rankings**: `MLP` ranks as the #1 recommended architecture with a compatibility score of ~80%+.
* **Capping Rules**: Deep modalities (`CNN`, `LSTM`, `RNN`, `Transformer`) are capped at `15.00%` compatibility, indicating that they are inappropriate for static tabular data.
* **Explanations**: Bulleted evidence displays segments for *Why Selected*, *Why Rejected*, and *Supporting Evidence*.
* **Intelligence Report**: A Markdown file named `dataset_intelligence_report.md` downloads, containing the full profiling data, graph metrics, and recommendations.

---

## Test Case 3: Interactive Architecture Mapping Explorer

### Step-by-Step Instructions
1. Navigate to the **Learning & Graph Engine** dashboard.
2. Select **MLP** in the architecture settings.
3. Locate the **Architecture Mapping Explorer** panel.
4. Select different features from the pill list (e.g., `sepal_length`, `petal_width`).

### Expected Outputs
* **Explorer Panel**: Displays three sequential tracing steps:
  1. **Input Representation**: Explains how the selected feature (e.g., `sepal_length`) maps to Input Neuron $X_i$.
  2. **Hidden Space Mapping**: Details how input connections multiply by weights to map to the hidden neuron vector.
  3. **Output Class Contribution**: Shows how hidden features combine to predict output classes (labeled with the real class name, e.g., `species`).
* Clicking on each step highlights that trace step as **Active**.

---

## Test Case 4: DAA Graph Traversal Tracing

### Step-by-Step Instructions
1. In the **Learning & Graph Engine** tab, go to the **Algorithm Analysis Panel**.
2. Set the **Graph Type** to `Dataset Graph`.
3. Select the traversal algorithm **BFS**.
4. Set the start node (e.g., `tab_petal_length`) and click **Run Traversal**.
5. Switch the algorithm to **DFS** and click **Run**.
6. Switch the algorithm to **Topological Sort** and click **Run**.

### Expected Outputs
* **BFS**: Shows the layer-by-layer exploration steps. The **Queue Evolution** updates sequentially, and the **Node Discovery Order** lists features in shortest path sequence.
* **DFS**: Animates stack states and shows the maximum **Recursion Depth**.
* **Topological Sort**: Displays Kahn's algorithm ordering. If cycles exist (due to undirected correlation correlations), it detects it and warns the user.
* **Execution Time**: Shows the actual computation time in milliseconds (e.g., `0.125 ms`).

---

## Test Case 5: Zero Fake Logic Simulation & Weight Timeline scrubbing

### Step-by-Step Instructions
1. Go to the training controls panel.
2. Select **MLP** (or **Perceptron**) as the model, set epochs to `10`, learning rate to `0.1`, and click **Execute Learning Loop**.
3. Let the training run, then drag the **Epoch Scrubber timeline** back and forth.
4. Now select **CNN (Structural-Only)** in the settings.

### Expected Outputs
* **MLP / Perceptron**:
  - Training runs. Training Loss and Accuracy charts plot real descending curves.
  - The **Dynamic Feature Importance Evolution** bar chart updates values dynamically at each epoch scrubber step.
  - The **Metric Audit Panel** lists measured computation times (e.g., `4.81 ms`) for loss and accuracy instead of `Not yet measured`.
* **CNN (Structural-Only)**:
  - The training charts and parameters are replaced by a **Model Structural Complexity & Suitability** warning.
  - Displays actual model parameter size, parameter counts (Convolutional base vs Linear projection), memory footprint in KB, and training bounds.
  - No fake loss or accuracy values are displayed.

---

## Test Case 6: Metric Audit Log Validation

### Step-by-Step Instructions
1. Locate the **Metric Audit Layer Log** panel.
2. Type `density` in the search bar.
3. Click the **Graph Density** metric from the list.

### Expected Outputs
* **Source Module**: Displays `app/dataset_knowledge_graph/engine.py`.
* **Traceability Path**: Displays `engine.build_dataset_knowledge_graph`.
* **Formula**: Shows `D = |E| / (|V| * (|V| - 1))`.
* **Computation Time**: Shows the CPU clock measurement (e.g., `0.342 ms`).
* **Confidence**: Displays `High`.
