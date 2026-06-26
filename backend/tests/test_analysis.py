import pytest
import pandas as pd
import io
import zipfile
from PIL import Image

# Import backend modules
from app.dataset_loader.loader import load_csv_dataset, load_zip_dataset, load_text_dataset
from app.dataset_parser.parser import validate_csv_dataset, detect_target_column
from app.dataset_type_detector.detector import detect_dataset_type
from app.dataset_profiler.profiler import profile_tabular_dataset, profile_image_dataset, profile_text_dataset
from app.visualization.viz_helper import format_correlation_for_heatmap
from app.report_generator.report import generate_dataset_report

def test_tabular_analysis():
    # Create simple mock tabular CSV bytes
    csv_data = (
        "sepal_length,sepal_width,petal_length,species\n"
        "5.1,3.5,1.4,setosa\n"
        "4.9,3.0,1.4,setosa\n"
        "4.7,3.2,1.3,\n" # missing species
        "7.0,3.2,4.7,versicolor\n"
        "6.4,3.2,4.5,versicolor\n"
    )
    file_bytes = csv_data.encode('utf-8')
    
    # Load
    df = load_csv_dataset(file_bytes, "iris.csv")
    assert len(df) == 5
    assert len(df.columns) == 4
    
    # Validate
    assert validate_csv_dataset(df) is True
    
    # Detect target
    target = detect_target_column(df)
    assert target == "species"
    
    # Detect type
    types = detect_dataset_type(df, ".csv")
    assert types["Tabular"] > 50.0
    
    # Profile
    profile = profile_tabular_dataset(df, target)
    assert profile["general_stats"]["num_rows"] == 5
    assert profile["general_stats"]["num_cols"] == 4
    assert profile["general_stats"]["target_column"] == "species"
    
    # Missing Value Analysis
    missing_analysis = profile["missing_analysis"]
    species_missing = [x for x in missing_analysis if x["column"] == "species"][0]
    assert species_missing["missing_count"] == 1
    assert species_missing["missing_percentage"] == 20.0
    
    # Numerical distributions
    assert "sepal_length" in profile["numerical_distributions"]
    assert profile["numerical_distributions"]["sepal_length"]["min"] == 4.7
    assert profile["numerical_distributions"]["sepal_length"]["max"] == 7.0
    
    # Correlations
    assert "correlation_analysis" in profile
    heatmap = format_correlation_for_heatmap(profile["correlation_analysis"]["matrix"])
    assert len(heatmap) > 0

def test_time_series_detection():
    # Monotonic timestamp column + numerical values
    csv_data = (
        "date,value\n"
        "2026-06-01,10.0\n"
        "2026-06-02,12.5\n"
        "2026-06-03,15.2\n"
        "2026-06-04,18.1\n"
    )
    df = load_csv_dataset(csv_data.encode('utf-8'), "stocks.csv")
    types = detect_dataset_type(df, ".csv")
    assert types["Time Series"] > types["Tabular"]

def test_text_profiling():
    lines = [
        "First sentence of the text dataset for testing.",
        "Another sentence with vocabulary values.",
        "Short sentence."
    ]
    profile = profile_text_dataset(lines)
    assert profile["general_stats"]["num_records"] == 3
    assert profile["vocab_stats"]["vocab_size"] > 5
    assert profile["vocab_stats"]["lexical_diversity"] > 0.0

def test_image_zip_profiling():
    # Generate mock ZIP file with images in memory
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, 'w') as z:
        # Create an RGB image
        img1 = Image.new('RGB', (100, 100), color='red')
        img1_bytes = io.BytesIO()
        img1.save(img1_bytes, format='PNG')
        z.writestr('cats/cat1.png', img1_bytes.getvalue())
        
        # Create a Grayscale image
        img2 = Image.new('L', (200, 150), color=128)
        img2_bytes = io.BytesIO()
        img2.save(img2_bytes, format='JPEG')
        z.writestr('dogs/dog1.jpg', img2_bytes.getvalue())
        
    zip_bytes = zip_buffer.getvalue()
    image_files, classes = load_zip_dataset(zip_bytes, "images.zip")
    
    assert len(image_files) == 2
    assert sorted(classes) == ["cats", "dogs"]
    
    profile = profile_image_dataset(image_files, classes)
    assert profile["general_stats"]["num_images"] == 2
    assert profile["general_stats"]["num_classes"] == 2
    assert profile["general_stats"]["avg_width"] == 150.0
    assert profile["general_stats"]["avg_height"] == 125.0
