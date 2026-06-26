import io
import os
import zipfile
import pandas as pd
from PIL import Image

def load_csv_dataset(file_bytes: bytes, filename: str) -> pd.DataFrame:
    """
    Loads a CSV dataset from bytes. Detects separators automatically.
    """
    # Decode bytes to string
    try:
        content_str = file_bytes.decode('utf-8')
    except UnicodeDecodeError:
        content_str = file_bytes.decode('latin-1')  # Fallback
        
    # Read using pandas with separator auto-detection
    df = pd.read_csv(io.StringIO(content_str), sep=None, engine='python')
    return df

def load_zip_dataset(file_bytes: bytes, filename: str) -> tuple[list[dict], list[str]]:
    """
    Loads a ZIP dataset containing images. Parses image files inside the ZIP
    and returns a list of image metadata dicts and a list of detected classes (folder names).
    """
    zip_buffer = io.BytesIO(file_bytes)
    image_files = []
    classes = set()
    
    image_exts = {'.png', '.jpg', '.jpeg', '.bmp', '.gif', '.webp', '.tiff'}
    
    with zipfile.ZipFile(zip_buffer, 'r') as z:
        for name in z.namelist():
            # Skip directories themselves
            if name.endswith('/'):
                continue
            
            # Check extension
            _, ext = os.path.splitext(name)
            if ext.lower() in image_exts:
                # Extract class if file is nested inside a subfolder
                parts = name.split('/')
                parent_folder = parts[-2] if len(parts) > 1 else None
                if parent_folder and parent_folder != "__MACOSX":
                    classes.add(parent_folder)
                
                try:
                    with z.open(name) as img_file:
                        with Image.open(img_file) as img:
                            w, h = img.size
                            image_files.append({
                                "name": os.path.basename(name),
                                "path": name,
                                "width": w,
                                "height": h,
                                "channels": len(img.getbands()),
                                "mode": img.mode,
                                "class": parent_folder if parent_folder != "__MACOSX" else None
                            })
                except Exception:
                    # Skip files that aren't valid images
                    continue
                    
    return image_files, sorted(list(classes))

def load_text_dataset(file_bytes: bytes, filename: str) -> list[str]:
    """
    Loads a plain text dataset from bytes, splitting by lines to analyze records.
    """
    try:
        content_str = file_bytes.decode('utf-8')
    except UnicodeDecodeError:
        content_str = file_bytes.decode('latin-1')
        
    # Split by lines, filtering out empty lines
    lines = [line.strip() for line in content_str.split('\n') if line.strip()]
    return lines
