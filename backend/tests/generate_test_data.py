import os
import io
import zipfile
import numpy as np
import pandas as pd
from PIL import Image

def generate_data():
    output_dir = "backend/tests/data"
    os.makedirs(output_dir, exist_ok=True)
    
    print("Generating mock datasets...")
    
    # 1. Iris Tabular CSV
    np.random.seed(42)
    rows = 150
    iris_df = pd.DataFrame({
        "sepal_length": np.round(np.random.normal(5.8, 0.8, rows), 1),
        "sepal_width": np.round(np.random.normal(3.0, 0.4, rows), 1),
        "petal_length": np.round(np.random.normal(3.7, 1.7, rows), 1),
        "petal_width": np.round(np.random.normal(1.2, 0.7, rows), 1),
        "species": np.random.choice(["setosa", "versicolor", "virginica"], rows)
    })
    iris_df.to_csv(os.path.join(output_dir, "iris_mock.csv"), index=False)
    print("- Generated iris_mock.csv")
    
    # 2. Missing Values CSV
    missing_df = iris_df.copy()
    # Introduce NaN
    mask_nums = np.random.rand(rows, 4) < 0.12
    for r in range(rows):
        for c in range(4):
            if mask_nums[r, c]:
                missing_df.iloc[r, c] = np.nan
    # Introduce NaN into species
    mask_cat = np.random.rand(rows) < 0.08
    missing_df.loc[mask_cat, "species"] = np.nan
    missing_df.to_csv(os.path.join(output_dir, "missing_data_mock.csv"), index=False)
    print("- Generated missing_data_mock.csv")
    
    # 3. Time Series CSV
    dates = pd.date_range(start="2026-06-01", periods=100, freq="D")
    ts_df = pd.DataFrame({
        "date": dates.strftime("%Y-%m-%d"),
        "temperature": np.round(np.sin(np.linspace(0, 10, 100)) * 10 + 25 + np.random.normal(0, 0.4, 100), 1),
        "humidity": np.round(np.cos(np.linspace(0, 10, 100)) * 20 + 60 + np.random.normal(0, 0.8, 100), 1)
    })
    ts_df.to_csv(os.path.join(output_dir, "time_series_mock.csv"), index=False)
    print("- Generated time_series_mock.csv")
    
    # 4. Text Dataset TXT
    texts = [
        "Vibrant colors and glassmorphism make for exceptional user interfaces.",
        "Deep Learning is a subset of machine learning based on artificial neural networks.",
        "The dataset analysis engine supports multiple data modalities.",
        "A fast and robust profiling engine helps automate data pipeline inspection.",
        "This is a text record for testing vocabulary statistics in the engine."
    ] * 15 # 75 lines
    with open(os.path.join(output_dir, "text_mock.txt"), "w") as f:
        f.write("\n".join(texts))
    print("- Generated text_mock.txt")
    
    # 5. Image ZIP containing cats & dogs
    zip_path = os.path.join(output_dir, "image_mock.zip")
    with zipfile.ZipFile(zip_path, "w") as z:
        for category in ["cats", "dogs"]:
            for i in range(10):
                # Generate a mock image using PIL
                w = 120 + i * 15
                h = 100 + i * 10
                color = (40 + i * 20, 120, 180) if category == "cats" else (180, 80 + i * 15, 60)
                img = Image.new('RGB', (w, h), color=color)
                
                # Save image to bytes in memory
                img_io = io.BytesIO()
                img.save(img_io, format='JPEG')
                
                z.writestr(f"{category}/{category}_{i}.jpg", img_io.getvalue())
    print("- Generated image_mock.zip")
    print("All datasets generated successfully inside:", output_dir)

if __name__ == "__main__":
    generate_data()
