from flask import Flask, render_template, request, send_file, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from PIL import Image
import os
import io
from pathlib import Path
import mimetypes

app = Flask(__name__, static_folder='dist', static_url_path='')
CORS(app, expose_headers=['Content-Disposition'])  # Enable CORS and expose Content-Disposition header
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['OUTPUT_FOLDER'] = 'outputs'

# Create necessary folders
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

# Supported formats
SUPPORTED_FORMATS = {
    'image': ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'tiff'],
    'document': ['pdf', 'txt', 'docx', 'html'],
    'audio': ['mp3', 'wav', 'ogg', 'flac'],
    'video': ['mp4', 'avi', 'webm', 'mov', 'mkv']
}

def get_file_type(filename):
    """Determine the file type category"""
    ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    for file_type, extensions in SUPPORTED_FORMATS.items():
        if ext in extensions:
            return file_type
    return None

def convert_image(input_path, output_format):
    """Convert image to specified format"""
    try:
        img = Image.open(input_path)
        
        # Handle transparency for formats that don't support it
        if output_format.upper() in ['JPG', 'JPEG'] and img.mode in ('RGBA', 'LA', 'P'):
            background = Image.new('RGB', img.size, (255, 255, 255))
            if img.mode == 'P':
                img = img.convert('RGBA')
            background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
            img = background
        
        # Create output filename
        output_filename = f"converted_{Path(input_path).stem}.{output_format.lower()}"
        output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
        
        # Save with appropriate settings
        save_kwargs = {}
        if output_format.upper() in ['JPG', 'JPEG']:
            save_kwargs['quality'] = 95
        elif output_format.upper() == 'PNG':
            save_kwargs['optimize'] = True
        elif output_format.upper() == 'WEBP':
            save_kwargs['quality'] = 90
        
        img.save(output_path, format=output_format.upper(), **save_kwargs)
        return output_path, output_filename
    except Exception as e:
        raise Exception(f"Image conversion failed: {str(e)}")

def convert_document(input_path, output_format):
    """Convert document formats including PDF"""
    try:
        input_ext = Path(input_path).suffix.lower()
        output_filename = f"converted_{Path(input_path).stem}.{output_format.lower()}"
        output_path = os.path.join(app.config['OUTPUT_FOLDER'], output_filename)
        
        # PDF to Image
        if input_ext == '.pdf' and output_format.lower() in ['png', 'jpg', 'jpeg']:
            from pdf2image import convert_from_path
            images = convert_from_path(input_path, dpi=200)
            if images:
                # Save first page
                if output_format.lower() in ['jpg', 'jpeg']:
                    images[0].convert('RGB').save(output_path, 'JPEG', quality=95)
                else:
                    images[0].save(output_path, 'PNG')
            return output_path, output_filename
        
        # Text to PDF
        elif input_ext == '.txt' and output_format.lower() == 'pdf':
            from reportlab.lib.pagesizes import letter
            from reportlab.pdfgen import canvas
            from reportlab.lib.units import inch
            
            c = canvas.Canvas(output_path, pagesize=letter)
            width, height = letter
            
            with open(input_path, 'r', encoding='utf-8') as f:
                text = f.read()
            
            # Simple text rendering
            y = height - inch
            for line in text.split('\n'):
                if y < inch:
                    c.showPage()
                    y = height - inch
                c.drawString(inch, y, line[:80])  # Limit line length
                y -= 15
            
            c.save()
            return output_path, output_filename
        
        # DOCX to PDF
        elif input_ext == '.docx' and output_format.lower() == 'pdf':
            from docx import Document
            from reportlab.lib.pagesizes import letter
            from reportlab.pdfgen import canvas
            from reportlab.lib.units import inch
            
            doc = Document(input_path)
            c = canvas.Canvas(output_path, pagesize=letter)
            width, height = letter
            
            y = height - inch
            for paragraph in doc.paragraphs:
                if y < inch:
                    c.showPage()
                    y = height - inch
                text = paragraph.text
                if text:
                    c.drawString(inch, y, text[:80])
                    y -= 15
            
            c.save()
            return output_path, output_filename
        
        # PDF to Text
        elif input_ext == '.pdf' and output_format.lower() == 'txt':
            import PyPDF2
            
            with open(input_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = ''
                for page in pdf_reader.pages:
                    text += page.extract_text() + '\n'
            
            with open(output_path, 'w', encoding='utf-8') as f:
                f.write(text)
            
            return output_path, output_filename
        
        else:
            raise Exception(f"Conversion from {input_ext} to {output_format} not supported")
            
    except Exception as e:
        raise Exception(f"Document conversion failed: {str(e)}")


@app.route('/convert', methods=['POST'])
def convert_file():
    try:
        print(f"Received conversion request")
        if 'file' not in request.files:
            print("No file in request.files")
            return jsonify({'error': 'No file provided'}), 400
        
        file = request.files['file']
        output_format = request.form.get('format', '').lower()
        
        if file.filename == '':
            print("Empty filename")
            return jsonify({'error': 'No file selected'}), 400
        
        if not output_format:
            print("No output format specified")
            return jsonify({'error': 'No output format specified'}), 400
        
        # Secure the filename
        filename = secure_filename(file.filename)
        file_type = get_file_type(filename)
        print(f"Processing file: {filename}, type: {file_type}, target: {output_format}")
        
        if not file_type:
            return jsonify({'error': f'Unsupported file type: {filename.split(".")[-1]}'}), 400
        
        # Save uploaded file
        input_path = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(input_path)
        
        # Convert based on file type
        try:
            if file_type == 'image':
                output_path, output_filename = convert_image(input_path, output_format)
            elif file_type == 'document':
                output_path, output_filename = convert_document(input_path, output_format)
            else:
                return jsonify({'error': f'{file_type.capitalize()} conversion not yet implemented'}), 501
            
            print(f"Conversion successful: {output_filename}")
            
            return jsonify({
                'success': True,
                'filename': output_filename,
                'message': 'File converted successfully'
            })
        finally:
            # Clean up input file in finally block to ensure it's removed even on error
            if os.path.exists(input_path):
                os.remove(input_path)
    
    except Exception as e:
        print(f"Error during conversion: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/download/<filename>')
def download_file(filename):
    try:
        safe_filename = secure_filename(filename)
        file_path = os.path.join(app.config['OUTPUT_FOLDER'], safe_filename)
        
        print(f"Download request for: {safe_filename}")
        
        if not os.path.exists(file_path):
            print(f"File not found: {file_path}")
            return jsonify({'error': 'File not found'}), 404
        
        # Send file
        response = send_file(file_path, as_attachment=True, download_name=safe_filename)
        
        # Schedule file deletion after 10 minutes to allow for retries or slow downloads
        import threading
        def delayed_cleanup(path):
            try:
                if os.path.exists(path):
                    os.remove(path)
                    print(f"Cleaned up file: {path}")
            except Exception as e:
                print(f"Error during cleanup: {str(e)}")
        
        # Use threading.Timer for a cleaner delayed execution
        cleanup_timer = threading.Timer(600, delayed_cleanup, args=[file_path])
        cleanup_timer.daemon = True
        cleanup_timer.start()
        
        return response
    except Exception as e:
        print(f"Error during download: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/')
def index():
    """Serve the React app"""
    if not os.path.exists(os.path.join(app.static_folder, 'index.html')):
        return "Frontend not built. Please run 'npm run build' or use the dev server (port 5173).", 404
    return send_from_directory(app.static_folder, 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    """Serve static files or fallback to index.html for client-side routing"""
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    else:
        return index()

if __name__ == '__main__':
    app.run(debug=True, port=5000)
