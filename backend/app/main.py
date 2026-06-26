import os
import sys
import time

# Ensure backend directory is in sys.path for top-level app imports
backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from PIL import Image

# Import custom packages
from app.dataset_loader.loader import load_csv_dataset, load_zip_dataset, load_text_dataset
from app.dataset_parser.parser import validate_csv_dataset, detect_target_column
from app.dataset_type_detector.detector import detect_dataset_type
from app.dataset_profiler.profiler import profile_tabular_dataset, profile_image_dataset, profile_text_dataset
from app.visualization.viz_helper import format_correlation_for_heatmap, format_type_confidence_for_chart
from app.report_generator.report import generate_dataset_report
from app.architecture_recommender.recommender import get_recommendations
from app.dataset_knowledge_graph.engine import build_dataset_knowledge_graph
from app.dashboard.router import router as learning_router
from app.learning_simulator.simulator import set_last_custom_dataset
from app.metric_audit.audit import get_all_audits, record_computation_time

app = FastAPI(title="DAA Dataset Analysis Engine API", version="2.0.0")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In development, allow all origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Step 3+4 Learning & Graph Router
app.include_router(learning_router)

@app.get("/")
def read_root():
    return {"message": "DAA Dataset Analysis Engine API is running."}

@app.post("/api/analyze")
async def analyze_dataset(file: UploadFile = File(...)):
    filename = file.filename
    _, ext = os.path.splitext(filename)
    ext = ext.lower()
    
    try:
        file_bytes = await file.read()
        df = None
        lines = None
        
        # 1. Determine load path depending on file types
        is_zip = (ext == '.zip')
        is_txt = (ext == '.txt')
        is_csv = (ext in ['.csv', '.tsv', '.data'])
        
        if not (is_zip or is_txt or is_csv):
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file format '{ext}'. Please upload a CSV, TXT, or ZIP file."
            )

        # 2. Load and Detect Dataset Type
        if is_zip:
            # Image dataset zipped
            image_files, classes = load_zip_dataset(file_bytes, filename)
            if not image_files:
                raise ValueError("No valid image files (JPG, PNG, etc.) found in the ZIP archive.")
                
            type_confidences = detect_dataset_type(None, ext, is_zip=True)
            detected_type = "Image"
            
            # Profile
            profile = profile_image_dataset(image_files, classes)
            
        elif is_txt:
            # Text file
            lines = load_text_dataset(file_bytes, filename)
            if not lines:
                raise ValueError("The text file is empty or contains no records.")
                
            type_confidences = detect_dataset_type(None, ext, is_zip=False)
            detected_type = "Text"
            
            # Profile
            profile = profile_text_dataset(lines)
            
        else:
            # CSV Tabular or Time Series
            df = load_csv_dataset(file_bytes, filename)
            validate_csv_dataset(df)
            
            # Auto-detect target column
            target_col = detect_target_column(df)
            
            # Detect type (could be Tabular or Time Series based on content)
            type_confidences = detect_dataset_type(df, ext, is_zip=False)
            # Find the type with the highest confidence
            detected_type = max(type_confidences, key=type_confidences.get)
            
            # Profile tabular
            profile = profile_tabular_dataset(df, target_col)

            # ── Cache data for custom training ──────────────────────────────
            # Build X (feature matrix) and y (label vector) from the CSV so
            # the learning simulator can run real training on the uploaded data.
            try:
                import numpy as np
                feature_cols = [c for c in df.columns if c != target_col]
                X_custom = df[feature_cols].fillna(0).values.tolist()
                if target_col and target_col in df.columns:
                    # Encode string labels to integers
                    raw_labels = df[target_col].fillna(0).tolist()
                    unique_labels = sorted(set(str(v) for v in raw_labels))
                    label_map = {v: i for i, v in enumerate(unique_labels)}
                    y_custom = [label_map[str(v)] for v in raw_labels]
                else:
                    y_custom = [0] * len(X_custom)
                set_last_custom_dataset(X_custom, y_custom)
            except Exception:
                pass  # Non-critical; training will fall back gracefully

        # 3. Format visualization data
        chart_confidences = format_type_confidence_for_chart(type_confidences)
        
        heatmap_data = []
        if detected_type in ["Tabular", "Time Series"] and "correlation_analysis" in profile:
            heatmap_data = format_correlation_for_heatmap(profile["correlation_analysis"]["matrix"])
            
        # Generate Dataset Knowledge Graph (dynamically)
        t_graph_start = time.perf_counter_ns()
        dataset_graph = build_dataset_knowledge_graph(
            detected_type=detected_type,
            profile=profile,
            df=df,
            lines=lines
        )
        record_computation_time("graph_node_count", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_edge_count", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_density", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_diameter", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_connected_components", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_sparsity", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_average_degree", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_clustering_coefficient", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        record_computation_time("graph_dependency_strength", (time.perf_counter_ns() - t_graph_start) / 1_000_000.0)
        
        # Inject it into profile so that scoring and explainer can access it
        profile["dataset_graph"] = dataset_graph

        # 4. Generate Recommendations (Step 2)
        t_rec_start = time.perf_counter_ns()
        recommendations = get_recommendations(detected_type, profile)
        record_computation_time("compatibility_score", (time.perf_counter_ns() - t_rec_start) / 1_000_000.0)

        # 5. Generate Report
        report = generate_dataset_report(profile, detected_type, type_confidences)
        
        # Resolve feature names and class names for mapping
        feature_names = []
        class_names = []
        if detected_type in ["Tabular", "Time Series"] and df is not None:
            target = profile.get("general_stats", {}).get("target_column")
            feature_names = [col for col in df.columns if col != target]
            if target and target in df.columns:
                class_names = [str(val) for val in df[target].dropna().unique()]
        elif detected_type == "Text":
            top_words = profile.get("vocab_stats", {}).get("top_words", [])
            feature_names = [item["word"] for item in top_words[:8]]
            class_names = ["Category"]
        elif detected_type == "Image":
            feature_names = [res.get("resolution", "Resolution") for res in profile.get("resolution_distribution", [])[:4]]
            class_names = [str(c) for c in profile.get("general_stats", {}).get("classes", [])]

        if not feature_names:
            feature_names = ["x1", "x2", "x3"]
        if not class_names:
            class_names = ["y"]

        from app.arch_mapper.mapper import build_arch_mapping
        from app.metric_audit.audit import get_all_audits
        top_arch = recommendations.get("top_recommendation")
        arch_mapping = None
        if top_arch:
            arch_mapping = build_arch_mapping(top_arch, feature_names, class_names)

        # Cache profile globally for downloader router
        from app.dataset_knowledge_graph.engine import set_last_dataset_profile
        set_last_dataset_profile(profile)

        # 6. Build response
        return {
            "success": True,
            "filename": filename,
            "detected_type": detected_type,
            "type_confidences": chart_confidences,
            "profile": profile,
            "report": report,
            "heatmap_data": heatmap_data,
            "file_size_kb": round(len(file_bytes) / 1024, 2),
            "recommendations": recommendations,
            "dataset_graph": dataset_graph,
            "arch_mapping": arch_mapping,
            "metric_audit": get_all_audits(filename)
        }

        
    except ValueError as val_err:
        import traceback
        print(f"\n[ERROR] ValueError in /api/analyze: {val_err}")
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as e:
        import traceback
        print(f"\n[ERROR] Unexpected exception in /api/analyze: {e}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal profiling error: {str(e)}")
